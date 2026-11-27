"use server";

import { prisma } from "@/lib/prisma";
import { ALL_PRODUCTS, parsePrice } from "@/lib/constants";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { sendEmailReceipt } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";
import { invalidateCache } from "@/lib/redis";
import { sendSmsNotification, SMS_TEMPLATES } from "@/lib/sms";
import {
  clearAdminSessionCookie,
  constantTimeEqual,
  isAdminAuthenticated,
  requireAdmin,
  setAdminSessionCookie,
} from "@/lib/auth";
import type { BakeryOrder, OrderStatus, ProductStockMap } from "@/context/CartContext";

const ALLOWED_ORDER_STATUSES: readonly OrderStatus[] = [
  "Reserved",
  "In Oven",
  "Ready For Pickup",
  "Completed",
] as const;

let hasCheckedSeed = false;

export interface CreateOrderPayload {
  orderId: string;
  subtotal: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pickupTime: string;
  notes?: string;
  paymentMethod: string;
  paymentStatus: string;
  transactionId?: string;
  items: {
    productId: string;
    productName: string;
    price: string;
    quantity: number;
  }[];
}

/**
 * Sanitize raw strings against XSS & script injection
 */
function sanitizeInput(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .trim();
}

/**
 * Server-side Admin Passcode Verification.
 * Sets a signed HttpOnly session cookie on success.
 * Fails closed if ADMIN_PASSCODE is not configured.
 */
export async function verifyAdminPasscode(
  passcode: string
): Promise<{ success: boolean }> {
  const secretPasscode = process.env.ADMIN_PASSCODE;
  if (!secretPasscode) {
    console.error("ADMIN_PASSCODE is not configured. Admin access denied.");
    return { success: false };
  }

  // Brute-force guard: max 5 attempts per minute per client
  const reqHeaders = await headers();
  const forwardedFor = reqHeaders.get("x-forwarded-for") || "";
  const clientIp =
    forwardedFor.split(",")[0]?.trim() ||
    reqHeaders.get("x-real-ip") ||
    "admin_login";

  const rateLimit = await checkRateLimit(`admin_login:${clientIp}`, 5, 60);
  if (!rateLimit.allowed) {
    return { success: false };
  }

  if (typeof passcode === "string" && constantTimeEqual(passcode, secretPasscode)) {
    const cookieSet = await setAdminSessionCookie();
    return { success: cookieSet };
  }

  return { success: false };
}

/**
 * Check whether the current request has a valid signed admin session cookie
 */
export async function checkAdminSession(): Promise<{ authenticated: boolean }> {
  const authenticated = await isAdminAuthenticated();
  return { authenticated };
}

/**
 * Clear the signed admin session cookie
 */
export async function logoutAdmin(): Promise<{ success: boolean }> {
  await clearAdminSessionCookie();
  return { success: true };
}

/**
 * Seed products into PostgreSQL if database is empty (checked once per server instance)
 */
export async function seedProductsIfEmpty() {
  if (hasCheckedSeed) return;
  try {
    const count = await prisma.product.count();
    if (count === 0) {
      console.log("Seeding products into PostgreSQL database...");
      for (const item of ALL_PRODUCTS) {
        const numericPrice = parsePrice(item.price);
        await prisma.product.create({
          data: {
            productId: item.id,
            name: item.name,
            category: item.category,
            price: item.price,
            numericPrice: numericPrice.toFixed(2),
            description: item.description,
            ingredients: item.ingredients,
            pairing: item.pairing,
            rating: item.rating,
            badge: item.badge,
            image: item.image,
            prepTime: item.prepTime,
            calories: item.calories,
            inStock: true,
          },
        });
      }
      console.log("Products successfully seeded!");
    }
    hasCheckedSeed = true;
  } catch (error) {
    console.error("Failed to seed products:", error);
  }
}

/**
 * Create a new Order in PostgreSQL inside an atomic transaction.
 * Computes authoritative totals from catalog prices server-side.
 */
