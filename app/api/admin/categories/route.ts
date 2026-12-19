import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { categories as defaultCategories } from "@/lib/categories";

async function seedCategoriesIfEmpty() {
  const count = await prisma.category.count();
  if (count === 0) {
    await prisma.category.createMany({
      data: defaultCategories.map((c) => ({
        name: c.name,
        slug: c.id,
        description: `${c.name} essentials and curated products`,
        subcategoriesJson: JSON.stringify(c.sub),
        active: true,
      })),
      skipDuplicates: true,
    });
  }
}

export async function GET() {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await seedCategoriesIfEmpty();
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
    });
    return NextResponse.json(categories);
  } catch (error) {
    console.error("Admin categories GET error:", error);
    return NextResponse.json(
      { error: "Failed to load categories" },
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
    const slug = String(
      body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    )
      .trim()
      .toLowerCase();
    const description = body.description ? String(body.description).trim() : null;
    const subcategoriesJson = body.subcategoriesJson
      ? String(body.subcategoriesJson)
      : JSON.stringify([]);
    const active = body.active !== undefined ? Boolean(body.active) : true;

    if (!name || !slug) {
      return NextResponse.json(
        { error: "Category name is required" },
        { status: 400 }
      );
    }

    const created = await prisma.category.create({
      data: { name, slug, description, subcategoriesJson, active },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("Admin category POST error:", error);
    return NextResponse.json(
      { error: "Failed to create category (name or slug may already exist)" },
      { status: 400 }
    );
  }
}
