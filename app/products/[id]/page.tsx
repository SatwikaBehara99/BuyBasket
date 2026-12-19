import { prisma } from "@/lib/prisma";
import ProductClient from "./ProductClient";
import { Metadata } from "next";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id },
    select: { name: true, description: true },
  });

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  return {
    title: `${product.name} | BuyBasket`,
    description:
      product.description ||
      `Buy ${product.name} online at the best price.`,
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;

  const product = await prisma.product.findFirst({
    where: {
      id,
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      brand: true,
      variants: {
        select: {
          id: true,
          name: true,
          price: true,
          stock: true,
          image: true,
          color: true,
          size: true,
        },
        orderBy: { price: "asc" },
      },
    },
  });

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Product Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This item may have been archived or is no longer available.
        </p>
        <Link
          href="/products"
          className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  const [relatedProducts, reviews] = await Promise.all([
    prisma.product.findMany({
      where: {
        category: product.category,
        status: "ACTIVE",
        NOT: { id: product.id },
        variants: { some: {} },
      },
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        brand: true,
        variants: {
          select: {
            id: true,
            name: true,
            price: true,
            stock: true,
            image: true,
            color: true,
            size: true,
          },
          orderBy: { price: "asc" },
          take: 1,
        },
      },
      take: 4,
    }),
    prisma.review.findMany({
      where: { productId: product.id, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userId: true,
        userName: true,
        rating: true,
        title: true,
        comment: true,
        createdAt: true,
      },
    }),
  ]);

  const reviewerIds = Array.from(new Set(reviews.map((r) => r.userId)));
  const verifiedOrderItems =
    reviewerIds.length > 0
      ? await prisma.orderItem.findMany({
          where: {
            variant: { productId: product.id },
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
      .filter((uid): uid is string => Boolean(uid))
  );

  const initialReviews = reviews.map((r) => ({
    id: r.id,
    userName: r.userName,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    verifiedPurchase: verifiedUserIds.has(r.userId),
  }));

  const initialReviewCount = initialReviews.length;
  const initialAvgRating =
    initialReviewCount > 0
      ? Number(
          (
            initialReviews.reduce((sum, r) => sum + r.rating, 0) /
            initialReviewCount
          ).toFixed(1)
        )
      : 4.5;

  return (
    <ProductClient
      product={product}
      relatedProducts={relatedProducts}
      initialReviews={initialReviews}
      initialAvgRating={initialAvgRating}
      initialReviewCount={initialReviewCount}
    />
  );
}
