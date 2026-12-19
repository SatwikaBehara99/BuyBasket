import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json([]);
  }

  const wishlist = await prisma.wishlist.findFirst({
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

  return NextResponse.json(wishlist?.items || []);
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }

  const body = await req.json();
  const variantId = String(body.variantId || "").trim();
  if (!variantId) {
    return NextResponse.json({ error: "Variant ID required" }, { status: 400 });
  }

  let wishlist = await prisma.wishlist.findFirst({
    where: { userId: user.id },
  });

  if (!wishlist) {
    wishlist = await prisma.wishlist.create({
      data: { userId: user.id },
    });
  }

  try {
    await prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        variantId,
      },
    });
  } catch {
    return NextResponse.json({ message: "Already saved" });
  }

  return NextResponse.json({ message: "Saved" });
}

export async function DELETE(req: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const variantId = String(body.variantId || "").trim();

  const wishlist = await prisma.wishlist.findFirst({
    where: { userId: user.id },
  });

  if (!wishlist) return NextResponse.json({ message: "Removed" });

  await prisma.wishlistItem.deleteMany({
    where: {
      wishlistId: wishlist.id,
      variantId,
    },
  });

  return NextResponse.json({ message: "Removed" });
}
