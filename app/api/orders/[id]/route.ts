import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            variant: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("Order GET error:", error);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const action = String(body.action || "").toUpperCase();
    const reason = body.reason ? String(body.reason).trim() : "";

    const order = await prisma.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.userId !== user.id && user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (action === "CANCEL") {
      if (
        order.status !== OrderStatus.PENDING &&
        order.status !== OrderStatus.PROCESSING
      ) {
        return NextResponse.json(
          { error: "Only pending or processing orders can be cancelled." },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        const claimed = await tx.order.updateMany({
          where: {
            id: order.id,
            status: { in: [OrderStatus.PENDING, OrderStatus.PROCESSING] },
          },
          data: {
            status: OrderStatus.CANCELLED,
            cancelReason: reason || "Cancelled by customer",
            requestType: "CANCELLED",
            paymentStatus:
              order.paymentStatus === "PAID" ? "REFUNDED" : order.paymentStatus,
          },
        });

        if (claimed.count === 0) {
          throw new Error("INVALID_STATE:Order can no longer be cancelled.");
        }

        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stock: { increment: item.quantity } },
          });
        }

        return tx.order.findUnique({
          where: { id: order.id },
          include: { items: true },
        });
      });

      return NextResponse.json({ success: true, order: updated });
    }

    if (action === "RETURN") {
      if (order.status !== OrderStatus.DELIVERED) {
        return NextResponse.json(
          { error: "Return requests are only allowed after delivery." },
          { status: 400 }
        );
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          returnReason: reason || "Customer requested return",
          requestType: "RETURN_REQUESTED",
        },
        include: { items: true },
      });

      return NextResponse.json({ success: true, order: updated });
    }

    if (action === "RETRY_PAYMENT") {
      if (order.status !== OrderStatus.FAILED) {
        return NextResponse.json(
          { error: "Only failed orders can retry payment." },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        // Atomically transition FAILED -> PROCESSING to prevent double stock decrement
        const claimed = await tx.order.updateMany({
          where: {
            id: order.id,
            status: OrderStatus.FAILED,
          },
          data: {
            status: OrderStatus.PROCESSING,
            paymentStatus: "PAID",
            paymentRef: `DEMO_RETRY_${Date.now().toString(36).toUpperCase()}`,
          },
        });

        if (claimed.count === 0) {
          throw new Error("INVALID_STATE:Order payment has already been processed.");
        }

        // Revalidate coupon if one was applied to this order
        if (order.couponCode) {
          const coupon = await tx.coupon.findUnique({
            where: { code: order.couponCode },
          });
          const now = new Date();
          const orderSubtotal = order.subtotal ?? order.amount;

          if (
            !coupon ||
            !coupon.active ||
            (coupon.expiresAt && coupon.expiresAt < now) ||
            orderSubtotal < coupon.minOrderAmount
          ) {
            throw new Error(
              `COUPON_INVALID:Coupon ${order.couponCode} is no longer valid or has expired. Please place a new order.`
            );
          }

          await tx.coupon.update({
            where: { id: coupon.id },
            data: { usageCount: { increment: 1 } },
          });
        }

        for (const item of order.items) {
          const dec = await tx.productVariant.updateMany({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } },
          });
          if (dec.count === 0) {
            throw new Error(`STOCK_CONFLICT:${item.name}`);
          }
        }

        return tx.order.findUnique({
          where: { id: order.id },
          include: { items: true },
        });
      });

      return NextResponse.json({ success: true, order: updated });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("STOCK_CONFLICT:")) {
      return NextResponse.json(
        { error: `${message.replace("STOCK_CONFLICT:", "")} is out of stock.` },
        { status: 409 }
      );
    }
    if (message.startsWith("COUPON_INVALID:")) {
      return NextResponse.json(
        { error: message.replace("COUPON_INVALID:", "") },
        { status: 400 }
      );
    }
    if (message.startsWith("INVALID_STATE:")) {
      return NextResponse.json(
        { error: message.replace("INVALID_STATE:", "") },
        { status: 409 }
      );
    }
    console.error("Order PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
