import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

async function ensureDemoCoupons() {
  const count = await prisma.coupon.count();
  if (count === 0) {
    await prisma.coupon.createMany({
      data: [
        {
          code: "BASKET10",
          description: "Extra 10% off on orders above Rs 299 (up to Rs 200)",
          discountType: "PERCENT",
          discountValue: 10,
          minOrderAmount: 299,
          maxDiscount: 200,
          active: true,
        },
        {
          code: "SAVE100",
          description: "Flat Rs 100 off on orders above Rs 799",
          discountType: "FLAT",
          discountValue: 100,
          minOrderAmount: 799,
          maxDiscount: 100,
          active: true,
        },
      ],
      skipDuplicates: true,
    });
  }
}

export async function GET() {
  try {
    await ensureDemoCoupons();
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        active: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(coupons);
  } catch (error) {
    console.error("Coupons GET error:", error);
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureDemoCoupons();
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const subtotal = Number(body.subtotal) || 0;

    if (!code) {
      return NextResponse.json(
        { error: "Please enter a coupon code." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    const now = new Date();

    if (!coupon || !coupon.active || (coupon.expiresAt && coupon.expiresAt < now)) {
      return NextResponse.json(
        { error: "Invalid or expired coupon code." },
        { status: 400 }
      );
    }

    if (subtotal < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          error: `Minimum order value of Rs ${coupon.minOrderAmount} required for ${coupon.code}.`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      valid: true,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount,
      },
    });
  } catch (error) {
    console.error("Coupon validate error:", error);
    return NextResponse.json(
      { error: "Failed to validate coupon" },
      { status: 500 }
    );
  }
}
