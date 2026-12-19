import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

async function getOrCreateCart(userId: string) {
  let cart = await prisma.cart.findFirst({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }
  return cart;
}

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ items: [] });
    }

    const cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            variant: {
              include: { product: true },
            },
          },
        },
      },
    });

    const formatted = (cart?.items || [])
      .filter((ci) => ci.variant && ci.variant.product.status === "ACTIVE")
      .map((ci) => ({
        id: ci.id,
        variantId: ci.variantId,
        productId: ci.variant.productId,
        name: ci.variant.product.name,
        variant: ci.variant.name,
        price: ci.variant.price,
        mrp: Math.round(ci.variant.price * 1.15),
        stock: ci.variant.stock,
        rating: 4.5,
        quantity: ci.quantity,
        image: ci.variant.image || "/product-placeholder.svg",
      }));

    return NextResponse.json({ items: formatted });
  } catch (error) {
    console.error("CART GET ERROR:", error);
    return NextResponse.json({ error: "Failed to load cart" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    }

    const body = await req.json();

    // Support merging an array of guest cart items on login
    if (Array.isArray(body.mergeItems)) {
      const cart = await getOrCreateCart(user.id);
      for (const raw of body.mergeItems) {
        const variantId = String(raw?.variantId || "").trim();
        const qty = Math.max(1, Math.floor(Number(raw?.quantity) || 1));
        if (!variantId) continue;
        const variant = await prisma.productVariant.findUnique({
          where: { id: variantId },
        });
        if (!variant || variant.stock <= 0) continue;

        const existing = await prisma.cartItem.findFirst({
          where: { cartId: cart.id, variantId },
        });
        const targetQty = Math.min(
          variant.stock,
          (existing?.quantity || 0) + qty
        );
        if (existing) {
          await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: targetQty },
          });
        } else {
          await prisma.cartItem.create({
            data: { cartId: cart.id, variantId, quantity: targetQty },
          });
        }
      }
      return NextResponse.json({ success: true });
    }

    const variantId = String(body.variantId || "").trim();
    const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));

    if (!variantId) {
      return NextResponse.json({ error: "Variant ID required" }, { status: 400 });
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant || variant.stock <= 0) {
      return NextResponse.json(
        { error: "Item is out of stock" },
        { status: 400 }
      );
    }

    const cart = await getOrCreateCart(user.id);
    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, variantId },
    });

    if (existingItem) {
      const newQty = Math.min(variant.stock, existingItem.quantity + quantity);
      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId,
          quantity: Math.min(variant.stock, quantity),
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CART POST ERROR:", error);
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const variantId = String(body.variantId || "").trim();
    const quantity = Math.max(1, Math.floor(Number(body.quantity) || 1));

    const cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (!cart) {
      return NextResponse.json({ error: "Cart not found" }, { status: 404 });
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    const cappedQty = Math.min(Math.max(1, variant.stock), quantity);
    await prisma.cartItem.updateMany({
      where: { cartId: cart.id, variantId },
      data: { quantity: cappedQty },
    });

    return NextResponse.json({ success: true, quantity: cappedQty });
  } catch (error) {
    console.error("CART PUT ERROR:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const cart = await prisma.cart.findFirst({ where: { userId: user.id } });
    if (!cart) return NextResponse.json({ success: true });

    if (body.clearAll) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    } else if (body.variantId) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, variantId: String(body.variantId) },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CART DELETE ERROR:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
