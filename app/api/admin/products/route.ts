import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const products = await prisma.product.findMany({
      include: { variants: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(products);
  } catch (error) {
    console.error("Admin products GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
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
    const name = String(body.name || "").trim();
    const description = body.description ? String(body.description).trim() : null;
    const category = body.category ? String(body.category).trim() : null;
    const subcategory = body.subcategory ? String(body.subcategory).trim() : null;
    const subSubcategory =
      body.subSubCategory || body.subSubcategory
        ? String(body.subSubCategory || body.subSubcategory).trim()
        : null;
    const brand = body.brand ? String(body.brand).trim() : null;
    const featured = Boolean(body.featured);
    const status = typeof body.status === "string" ? body.status : "ACTIVE";
    const variants = Array.isArray(body.variants) ? body.variants : [];

    if (!name || variants.length === 0) {
      return NextResponse.json(
        { error: "Product name and at least one variant are required." },
        { status: 400 }
      );
    }

    const cleanVariants = variants.map((v: Record<string, unknown>, i: number) => {
      const price = Math.max(0, Number(v.price) || 0);
      const stock = Math.max(0, Math.floor(Number(v.stock) || 0));
      const img = typeof v.image === "string" ? v.image.trim() : "";

      return {
        name: String(v.name || v.variantName || `Variant ${i + 1}`).trim(),
        sku: v.sku ? String(v.sku).trim() : null,
        color: v.color ? String(v.color).trim() : null,
        size: v.size ? String(v.size).trim() : null,
        price,
        stock,
        image: img || "/product-placeholder.svg",
      };
    });

    const product = await prisma.product.create({
      data: {
        name,
        description,
        category,
        subcategory,
        subSubcategory,
        brand,
        featured,
        status,
        variants: {
          create: cleanVariants,
        },
      },
      include: { variants: true },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Admin products POST error:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
