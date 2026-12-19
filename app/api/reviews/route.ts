import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json(
        { error: "productId is required" },
        { status: 400 }
      );
    }

    const reviews = await prisma.review.findMany({
      where: { productId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
    });

    const reviewerIds = Array.from(new Set(reviews.map((r) => r.userId)));
    const verifiedOrderItems =
      reviewerIds.length > 0
        ? await prisma.orderItem.findMany({
            where: {
              variant: { productId },
              order: {
                userId: { in: reviewerIds },
                status: { notIn: ["CANCELLED", "FAILED"] },
              },
            },
            select: {
              order: { select: { userId: true } },
            },
          })
        : [];

    const verifiedUserIds = new Set(
      verifiedOrderItems
        .map((oi) => oi.order.userId)
        .filter(Boolean) as string[]
    );

    const enriched = reviews
      .map((r) => ({
        id: r.id,
        productId: r.productId,
        userName: r.userName,
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        status: r.status,
        createdAt: r.createdAt,
        verifiedPurchase: verifiedUserIds.has(r.userId),
      }))
      .sort((a, b) => {
        if (a.verifiedPurchase !== b.verifiedPurchase) {
          return Number(b.verifiedPurchase) - Number(a.verifiedPurchase);
        }
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

    const count = enriched.length;
    const average =
      count > 0
        ? Number(
            (enriched.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1)
          )
        : 0;

    return NextResponse.json({ reviews: enriched, count, average });
  } catch (error) {
    console.error("Reviews GET error:", error);
    return NextResponse.json(
      { error: "Failed to load reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please login to submit a review" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const productId = String(body.productId || "").trim();
    const rating = Math.floor(Number(body.rating));
    const title = body.title ? String(body.title).trim().slice(0, 100) : null;
    const comment = String(body.comment || "").trim();

    if (!productId || !Number.isFinite(rating) || rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Please provide a valid rating between 1 and 5." },
        { status: 400 }
      );
    }

    if (comment.length < 5 || comment.length > 1000) {
      return NextResponse.json(
        { error: "Review comment must be between 5 and 1000 characters." },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const existingReview = await prisma.review.findFirst({
      where: { productId, userId: user.id },
      select: { id: true },
    });

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already submitted a review for this product." },
        { status: 409 }
      );
    }

    const verifiedPurchaseItem = await prisma.orderItem.findFirst({
      where: {
        variant: { productId },
        order: {
          userId: user.id,
          status: { notIn: ["CANCELLED", "FAILED"] },
        },
      },
      select: { id: true },
    });

    const review = await prisma.review.create({
      data: {
        productId,
        userId: user.id,
        userName: user.name || user.email.split("@")[0],
        rating,
        title,
        comment,
        status: "APPROVED",
      },
    });

    return NextResponse.json(
      {
        id: review.id,
        productId: review.productId,
        userName: review.userName,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        status: review.status,
        createdAt: review.createdAt,
        verifiedPurchase: Boolean(verifiedPurchaseItem),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Reviews POST error:", error);
    return NextResponse.json(
      { error: "Failed to post review" },
      { status: 500 }
    );
  }
}
