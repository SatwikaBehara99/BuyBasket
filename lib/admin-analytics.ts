import { prisma } from "@/lib/prisma";

export type AnalyticsRange = "7d" | "30d" | "90d" | "all";
export type AnalyticsGranularity = "daily" | "weekly" | "monthly";

export interface RevenuePoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
  completed: number;
}

export interface StatusMetric {
  status: string;
  count: number;
  revenue: number;
}

export interface TopProductMetric {
  productId: string;
  name: string;
  unitsSold: number;
  revenue: number;
}

export interface CategorySalesMetric {
  category: string;
  revenue: number;
  unitsSold: number;
  sharePct: number;
}

export interface AdminAnalyticsPayload {
  range: AnalyticsRange;
  granularity: AnalyticsGranularity;
  summary: {
    revenue: number;
    orders: number;
    avgOrderValue: number;
    completedOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    returnedOrders: number;
    returnRequestedOrders: number;
  };
  revenueSeries: RevenuePoint[];
  orderStatusDistribution: StatusMetric[];
  customerAnalytics: {
    newOrderingCustomers: number;
    returningCustomers: number;
    newSignups: number;
    repeatRatePct: number;
  };
  topProducts: TopProductMetric[];
  categorySales: CategorySalesMetric[];
  inventoryInsights: {
    totalVariants: number;
    healthyVariants: number;
    lowStockVariants: number;
    outOfStockVariants: number;
    totalUnitsInStock: number;
  };
}

export function normalizeAnalyticsRange(raw?: string | null): AnalyticsRange {
  if (raw === "7d" || raw === "30d" || raw === "90d" || raw === "all") {
    return raw;
  }
  return "30d";
}

export function normalizeAnalyticsGranularity(
  raw?: string | null
): AnalyticsGranularity {
  if (raw === "daily" || raw === "weekly" || raw === "monthly") {
    return raw;
  }
  return "daily";
}

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function getBucketKeyAndLabel(
  date: Date,
  granularity: AnalyticsGranularity
): { key: string; label: string } {
  const d = startOfUtcDay(date);

  if (granularity === "monthly") {
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth();
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
    return { key, label };
  }

  if (granularity === "weekly") {
    const dayOfWeek = d.getUTCDay(); // 0 = Sun
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(d);
    weekStart.setUTCDate(d.getUTCDate() + diffToMonday);
    const key = weekStart.toISOString().slice(0, 10);
    const label = `Wk ${weekStart.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })}`;
    return { key, label };
  }

  const key = d.toISOString().slice(0, 10);
  const label = d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return { key, label };
}

