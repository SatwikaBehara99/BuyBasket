import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { calculateOrderPricing, toIntegerCurrency } from "@/lib/pricing";
import { evaluateDemoFraudRisk } from "@/lib/fraud-risk";
import { getResendClient } from "@/lib/resend";

interface IncomingItem {
  variantId: string;
  quantity: number;
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(orders);
  } catch (error) {
    console.error("Orders GET error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please login to place order" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const addressId = String(body.addressId || "").trim();
    const paymentMethod = String(body.paymentMethod || "COD").toUpperCase();
    const simulateOutcome =
      body.simulateOutcome === "FAILURE" ? "FAILURE" : "SUCCESS";
    const couponCodeInput = body.couponCode
      ? String(body.couponCode).trim().toUpperCase()
      : null;

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (!["COD", "DEMO_ONLINE", "UPI", "CARD"].includes(paymentMethod)) {
      return NextResponse.json(
        { error: "Unsupported payment method" },
        { status: 400 }
      );
    }

    // Aggregate quantities per variantId and validate positive integer quantities
    const qtyByVariant = new Map<string, number>();
    for (const entry of rawItems as IncomingItem[]) {
      const variantId = String(entry?.variantId || "").trim();
      const qty = Math.floor(Number(entry?.quantity));
      if (!variantId || !Number.isFinite(qty) || qty < 1 || qty > 50) {
        return NextResponse.json(
          { error: "Invalid item or quantity in cart." },
          { status: 400 }
        );
      }
      qtyByVariant.set(variantId, (qtyByVariant.get(variantId) || 0) + qty);
    }

    const address = await prisma.address.findFirst({
      where: { id: addressId, userId: user.id },
    });

    if (!address) {
      return NextResponse.json(
        { error: "Please select a valid delivery address." },
        { status: 400 }
      );
    }

    const variantIds = Array.from(qtyByVariant.keys());
    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: { product: true },
    });

    if (variants.length !== variantIds.length) {
      return NextResponse.json(
        { error: "One or more selected products are no longer available." },
        { status: 400 }
      );
    }

    for (const v of variants) {
      if (v.product.status !== "ACTIVE") {
        return NextResponse.json(
          { error: `${v.product.name} is currently unavailable.` },
          { status: 400 }
        );
      }
      const requestedQty = qtyByVariant.get(v.id) || 0;
      if (v.stock < requestedQty) {
        return NextResponse.json(
          {
            error: `Insufficient stock for ${v.product.name} (${v.name}). Available: ${v.stock}`,
          },
          { status: 400 }
        );
      }
    }

    // Server-side coupon validation
    let validCoupon = null;
    if (couponCodeInput) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: couponCodeInput },
      });
      const now = new Date();
      if (
        !coupon ||
        !coupon.active ||
        (coupon.expiresAt && coupon.expiresAt < now)
      ) {
        return NextResponse.json(
          { error: "Coupon code is invalid or expired." },
          { status: 400 }
        );
      }
      validCoupon = coupon;
    }

    const pricedLines = variants.map((v) => ({
      price: toIntegerCurrency(v.price),
      quantity: qtyByVariant.get(v.id) || 1,
    }));

    const pricing = calculateOrderPricing(pricedLines, validCoupon);

    if (validCoupon && pricing.subtotal < validCoupon.minOrderAmount) {
      return NextResponse.json(
        {
          error: `Coupon ${validCoupon.code} requires a minimum order of Rs ${validCoupon.minOrderAmount}.`,
        },
        { status: 400 }
      );
    }

    // Demo fraud-risk calculation
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { createdAt: true },
    });
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [recentOrdersCount24h, failedOrdersCount] = await Promise.all([
      prisma.order.count({
        where: { userId: user.id, createdAt: { gte: oneDayAgo } },
      }),
      prisma.order.count({
        where: { userId: user.id, status: OrderStatus.FAILED },
      }),
    ]);

    const accountAgeDays = dbUser
      ? (Date.now() - dbUser.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      : 0;
    const totalUnits = Array.from(qtyByVariant.values()).reduce(
      (sum, q) => sum + q,
      0
    );

    const risk = evaluateDemoFraudRisk({
      amount: pricing.total,
      itemCount: totalUnits,
      paymentMethod,
      recentOrdersCount24h,
      failedOrdersCount,
      accountAgeDays,
    });

    const isOnline = paymentMethod !== "COD";
    const isPaymentFailure = isOnline && simulateOutcome === "FAILURE";

    const orderStatus: OrderStatus = isPaymentFailure
      ? OrderStatus.FAILED
      : OrderStatus.PROCESSING;
    const paymentStatus = isPaymentFailure
      ? "FAILED"
      : isOnline
      ? "PAID"
      : "COD_PENDING";
    const paymentRef = isOnline
      ? `DEMO_${isPaymentFailure ? "FAIL" : "PAY"}_${Date.now().toString(36).toUpperCase()}`
      : `COD_${Date.now().toString(36).toUpperCase()}`;

    const order = await prisma.$transaction(async (tx) => {
      if (!isPaymentFailure) {
        // Atomically verify & decrement stock
        for (const v of variants) {
          const qty = qtyByVariant.get(v.id) || 0;
          const updated = await tx.productVariant.updateMany({
            where: {
              id: v.id,
              stock: { gte: qty },
            },
            data: {
              stock: { decrement: qty },
            },
          });

          if (updated.count === 0) {
            throw new Error(`STOCK_CONFLICT:${v.product.name} (${v.name})`);
          }
        }

        if (validCoupon) {
          await tx.coupon.update({
            where: { id: validCoupon.id },
            data: { usageCount: { increment: 1 } },
          });
        }

        // Clear user's persisted DB cart on successful order
        const userCart = await tx.cart.findFirst({ where: { userId: user.id } });
        if (userCart) {
          await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
        }
      }

      return tx.order.create({
        data: {
          amount: pricing.total,
          subtotal: pricing.subtotal,
          discount: pricing.discount,
          deliveryFee: pricing.deliveryFee,
          couponCode: validCoupon?.code ?? null,
          status: orderStatus,
          paymentStatus,
          paymentRef,
          userId: user.id,
          paymentMethod,
          deliveryName: address.name,
          deliveryPhone: address.phone,
          deliveryPincode: address.pincode,
          deliveryLocality: address.locality,
          deliveryArea: address.area,
          deliveryCity: address.city,
          deliveryState: address.state,
          deliveryLandmark: address.landmark,
          riskScore: risk.riskScore,
          riskLevel: risk.riskLevel,
          riskReasons: JSON.stringify(risk.reasons),
          items: {
            create: variants.map((v) => ({
              variantId: v.id,
              name: v.product.name,
              variantName: v.name,
              quantity: qtyByVariant.get(v.id) || 1,
              priceAtPurchase: toIntegerCurrency(v.price),
            })),
          },
        },
        include: { items: true },
      });
    });

    const resendClient = getResendClient();
    if (!isPaymentFailure && user.email && resendClient) {
      try {
        await resendClient.emails.send({
          from: "BuyBasket <onboarding@resend.dev>",
          to: user.email,
          subject: `Order Confirmed (#${order.id.slice(-8)})`,
          html: `<p>Hi ${user.name || "Customer"},</p>
            <p>Thank you for your BuyBasket demo order <strong>${order.id}</strong>.</p>
            <p>Total: Rs ${order.amount} (${paymentMethod} - ${paymentStatus})</p>`,
        });
      } catch (emailErr) {
        console.error("Order confirmation email failed:", emailErr);
      }
    }

    if (isPaymentFailure) {
      return NextResponse.json(
        {
          success: false,
          error: "Simulated online payment failed. You can retry payment from the order.",
          order,
        },
        { status: 402 }
      );
    }

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("STOCK_CONFLICT:")) {
      return NextResponse.json(
        { error: `${message.replace("STOCK_CONFLICT:", "")} just went out of stock.` },
        { status: 409 }
      );
    }
    console.error("ORDER API ERROR:", error);
    return NextResponse.json({ error: "Order failed" }, { status: 500 });
  }
}