export async function createDatabaseOrder(payload: CreateOrderPayload) {
  try {
    if (
      !payload.orderId ||
      !payload.customerName?.trim() ||
      !payload.customerPhone?.trim() ||
      !Array.isArray(payload.items) ||
      payload.items.length === 0
    ) {
      return { success: false, error: "Invalid order payload." };
    }

    // Ensure the catalog is seeded so order items can link to real products
    await seedProductsIfEmpty();

    const newOrder = await prisma.$transaction(async (tx) => {
      let computedTotal = 0;
      const resolvedItems: {
        dbProductId: string;
        productName: string;
        displayPrice: string;
        unitPrice: number;
        quantity: number;
      }[] = [];

      for (const item of payload.items) {
        const quantity = Math.max(1, Math.min(99, Math.floor(item.quantity || 1)));
        const dbProduct = await tx.product.findFirst({
          where: {
            OR: [{ id: item.productId }, { productId: item.productId }],
          },
        });

        if (dbProduct) {
          const unitPrice = Number(dbProduct.numericPrice) || parsePrice(dbProduct.price);
          computedTotal += unitPrice * quantity;
          resolvedItems.push({
            dbProductId: dbProduct.id,
            productName: dbProduct.name,
            displayPrice: dbProduct.price,
            unitPrice,
            quantity,
          });
        }
      }

      const authoritativeSubtotal =
        computedTotal > 0
          ? computedTotal.toFixed(2)
          : (parsePrice(payload.subtotal) || 0).toFixed(2);

      // 1. Create Order
      const order = await tx.order.create({
        data: {
          orderId: sanitizeInput(payload.orderId),
          subtotal: authoritativeSubtotal,
          numericTotal: authoritativeSubtotal,
          status: "Reserved",
          paymentMethod: sanitizeInput(payload.paymentMethod),
          paymentStatus: sanitizeInput(payload.paymentStatus),
          transactionId: payload.transactionId
            ? sanitizeInput(payload.transactionId)
            : null,
          customer: {
            create: {
              name: sanitizeInput(payload.customerName),
              phone: sanitizeInput(payload.customerPhone),
              email: payload.customerEmail
                ? sanitizeInput(payload.customerEmail)
                : null,
              pickupTime: sanitizeInput(payload.pickupTime),
              notes: payload.notes ? sanitizeInput(payload.notes) : null,
            },
          },
        },
      });

      // 2. Create Order Items connected to Product
      for (const item of resolvedItems) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.dbProductId,
            productName: item.productName,
            price: item.displayPrice,
            unitPrice: item.unitPrice.toFixed(2),
            quantity: item.quantity,
          },
        });
      }

      return order;
    });

    // 3. Trigger Instant Customer SMS & Email Notifications
    if (payload.customerPhone) {
      await sendSmsNotification({
        phone: payload.customerPhone,
        message: SMS_TEMPLATES.orderConfirmed(
          payload.customerName,
          payload.orderId,
          payload.pickupTime
        ),
      });
    }

    if (payload.customerEmail) {
      await sendEmailReceipt({
        to: payload.customerEmail,
        customerName: payload.customerName,
        orderId: payload.orderId,
        subtotal: newOrder.subtotal,
        pickupTime: payload.pickupTime,
        paymentMethod: payload.paymentMethod,
        transactionId: payload.transactionId,
        items: payload.items,
      });
    }

    revalidatePath("/admin");
    return { success: true, data: newOrder };
  } catch (error) {
    console.error("Failed to create order in PostgreSQL:", error);
    return { success: false, error: "Database transaction failed." };
  }
}

/**
 * Fetch all orders from PostgreSQL for the Admin Dashboard (Admin-authenticated)
 */
