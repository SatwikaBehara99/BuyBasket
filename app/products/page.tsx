import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import ProductsHero from "@/components/Product/components/ProductsHero";
import ProductsList from "@/components/Product/components/ProductsSection";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

type SearchParams = {
  search?: string;
  category?: string;
  subcategory?: string;
  childCategory?: string;
  sort?: string;
  page?: string;
};

interface Props {
  searchParams: Promise<SearchParams>;
}

const productSelect = {
  id: true,
  name: true,
  category: true,
  subcategory: true,
  subSubcategory: true,
  brand: true,
  variants: {
    select: {
      id: true,
      name: true,
      price: true,
      stock: true,
      image: true,
    },
    orderBy: { price: "asc" as const },
  },
};

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const search = (params.search || "").trim();
  const category = (params.category || "").trim();
  const subcategory = (params.subcategory || "").trim();
  const childCategory = (params.childCategory || "").trim();
  const rawSort = (params.sort || "newest").trim();
  const sort =
    rawSort === "price-asc"
      ? "priceLow"
      : rawSort === "price-desc"
        ? "priceHigh"
        : rawSort;

  const requestedPage = Number.parseInt(params.page || "1", 10);
  const safePage = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
    variants: { some: {} },
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { brand: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  if (category) where.category = category;
  if (subcategory) where.subcategory = subcategory;
  if (childCategory) where.subSubcategory = childCategory;

  let pageProducts: Awaited<ReturnType<typeof prisma.product.findMany<{ select: typeof productSelect }>>> = [];
  let totalCount = 0;

  if (sort === "priceLow" || sort === "priceHigh") {
    const allForSort = await prisma.product.findMany({
      where,
      select: {
        id: true,
        variants: {
          select: { price: true },
          orderBy: { price: "asc" },
          take: 1,
        },
      },
    });

    totalCount = allForSort.length;
    allForSort.sort((a, b) => {
      const aPrice = a.variants[0]?.price ?? 0;
      const bPrice = b.variants[0]?.price ?? 0;
      return sort === "priceLow" ? aPrice - bPrice : bPrice - aPrice;
    });

    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const clampedPage = Math.min(safePage, totalPages);
    const sliceIds = allForSort
      .slice((clampedPage - 1) * PAGE_SIZE, clampedPage * PAGE_SIZE)
      .map((item) => item.id);

    if (sliceIds.length > 0) {
      const unordered = await prisma.product.findMany({
        where: { id: { in: sliceIds } },
        select: productSelect,
      });
      const byId = new Map(unordered.map((p) => [p.id, p]));
      pageProducts = sliceIds
        .map((id) => byId.get(id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));
    }
  } else {
    const orderBy: Prisma.ProductOrderByWithRelationInput =
      sort === "name" ? { name: "asc" } : { createdAt: "desc" };

    const [counted, initialProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        select: productSelect,
        orderBy,
        skip: (safePage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
    ]);

    totalCount = counted;
    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const clampedPage = Math.min(safePage, totalPages);

    pageProducts =
      safePage !== clampedPage && totalCount > 0
        ? await prisma.product.findMany({
            where,
            select: productSelect,
            orderBy,
            skip: (clampedPage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
          })
        : initialProducts;
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const currentPage = Math.min(safePage, totalPages);
  const pageIds = pageProducts.map((p) => p.id);

  const reviewStats =
    pageIds.length > 0
      ? await prisma.review.groupBy({
          by: ["productId"],
          where: {
            productId: { in: pageIds },
            status: "APPROVED",
          },
          _avg: { rating: true },
          _count: { rating: true },
        })
      : [];

  const statsMap = new Map(
    reviewStats.map((r) => [
      r.productId,
      {
        avgRating: r._avg.rating ? Number(r._avg.rating.toFixed(1)) : 4.5,
        reviewCount: r._count.rating,
      },
    ])
  );

  const formatted = pageProducts.map((p) => {
    const stats = statsMap.get(p.id);
    return {
      id: p.id,
      name: p.name,
      category: p.category,
      subcategory: p.subcategory,
      subSubcategory: p.subSubcategory,
      brand: p.brand,
      variants: p.variants,
      avgRating: stats?.avgRating ?? 4.5,
      reviewCount: stats?.reviewCount ?? 0,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <ProductsHero totalCount={totalCount} activeCategory={category} />
      <ProductsList
        products={formatted}
        totalCount={totalCount}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        initialFilters={{
          search,
          category,
          subcategory,
          childCategory,
          sort,
        }}
      />
    </div>
  );
}
