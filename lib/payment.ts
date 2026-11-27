/**
 * La Miette Brownie — Payment Gateway Integration Engine
 * Supports: bKash Direct Checkout, SSLCommerz (Cards/Nagad/Rocket), Cash on Pickup
 */

import crypto from "node:crypto";

export type PaymentMethod = "bkash" | "sslcommerz" | "nagad" | "cash_on_pickup";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";

export const ALLOWED_PAYMENT_METHODS: readonly PaymentMethod[] = [
  "bkash",
  "sslcommerz",
  "nagad",
  "cash_on_pickup",
] as const;

export interface PaymentInitiateRequest {
  orderId?: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  paymentMethod: PaymentMethod;
  itemsCount: number;
}

export interface PaymentInitiateResponse {
  success: boolean;
  gatewayUrl?: string;
  orderId: string;
  transactionId: string;
  paymentMethod: PaymentMethod;
  message: string;
  requiresRedirect: boolean;
  isSandbox?: boolean;
}

/**
 * Generate a cryptographically random order ID (e.g. "MK-492817")
 */
export function generateOrderId(): string {
  const num = crypto.randomInt(100000, 999999);
  return `MK-${num}`;
}

/**
 * Generate a cryptographically random merchant transaction ID
 */
export function generateTransactionId(prefix: string = "TXN"): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const randomStr = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${timestamp}-${randomStr}`;
}

/**
 * Initiates payment request to selected gateway
 */
export async function initiatePayment(
  req: PaymentInitiateRequest
): Promise<PaymentInitiateResponse> {
  const orderId = req.orderId || generateOrderId();
  const transactionId = generateTransactionId(req.paymentMethod.toUpperCase());
  const isSandboxMode = process.env.PAYMENT_MODE !== "live";

  // 1. Cash on Pickup — Immediate success confirmation
  if (req.paymentMethod === "cash_on_pickup") {
    return {
      success: true,
      orderId,
      transactionId,
      paymentMethod: req.paymentMethod,
      message: "Reservation confirmed. Pay cash upon bakery hearth pickup.",
      requiresRedirect: false,
      isSandbox: isSandboxMode,
    };
  }

  // 2. Live Gateway Guard — fail closed if live mode is enabled without merchant credentials
  if (!isSandboxMode) {
    if (
      req.paymentMethod === "bkash" &&
      (!process.env.BKASH_APP_KEY || !process.env.BKASH_APP_SECRET)
    ) {
      return {
        success: false,
        orderId,
        transactionId,
        paymentMethod: req.paymentMethod,
        message: "bKash live merchant credentials are not configured.",
        requiresRedirect: false,
      };
    }

    if (
      (req.paymentMethod === "sslcommerz" || req.paymentMethod === "nagad") &&
      (!process.env.SSLCOMMERZ_STORE_ID ||
        !process.env.SSLCOMMERZ_STORE_PASSWORD)
    ) {
      return {
        success: false,
        orderId,
        transactionId,
        paymentMethod: req.paymentMethod,
        message: "SSLCommerz live store credentials are not configured.",
        requiresRedirect: false,
      };
    }
  }

  // 3. bKash Merchant Gateway Integration (Sandbox)
  if (req.paymentMethod === "bkash") {
    const params = new URLSearchParams({
      method: "bkash",
      trx: transactionId,
      amount: req.amount.toFixed(2),
      orderId,
    });
    return {
      success: true,
      orderId,
      transactionId,
      paymentMethod: "bkash",
      gatewayUrl: `/checkout/pay?${params.toString()}`,
      message: "Redirecting to bKash Direct Checkout (Sandbox)...",
      requiresRedirect: true,
      isSandbox: true,
    };
  }

  // 4. SSLCommerz Gateway (Supports Visa, Mastercard, Nagad, Rocket) (Sandbox)
  if (req.paymentMethod === "sslcommerz" || req.paymentMethod === "nagad") {
    const params = new URLSearchParams({
      method: req.paymentMethod,
      trx: transactionId,
      amount: req.amount.toFixed(2),
      orderId,
    });
    return {
      success: true,
      orderId,
      transactionId,
      paymentMethod: req.paymentMethod,
      gatewayUrl: `/checkout/pay?${params.toString()}`,
      message: "Redirecting to Payment Gateway (Sandbox)...",
      requiresRedirect: true,
      isSandbox: true,
    };
  }

  return {
    success: false,
    orderId,
    transactionId,
    paymentMethod: req.paymentMethod,
    message: "Invalid payment method selected.",
    requiresRedirect: false,
  };
}