export async function getDatabaseOrders(): Promise<{
  success: boolean;
  data?: BakeryOrder[];
  error?: string;
}> {
  try {
    await requireAdmin();

    const dbOrders = await prisma.order.findMany({
      include: {
        customer: true,
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const mapped: BakeryOrder[] = dbOrders.map((o) => ({
      orderId: o.orderId,
      createdAt: o.createdAt.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      createdAtISO: o.createdAt.toISOString(),
      subtotal: Number(o.numericTotal).toFixed(2),
      status: ALLOWED_ORDER_STATUSES.includes(o.status as OrderStatus)
        ? (o.status as OrderStatus)
        : "Reserved",
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      transactionId: o.transactionId || "",
      customer: {
        name: o.customer?.name || "Guest",
        phone: o.customer?.phone || "",
        email: o.customer?.email || "",
        pickupTime: o.customer?.pickupTime || "",
        notes: o.customer?.notes || undefined,
      },
      items: o.items.map((item) => {
        const fallbackProduct = ALL_PRODUCTS.find(
          (p) => p.id === item.product.productId || p.name === item.productName
        );
        return {
          quantity: item.quantity,
          product: fallbackProduct || {
            id: item.product.productId,
            name: item.productName,
            category: item.product.category as
              | "Brownies"
              | "Pastries"
              | "Puddings"
              | "Cakes"
              | "Cookies",
            price: item.price,
            description: item.product.description,
            ingredients: item.product.ingredients,
            pairing: item.product.pairing,
            rating: item.product.rating,
            badge: item.product.badge || undefined,
            image: item.product.image,
            prepTime: item.product.prepTime,
            calories: item.product.calories,
          },
        };
      }),
    }));

    return { success: true, data: mapped };
  } catch (error) {
    console.error("Failed to fetch database orders:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch orders.",
    };
  }
}

/**
 * Fetch current product stock status map from PostgreSQL
 */
export async function getDatabaseProductStock(): Promise<{
  success: boolean;
  data?: ProductStockMap;
}> {
  try {
    await requireAdmin();
    const products = await prisma.product.findMany({
      select: { productId: true, inStock: true },
    });
    const stockMap: ProductStockMap = {};
    for (const p of products) {
      stockMap[p.productId] = p.inStock;
    }
    return { success: true, data: stockMap };
  } catch (error) {
    console.error("Failed to fetch product stock:", error);
    return { success: false };
  }
}

/**
 * Update Order status in PostgreSQL and trigger SMS notification (Admin-authenticated)
 */
export async function updateDatabaseOrderStatus(
  orderId: string,
  newStatus: string
) {
  try {
    await requireAdmin();

    if (!ALLOWED_ORDER_STATUSES.includes(newStatus as OrderStatus)) {
      return { success: false, error: "Invalid order status." };
    }

    const updated = await prisma.order.update({
      where: { orderId },
      data: { status: newStatus },
      include: { customer: true },
    });

    // Send SMS Notification based on new status
    if (updated.customer?.phone) {
      if (newStatus === "In Oven") {
        await sendSmsNotification({
          phone: updated.customer.phone,
          message: SMS_TEMPLATES.orderInOven(orderId),
        });
      } else if (newStatus === "Ready For Pickup") {
        await sendSmsNotification({
          phone: updated.customer.phone,
          message: SMS_TEMPLATES.orderReady(
            orderId,
            "House 14, Road 53, Gulshan-2, Dhaka"
          ),
        });
      }
    }

    revalidatePath("/admin");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Failed to update order status:", error);
    return { success: false, error: "Failed to update order status." };
  }
}

/**
 * Toggle product stock status in PostgreSQL (Admin-authenticated)
 */
export async function toggleDatabaseProductStock(productId: string) {
  try {
    await requireAdmin();

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: productId }, { productId }] },
    });

    if (!product) return { success: false, error: "Product not found." };

    const updated = await prisma.product.update({
      where: { id: product.id },
      data: { inStock: !product.inStock },
    });

    // Invalidate Redis catalog cache
    await invalidateCache("products_catalog");

    revalidatePath("/");
    revalidatePath("/admin");
    return { success: true, data: updated };
  } catch (error) {
    console.error("Failed to toggle stock:", error);
    return { success: false, error: "Failed to toggle product stock." };
  }
}

/**
 * Subscribe email to newsletter in PostgreSQL
 */
export async function subscribeNewsletter(email: string) {
  try {
    const normalized = email?.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { success: false, error: "Invalid email address." };
    }

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email: normalized },
      update: {},
      create: { email: normalized },
    });
    return { success: true, data: subscriber };
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    return { success: false, error: "Failed to subscribe email." };
  }
}

/**
 * Delete an order and its related records from PostgreSQL (Admin-authenticated)
 */
export async function deleteDatabaseOrder(orderId: string) {
  try {
    await requireAdmin();

    const order = await prisma.order.findUnique({
      where: { orderId },
      include: { items: true },
    });

    if (!order) {
      return { success: false, error: "Order not found in database." };
    }

    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { orderId: order.id } }),
      prisma.customer.deleteMany({ where: { orderId: order.id } }),
      prisma.order.delete({ where: { id: order.id } }),
    ]);

    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete order:", error);
    return { success: false, error: "Failed to delete order from database." };
  }
}
