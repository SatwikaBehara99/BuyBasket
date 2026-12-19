import { NextResponse } from "next/server";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { getResendClient } from "@/lib/resend";

const VALID_STATUSES = new Set<string>(Object.values(OrderStatus));

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();
    const status = String(body.status || "").trim();
    const paymentStatus = body.paymentStatus
      ? String(body.paymentStatus).trim()
      : undefined;

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Invalid order status." },
        { status: 400 }
      );
    }

    const order = await prisma.order.update({
      where: { id },
      data: {
        status: status as OrderStatus,
        ...(paymentStatus && { paymentStatus }),
        ...(status === "CANCELLED" || status === "RETURNED"
          ? { requestType: "COMPLETED" }
          : {}),
      },
      include: {
        user: { select: { email: true, name: true } },
      },
    });

    const resendClient = getResendClient();
    if (order.user?.email && resendClient) {
      try {
        await resendClient.emails.send({
          from: "BuyBasket <onboarding@resend.dev>",
          to: order.user.email,
          subject: `Order #${order.id.slice(-8)} status updated: ${status}`,
          html: `<p>Hi ${order.user.name || "Customer"},</p>
            <p>Your BuyBasket order <strong>${order.id}</strong> is now <strong>${status}</strong>.</p>
            <p>Total amount: Rs ${order.amount}</p>`,
        });
      } catch (emailErr) {
        console.error("Order status email failed:", emailErr);
      }
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("Admin order PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
