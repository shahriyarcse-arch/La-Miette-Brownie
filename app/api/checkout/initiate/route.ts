import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_PAYMENT_METHODS,
  generateOrderId,
  initiatePayment,
  PaymentInitiateRequest,
} from "@/lib/payment";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    // 1. Rate Limiting Check (Anti-Spam Guard: Max 10 requests per minute per IP)
    const forwardedFor = req.headers.get("x-forwarded-for") || "";
    const clientIp =
      forwardedFor.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "client_ip_local";
    const rateLimit = await checkRateLimit(clientIp, 10, 60);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many checkout attempts. Please wait 1 minute.",
        },
        { status: 429 }
      );
    }

    const body = (await req.json()) as Partial<PaymentInitiateRequest>;

    if (
      !Number.isFinite(body.amount) ||
      (body.amount ?? 0) <= 0 ||
      typeof body.customerName !== "string" ||
      body.customerName.trim().length < 2 ||
      typeof body.customerPhone !== "string" ||
      body.customerPhone.trim().length < 6 ||
      !body.paymentMethod ||
      !ALLOWED_PAYMENT_METHODS.includes(body.paymentMethod)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid or missing order details." },
        { status: 400 }
      );
    }

    // Generate cryptographically random orderId on the server
    const serverOrderId = generateOrderId();

    const response = await initiatePayment({
      orderId: serverOrderId,
      amount: body.amount as number,
      customerName: body.customerName.trim(),
      customerPhone: body.customerPhone.trim(),
      customerEmail:
        typeof body.customerEmail === "string"
          ? body.customerEmail.trim()
          : undefined,
      paymentMethod: body.paymentMethod,
      itemsCount: Number.isFinite(body.itemsCount)
        ? Math.max(1, Math.floor(body.itemsCount as number))
        : 1,
    });

    return NextResponse.json(response, {
      status: response.success ? 200 : 400,
    });
  } catch (error) {
    console.error("Payment initiation error:", error);
    return NextResponse.json(
      { success: false, message: "Server error initiating payment." },
      { status: 500 }
    );
  }
}
