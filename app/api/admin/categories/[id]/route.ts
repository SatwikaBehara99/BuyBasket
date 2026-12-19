import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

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

    const updated = await prisma.category.update({
      where: { id },
      data: {
        ...(typeof body.name === "string" && { name: body.name.trim() }),
        ...(typeof body.description === "string" && {
          description: body.description.trim(),
        }),
        ...(typeof body.active === "boolean" && { active: body.active }),
        ...(typeof body.subcategoriesJson === "string" && {
          subcategoriesJson: body.subcategoriesJson,
        }),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Admin category PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    await prisma.category.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin category DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