function buildTimeBuckets(
  startDate: Date,
  endDate: Date,
  granularity: AnalyticsGranularity
): Map<string, RevenuePoint> {
  const buckets = new Map<string, RevenuePoint>();
  const cursor = startOfUtcDay(startDate);
  const limit = startOfUtcDay(endDate);

  // Guard maximum buckets for extremely old test rows
  let steps = 0;
  while (cursor <= limit && steps < 400) {
    steps += 1;
    const { key, label } = getBucketKeyAndLabel(cursor, granularity);
    if (!buckets.has(key)) {
      buckets.set(key, { key, label, revenue: 0, orders: 0, completed: 0 });
    }

    if (granularity === "monthly") {
      cursor.setUTCMonth(cursor.getUTCMonth() + 1, 1);
    } else if (granularity === "weekly") {
      cursor.setUTCDate(cursor.getUTCDate() + 7);
    } else {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  const endBucket = getBucketKeyAndLabel(limit, granularity);
  if (!buckets.has(endBucket.key)) {
    buckets.set(endBucket.key, {
      key: endBucket.key,
      label: endBucket.label,
      revenue: 0,
      orders: 0,
      completed: 0,
    });
  }

  return buckets;
}

const EXCLUDED_REVENUE_STATUSES = new Set(["CANCELLED", "FAILED", "RETURNED"]);

export async function getAdminAnalytics(
  rawRange?: string | null,
  rawGranularity?: string | null
): Promise<AdminAnalyticsPayload> {
  const range = normalizeAnalyticsRange(rawRange);
  const granularity = normalizeAnalyticsGranularity(rawGranularity);

  const now = new Date();
  let since: Date | undefined;
  if (range === "7d") {
    since = startOfUtcDay(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));
  } else if (range === "30d") {
    since = startOfUtcDay(new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000));
  } else if (range === "90d") {
    since = startOfUtcDay(new Date(now.getTime() - 89 * 24 * 60 * 60 * 1000));
  }

  const orderWhere = since ? { createdAt: { gte: since } } : undefined;

  const [ordersInRange, orderItemsInRange, activeVariants, newSignups] =
    await Promise.all([
      prisma.order.findMany({
        where: orderWhere,
        select: {
          id: true,
          amount: true,
          status: true,
          requestType: true,
          userId: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.orderItem.findMany({
        where: {
          order: {
            ...(since ? { createdAt: { gte: since } } : {}),
            status: { notIn: ["CANCELLED", "FAILED", "RETURNED"] },
          },
        },
        select: {
          name: true,
          quantity: true,
          priceAtPurchase: true,
          variant: {
            select: {
              product: {
                select: {
                  id: true,
                  name: true,
                  category: true,
                },
              },
            },
          },
        },
      }),
      prisma.productVariant.findMany({
        where: { product: { status: "ACTIVE" } },
        select: { stock: true },
      }),
      prisma.user.count({
        where: since ? { createdAt: { gte: since } } : undefined,
      }),
    ]);

  // Customer analytics: determine new vs returning buyers accurately
  const validRangeOrders = ordersInRange.filter(
    (o) => !EXCLUDED_REVENUE_STATUSES.has(o.status) && Boolean(o.userId)
  );

  const rangeCountByUser = new Map<string, number>();
  for (const order of validRangeOrders) {
    if (!order.userId) continue;
    rangeCountByUser.set(
      order.userId,
      (rangeCountByUser.get(order.userId) ?? 0) + 1
    );
  }

  const activeBuyerIds = Array.from(rangeCountByUser.keys());
  const priorBuyerIds = new Set<string>();

  if (since && activeBuyerIds.length > 0) {
    const priorGroups = await prisma.order.groupBy({
      by: ["userId"],
      where: {
        userId: { in: activeBuyerIds },
        createdAt: { lt: since },
        status: { notIn: ["CANCELLED", "FAILED", "RETURNED"] },
      },
      _count: { id: true },
    });
    for (const g of priorGroups) {
      if (g.userId) priorBuyerIds.add(g.userId);
    }
  }

  let newOrderingCustomers = 0;
  let returningCustomers = 0;
  for (const userId of activeBuyerIds) {
    const countInRange = rangeCountByUser.get(userId) ?? 0;
    const hasPriorOrder = priorBuyerIds.has(userId);
    if (hasPriorOrder || (!since && countInRange > 1) || countInRange > 1) {
      returningCustomers += 1;
    } else {
      newOrderingCustomers += 1;
    }
  }

  const totalBuyers = newOrderingCustomers + returningCustomers;
  const repeatRatePct =
    totalBuyers > 0 ? Math.round((returningCustomers / totalBuyers) * 100) : 0;

  // Build time-series buckets
  const seriesStart =
    since ??
    (ordersInRange.length > 0 ? ordersInRange[0].createdAt : startOfUtcDay(now));
  const buckets = buildTimeBuckets(seriesStart, now, granularity);

  // Aggregate summary & status distribution
  let netRevenue = 0;
  let completedOrders = 0;
  let pendingOrders = 0;
  let cancelledOrders = 0;
  let returnedOrders = 0;
  let returnRequestedOrders = 0;

  const statusMap = new Map<string, { count: number; revenue: number }>();

  for (const order of ordersInRange) {
    const isRevenueEligible = !EXCLUDED_REVENUE_STATUSES.has(order.status);
    if (isRevenueEligible) {
      netRevenue += order.amount;
    }

    if (order.status === "DELIVERED") {
      completedOrders += 1;
    } else if (
      order.status === "PENDING" ||
      order.status === "PROCESSING" ||
      order.status === "SHIPPED"
    ) {
      pendingOrders += 1;
    } else if (order.status === "CANCELLED" || order.status === "FAILED") {
      cancelledOrders += 1;
    } else if (order.status === "RETURNED") {
      returnedOrders += 1;
    }

    if (
      order.requestType === "RETURN_REQUESTED" &&
      order.status !== "RETURNED"
    ) {
      returnRequestedOrders += 1;
    }

    const existingStatus = statusMap.get(order.status) ?? {
      count: 0,
      revenue: 0,
    };
    existingStatus.count += 1;
    existingStatus.revenue += order.amount;
    statusMap.set(order.status, existingStatus);

    const { key, label } = getBucketKeyAndLabel(order.createdAt, granularity);
    const point = buckets.get(key) ?? {
      key,
      label,
      revenue: 0,
      orders: 0,
      completed: 0,
    };
    point.orders += 1;
    if (isRevenueEligible) point.revenue += order.amount;
    if (order.status === "DELIVERED") point.completed += 1;
    buckets.set(key, point);
  }

  const revenueOrderCount = ordersInRange.filter(
    (o) => !EXCLUDED_REVENUE_STATUSES.has(o.status)
  ).length;
  const avgOrderValue =
    revenueOrderCount > 0 ? Math.round(netRevenue / revenueOrderCount) : 0;

  // Top-selling products & category sales
  const productAgg = new Map<string, TopProductMetric>();
  const categoryAgg = new Map<string, { revenue: number; unitsSold: number }>();

  for (const item of orderItemsInRange) {
    const product = item.variant.product;
    const productId = product.id;
    const productName = product.name || item.name;
    const itemRevenue = item.priceAtPurchase * item.quantity;

    const pEntry = productAgg.get(productId) ?? {
      productId,
      name: productName,
      unitsSold: 0,
      revenue: 0,
    };
    pEntry.unitsSold += item.quantity;
    pEntry.revenue += itemRevenue;
    productAgg.set(productId, pEntry);

    const categoryName = product.category?.trim() || "Uncategorized";
    const cEntry = categoryAgg.get(categoryName) ?? {
      revenue: 0,
      unitsSold: 0,
    };
    cEntry.revenue += itemRevenue;
    cEntry.unitsSold += item.quantity;
    categoryAgg.set(categoryName, cEntry);
  }

  const topProducts = Array.from(productAgg.values())
    .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
    .slice(0, 6);

  const totalCategoryRevenue = Array.from(categoryAgg.values()).reduce(
    (sum, item) => sum + item.revenue,
    0
  );

  const categorySales: CategorySalesMetric[] = Array.from(categoryAgg.entries())
    .map(([category, stats]) => ({
      category,
      revenue: stats.revenue,
      unitsSold: stats.unitsSold,
      sharePct:
        totalCategoryRevenue > 0
          ? Math.round((stats.revenue / totalCategoryRevenue) * 100)
          : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // Inventory health across active product variants
  let healthyVariants = 0;
  let lowStockVariants = 0;
  let outOfStockVariants = 0;
  let totalUnitsInStock = 0;

  for (const v of activeVariants) {
    totalUnitsInStock += v.stock;
    if (v.stock === 0) {
      outOfStockVariants += 1;
    } else if (v.stock <= 5) {
      lowStockVariants += 1;
    } else {
      healthyVariants += 1;
    }
  }

  const orderStatusDistribution: StatusMetric[] = Array.from(statusMap.entries())
    .map(([status, stats]) => ({
      status,
      count: stats.count,
      revenue: stats.revenue,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    range,
    granularity,
    summary: {
      revenue: netRevenue,
      orders: ordersInRange.length,
      avgOrderValue,
      completedOrders,
      pendingOrders,
      cancelledOrders,
      returnedOrders,
      returnRequestedOrders,
    },
    revenueSeries: Array.from(buckets.values()),
    orderStatusDistribution,
    customerAnalytics: {
      newOrderingCustomers,
      returningCustomers,
      newSignups,
      repeatRatePct,
    },
    topProducts,
    categorySales,
    inventoryInsights: {
      totalVariants: activeVariants.length,
      healthyVariants,
      lowStockVariants,
      outOfStockVariants,
      totalUnitsInStock,
    },
  };
}
