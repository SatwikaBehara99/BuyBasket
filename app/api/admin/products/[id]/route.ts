import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Product ID missing" }, { status: 400 });
    }

    const orderItemCount = await prisma.orderItem.count({
      where: { variant: { productId: id } },
    });

    if (orderItemCount > 0) {
      // Preserve historical order records by archiving instead of deleting ordered variants
      await prisma.$transaction([
        prisma.cartItem.deleteMany({ where: { variant: { productId: id } } }),
        prisma.wishlistItem.deleteMany({ where: { variant: { productId: id } } }),
        prisma.productVariant.updateMany({
          where: { productId: id },
          data: { stock: 0 },
        }),
        prisma.product.update({
          where: { id },
          data: { status: "ARCHIVED", featured: false },
        }),
      ]);

      return NextResponse.json({
        success: true,
        archived: true,
        message: "Product has existing orders, so it was archived to preserve order history.",
      });
    }

    await prisma.$transaction([
      prisma.cartItem.deleteMany({ where: { variant: { productId: id } } }),
      prisma.wishlistItem.deleteMany({ where: { variant: { productId: id } } }),
      prisma.productVariant.deleteMany({ where: { productId: id } }),
      prisma.product.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true, archived: false });
  } catch (error) {
    console.error("Admin product DELETE error:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "Product ID missing" }, { status: 400 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();
    const variantsInput = Array.isArray(body.variants) ? body.variants : [];

    if (!name || variantsInput.length === 0) {
      return NextResponse.json(
        { error: "Product name and at least one variant are required." },
        { status: 400 }
      );
    }

    const existingVariants = await prisma.productVariant.findMany({
      where: { productId: id },
      include: { _count: { select: { orderItems: true } } },
    });

    const incomingIds = new Set(
      variantsInput
        .map((v: Record<string, unknown>) => (typeof v.id === "string" ? v.id : null))
        .filter(Boolean) as string[]
    );

    const updatedProduct = await prisma.$transaction(async (tx) => {
      // Update or archive/delete removed variants safely
      for (const existing of existingVariants) {
        if (!incomingIds.has(existing.id)) {
          if (existing._count.orderItems > 0) {
            await tx.productVariant.update({
              where: { id: existing.id },
              data: { stock: 0 },
            });
          } else {
            await tx.productVariant.delete({ where: { id: existing.id } });
          }
        }
      }

      for (let i = 0; i < variantsInput.length; i++) {
        const v = variantsInput[i] as Record<string, unknown>;
        const variantName = String(
          v.variantName || v.name || `Variant ${i + 1}`
        ).trim();
        const price = Math.max(0, Number(v.price) || 0);
        const stock = Math.max(0, Math.floor(Number(v.stock) || 0));
        const img = typeof v.image === "string" ? v.image.trim() : "";

        const variantData = {
          name: variantName,
          sku: v.sku ? String(v.sku).trim() : null,
          color: v.color ? String(v.color).trim() : null,
          size: v.size ? String(v.size).trim() : null,
          price,
          stock,
          image: img || "/product-placeholder.svg",
        };

        if (typeof v.id === "string" && existingVariants.some((e) => e.id === v.id)) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: variantData,
          });
        } else {
          await tx.productVariant.create({
            data: {
              ...variantData,
              productId: id,
            },
          });
        }
      }

      return tx.product.update({
        where: { id },
        data: {
          name,
          description: body.description ? String(body.description).trim() : null,
          category: body.category ? String(body.category).trim() : null,
          subcategory: body.subcategory ? String(body.subcategory).trim() : null,
          subSubcategory:
            body.subSubCategory || body.subSubcategory
              ? String(body.subSubCategory || body.subSubcategory).trim()
              : null,
          brand: body.brand ? String(body.brand).trim() : null,
          featured: Boolean(body.featured),
          status: typeof body.status === "string" ? body.status : "ACTIVE",
        },
        include: { variants: true },
      });
    });

    return NextResponse.json(updatedProduct);
  } catch (error) {
    console.error("Admin product PUT error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
