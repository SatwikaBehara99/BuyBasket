import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(coupons);
  } catch (error) {
    console.error("Admin coupons GET error:", error);
    return NextResponse.json(
      { error: "Failed to load coupons" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    const description = body.description ? String(body.description).trim() : null;
    const discountType = body.discountType === "FLAT" ? "FLAT" : "PERCENT";
    const discountValue = Math.max(1, Math.floor(Number(body.discountValue) || 0));
    const minOrderAmount = Math.max(
      0,
      Math.floor(Number(body.minOrderAmount) || 0)
    );
    const maxDiscount = body.maxDiscount
      ? Math.max(1, Math.floor(Number(body.maxDiscount)))
      : null;
    const expiresAt = body.expiresAt ? new Date(String(body.expiresAt)) : null;

    if (!code || discountValue < 1) {
      return NextResponse.json(
        { error: "Valid coupon code and discount value are required." },
        { status: 400 }
      );
    }

    if (discountType === "PERCENT" && discountValue > 80) {
      return NextResponse.json(
        { error: "Percentage discount cannot exceed 80%." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        description,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscount,
        active: true,
        expiresAt,
      },
    });

    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    console.error("Admin coupon POST error:", error);
    return NextResponse.json(
      { error: "Failed to create coupon (code may already exist)." },
      { status: 400 }
    );
  }
}
