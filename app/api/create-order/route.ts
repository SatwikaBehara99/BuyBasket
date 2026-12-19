import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { calculateOrderPricing, toIntegerCurrency } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const couponCode = body.couponCode
      ? String(body.couponCode).trim().toUpperCase()
      : null;

    if (rawItems.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    const variantIds = rawItems
      .map((i: { variantId?: string }) => String(i?.variantId || ""))
      .filter(Boolean);

    const variants = await prisma.productVariant.findMany({
      where: { id: { in: variantIds } },
    });

    const lines = rawItems
      .map((item: { variantId?: string; quantity?: number }) => {
        const variant = variants.find((v) => v.id === item.variantId);
        if (!variant) return null;
        return {
          price: toIntegerCurrency(variant.price),
          quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        };
      })
      .filter(Boolean) as { price: number; quantity: number }[];

    const coupon = couponCode
      ? await prisma.coupon.findUnique({ where: { code: couponCode } })
      : null;

    const validCoupon =
      coupon && coupon.active && (!coupon.expiresAt || coupon.expiresAt >= new Date())
        ? coupon
        : null;

    const pricing = calculateOrderPricing(lines, validCoupon);

    return NextResponse.json({
      demo: true,
      demoSessionId: `DEMO_SESS_${Date.now().toString(36).toUpperCase()}`,
      pricing,
    });
  } catch (error) {
    console.error("Demo payment session error:", error);
    return NextResponse.json(
      { error: "Failed to initialize demo payment session" },
      { status: 500 }
    );
  }
}
