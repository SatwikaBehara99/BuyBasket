"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock3,
  Layers,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  UserCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import type {
  AdminAnalyticsPayload,
  AnalyticsGranularity,
  AnalyticsRange,
} from "@/lib/admin-analytics";

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All Time" },
];

const GRANULARITY_OPTIONS: { value: AnalyticsGranularity; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const STATUS_COLORS: Record<string, { stroke: string; badge: string; label: string }> = {
  DELIVERED: {
    stroke: "#10b981",
    badge: "bg-emerald-500",
    label: "Delivered",
  },
  SHIPPED: {
    stroke: "#3b82f6",
    badge: "bg-blue-500",
    label: "Shipped",
  },
  PROCESSING: {
    stroke: "#f59e0b",
    badge: "bg-amber-500",
    label: "Processing",
  },
  PENDING: {
    stroke: "#6366f1",
    badge: "bg-indigo-500",
    label: "Pending",
  },
  RETURNED: {
    stroke: "#a855f7",
    badge: "bg-purple-500",
    label: "Returned",
  },
  CANCELLED: {
    stroke: "#ef4444",
    badge: "bg-red-500",
    label: "Cancelled",
  },
  FAILED: {
    stroke: "#64748b",
    badge: "bg-slate-500",
    label: "Failed",
  },
};

const CATEGORY_PALETTE = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
  "#64748b",
];

function formatCurrency(value: number): string {
  return `₹${value.toLocaleString("en-IN")}`;
}

export default function AdminAnalyticsSection({
  initialData,
}: {
  initialData: AdminAnalyticsPayload;
}) {
  const [data, setData] = useState<AdminAnalyticsPayload>(initialData);
  const [range, setRange] = useState<AnalyticsRange>(initialData.range);
  const [granularity, setGranularity] = useState<AnalyticsGranularity>(
    initialData.granularity
  );
  const [metricMode, setMetricMode] = useState<"revenue" | "orders">("revenue");
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async (
    nextRange: AnalyticsRange,
    nextGranularity: AnalyticsGranularity
  ) => {
    setRange(nextRange);
    setGranularity(nextGranularity);
    setLoading(true);
    setError(null);
    setHoveredPointIdx(null);

    try {
      const res = await fetch(
        `/api/admin/analytics?range=${nextRange}&granularity=${nextGranularity}`
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || "Failed to load analytics");
      }
      const nextData: AdminAnalyticsPayload = await res.json();
      setData(nextData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not refresh analytics"
      );
    } finally {
      setLoading(false);
    }
  };

  // Line/Area SVG geometry
  const chartW = 720;
  const chartH = 240;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const series = data.revenueSeries;
  const maxVal = Math.max(
    1,
    ...series.map((p) => (metricMode === "revenue" ? p.revenue : p.orders))
  );

  const coords = series.map((point, idx) => {
    const val = metricMode === "revenue" ? point.revenue : point.orders;
    const x =
      series.length <= 1
        ? padL + innerW / 2
        : padL + (idx / (series.length - 1)) * innerW;
    const y = padT + innerH - (val / maxVal) * innerH;
    return { x, y, point, val };
  });

  const linePath =
    coords.length > 0
      ? coords
          .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(" ")
      : "";

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : "";

  const activePoint =
    hoveredPointIdx !== null && coords[hoveredPointIdx]
      ? coords[hoveredPointIdx]
      : null;

  // Status donut calculations
  const totalStatusCount = data.orderStatusDistribution.reduce(
    (s, item) => s + item.count,
    0
  );
  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const statusSlices = data.orderStatusDistribution.reduce<
    {
      status: string;
      count: number;
      revenue: number;
      pct: number;
      dashLength: number;
      offset: number;
      color: string;
      label: string;
    }[]
  >((acc, item) => {
    const priorLength = acc.reduce((sum, s) => sum + s.dashLength, 0);
    const pct = totalStatusCount > 0 ? item.count / totalStatusCount : 0;
    const dashLength = pct * donutCircumference;
    const meta = STATUS_COLORS[item.status] ?? {
      stroke: "#64748b",
      badge: "bg-slate-500",
      label: item.status,
    };
    acc.push({
      ...item,
      pct: Math.round(pct * 100),
      dashLength,
      offset: -priorLength,
      color: meta.stroke,
      label: meta.label,
    });
    return acc;
  }, []);

  const hoveredSlice =
    statusSlices.find((s) => s.status === hoveredStatus) ?? null;

  // Category donut calculations
  const catTotalRev = data.categorySales.reduce((s, c) => s + c.revenue, 0);
  const catSlices = data.categorySales.reduce<
    {
      category: string;
      revenue: number;
      unitsSold: number;
      sharePct: number;
      dashLength: number;
      offset: number;
      color: string;
    }[]
  >((acc, item, idx) => {
    const priorLength = acc.reduce((sum, s) => sum + s.dashLength, 0);
    const ratio = catTotalRev > 0 ? item.revenue / catTotalRev : 0;
    const dashLength = ratio * donutCircumference;
    acc.push({
      ...item,
      dashLength,
      offset: -priorLength,
      color: CATEGORY_PALETTE[idx % CATEGORY_PALETTE.length],
    });
    return acc;
  }, []);

  const totalBuyers =
    data.customerAnalytics.newOrderingCustomers +
    data.customerAnalytics.returningCustomers;
  const newBuyerPct =
    totalBuyers > 0
      ? Math.round(
          (data.customerAnalytics.newOrderingCustomers / totalBuyers) * 100
        )
      : 0;
  const returningBuyerPct = totalBuyers > 0 ? 100 - newBuyerPct : 0;

  const invTotal = data.inventoryInsights.totalVariants;
  const healthyPct =
    invTotal > 0
      ? Math.round((data.inventoryInsights.healthyVariants / invTotal) * 100)
      : 0;
  const lowPct =
    invTotal > 0
      ? Math.round((data.inventoryInsights.lowStockVariants / invTotal) * 100)
      : 0;
  const oosPct = invTotal > 0 ? Math.max(0, 100 - healthyPct - lowPct) : 0;

  const topProductMaxRev = Math.max(
    1,
    ...data.topProducts.map((p) => p.revenue)
  );

  const labelStep = Math.max(1, Math.ceil(series.length / 7));

  return (
    <section
      aria-label="Store Analytics Insights"
      className="space-y-6"
    >
      {/* Controls Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <Activity size={17} />
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Commerce Insights
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Live database metrics across revenue, order fulfillment, customer
            retention, and stock health
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Range Filter */}
          <div
            role="group"
            aria-label="Date range"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1"
          >
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={loading}
                onClick={() => fetchAnalytics(opt.value, granularity)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  range === opt.value
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Granularity Selector */}
          <div
            role="group"
            aria-label="Revenue trend granularity"
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1"
          >
            {GRANULARITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={loading}
                onClick={() => fetchAnalytics(range, opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  granularity === opt.value
                    ? "bg-slate-900 dark:bg-slate-700 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchAnalytics(range, granularity)}
            disabled={loading}
            aria-label="Refresh analytics"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 flex items-center justify-between gap-3 text-sm text-red-700 dark:text-red-300">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchAnalytics(range, granularity)}
            className="rounded-lg bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Insights Summary Strip */}
      <div
        className={`grid grid-cols-2 lg:grid-cols-4 gap-4 transition-opacity ${
          loading ? "opacity-60" : "opacity-100"
        }`}
      >
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Period Net Revenue
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.summary.revenue)}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
            Excludes cancelled, failed &amp; returned
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Orders in Period
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data.summary.orders}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data.summary.completedOrders} delivered
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Avg. Order Value
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(data.summary.avgOrderValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across active revenue orders
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Repeat Buyer Share
          </p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
            {data.customerAnalytics.repeatRatePct}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data.customerAnalytics.returningCustomers} returning /{" "}
            {data.customerAnalytics.newOrderingCustomers} new
          </p>
        </div>
      </div>

      {/* Main Row: Sales Performance Chart + Order Status Donut */}
      <div
        className={`grid lg:grid-cols-12 gap-6 transition-opacity ${
          loading ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* Revenue / Sales Trend Chart */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp size={18} className="text-blue-600 dark:text-blue-400" />
                Sales Performance Trend
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hover or tap points to inspect exact {granularity} values
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setMetricMode("revenue")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  metricMode === "revenue"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setMetricMode("orders")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  metricMode === "orders"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                Orders
              </button>
            </div>
          </div>

          {series.length === 0 ||
          series.every((p) => p.orders === 0 && p.revenue === 0) ? (
            <div className="h-60 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center px-4">
              <BarChart3 size={28} className="text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No sales activity in this period
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Switch to a wider range (90D or All Time) to view historical
                orders.
              </p>
            </div>
          ) : (
            <div className="relative">
              {/* Hover Tooltip */}
              {activePoint && (
                <div className="mb-3 inline-flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/90 dark:bg-blue-950/70 px-3.5 py-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activePoint.point.label}
                  </span>
                  <span className="font-semibold text-blue-700 dark:text-blue-300 tabular-nums">
                    Revenue: {formatCurrency(activePoint.point.revenue)}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 tabular-nums">
                    Orders: {activePoint.point.orders} ({activePoint.point.completed}{" "}
                    delivered)
                  </span>
                </div>
              )}

              <div className="w-full overflow-x-auto">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full min-w-[460px] h-60 select-none"
                  role="img"
                  aria-label="Revenue trend chart"
                >
                  <defs>
                    <linearGradient
                      id="buybasketRevGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#2563eb" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Y-axis Gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = padT + innerH - ratio * innerH;
                    const tickVal = Math.round(maxVal * ratio);
                    return (
                      <g key={ratio}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          stroke="currentColor"
                          className="text-slate-200 dark:text-slate-800"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px]"
                        >
                          {metricMode === "revenue"
                            ? `₹${tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : tickVal}`
                            : tickVal}
                        </text>
                      </g>
                    );
                  })}

                  {/* Area + Line */}
                  {areaPath && (
                    <path d={areaPath} fill="url(#buybasketRevGrad)" />
                  )}
                  {linePath && (
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Active Crosshair */}
                  {activePoint && (
                    <line
                      x1={activePoint.x}
                      x2={activePoint.x}
                      y1={padT}
                      y2={padT + innerH}
                      stroke="#3b82f6"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Interactive Points + X labels */}
                  {coords.map((c, idx) => {
                    const isHovered = hoveredPointIdx === idx;
                    const showLabel =
                      idx % labelStep === 0 || idx === coords.length - 1;
                    return (
                      <g
                        key={c.point.key}
                        onMouseEnter={() => setHoveredPointIdx(idx)}
                        onMouseLeave={() => setHoveredPointIdx(null)}
                        onFocus={() => setHoveredPointIdx(idx)}
                        tabIndex={0}
                        className="cursor-pointer outline-none"
                      >
                        {/* Invisible wide hit column */}
                        <rect
                          x={c.x - Math.max(8, innerW / Math.max(1, series.length * 2))}
                          y={padT}
                          width={Math.max(16, innerW / Math.max(1, series.length))}
                          height={innerH}
                          fill="transparent"
                        />
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={isHovered ? 5.5 : 3.2}
                          className={
                            isHovered
                              ? "fill-blue-600 stroke-white dark:stroke-slate-900"
                              : "fill-blue-500"
                          }
                          strokeWidth={isHovered ? 2 : 0}
                        />
                        {showLabel && (
                          <text
                            x={c.x}
                            y={chartH - 10}
                            textAnchor="middle"
                            className="fill-slate-400 text-[10px]"
                          >
                            {c.point.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}
        </div>

        {/* Orders Analytics + Status Donut */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShoppingBag size={18} className="text-indigo-600 dark:text-indigo-400" />
              Order Status Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Completed, pending, cancelled &amp; returned
            </p>
          </div>

          {totalStatusCount === 0 ? (
            <div className="my-8 py-8 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
              No orders in selected range
            </div>
          ) : (
            <div className="my-4 flex flex-col items-center">
              <div className="relative flex items-center justify-center">
                <svg width="148" height="148" viewBox="0 0 148 148">
                  <g transform="rotate(-90 74 74)">
                    {statusSlices.map((slice) => {
                      const active = hoveredStatus === slice.status;
                      return (
                        <circle
                          key={slice.status}
                          cx="74"
                          cy="74"
                          r={donutRadius}
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth={active ? 20 : 16}
                          strokeDasharray={`${slice.dashLength} ${donutCircumference}`}
                          strokeDashoffset={slice.offset}
                          onMouseEnter={() => setHoveredStatus(slice.status)}
                          onMouseLeave={() => setHoveredStatus(null)}
                          className="cursor-pointer transition-all duration-150"
                        />
                      );
                    })}
                  </g>
                </svg>
                <div className="absolute text-center pointer-events-none">
                  <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {hoveredSlice ? hoveredSlice.count : totalStatusCount}
                  </p>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {hoveredSlice ? hoveredSlice.label : "Orders"}
                  </p>
                </div>
              </div>

              {/* Legend */}
              <div className="w-full mt-3 space-y-1.5">
                {statusSlices.map((slice) => (
                  <div
                    key={slice.status}
                    onMouseEnter={() => setHoveredStatus(slice.status)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      hoveredStatus === slice.status
                        ? "bg-slate-100 dark:bg-slate-800"
                        : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-medium">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      {slice.label}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                      {slice.count} ({slice.pct}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4-status compact strip */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
            <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
              <CheckCircle2 size={14} />
              Completed: {data.summary.completedOrders}
            </div>
            <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
              <Clock3 size={14} />
              Pending: {data.summary.pendingOrders}
            </div>
            <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
              <XCircle size={14} />
              Cancelled: {data.summary.cancelledOrders}
            </div>
            <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-medium">
              <RotateCcw size={14} />
              Returned: {data.summary.returnedOrders}
              {data.summary.returnRequestedOrders > 0
                ? ` (+${data.summary.returnRequestedOrders} req)`
                : ""}
            </div>
          </div>
        </div>
      </div>

      {/* Second Row: Customer Analytics + Inventory Health */}
      <div
        className={`grid lg:grid-cols-2 gap-6 transition-opacity ${
          loading ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* Customer Analytics */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <UserCheck size={18} className="text-purple-600 dark:text-purple-400" />
                Customer Retention Insights
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                New vs returning buyers from completed/active orders
              </p>
            </div>
            <span className="rounded-full bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 px-3 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 tabular-nums">
              {data.customerAnalytics.newSignups} new signups
            </span>
          </div>

          {totalBuyers === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No active ordering customers in this date range.
            </p>
          ) : (
            <>
              <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
                <div
                  className="bg-blue-600 transition-all duration-300"
                  style={{ width: `${newBuyerPct}%` }}
                  title={`New Customers: ${newBuyerPct}%`}
                />
                <div
                  className="bg-purple-600 transition-all duration-300"
                  style={{ width: `${returningBuyerPct}%` }}
                  title={`Returning Customers: ${returningBuyerPct}%`}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                    <UserPlus size={15} />
                    New Buyers
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {data.customerAnalytics.newOrderingCustomers}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {newBuyerPct}% of active buyers
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-purple-600 dark:text-purple-400">
                    <UserCheck size={15} />
                    Returning Buyers
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {data.customerAnalytics.returningCustomers}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {returningBuyerPct}% repeat share
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Product Inventory & Low-Stock Insights */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <PackageCheck size={18} className="text-emerald-600 dark:text-emerald-400" />
                Inventory Health Snapshot
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live variant stock across active catalog ({invTotal} SKUs)
              </p>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Manage Stock →
            </Link>
          </div>

          <div className="h-3.5 w-full rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
            <div
              className="bg-emerald-500 transition-all duration-300"
              style={{ width: `${healthyPct}%` }}
              title={`Healthy (>5): ${healthyPct}%`}
            />
            <div
              className="bg-amber-500 transition-all duration-300"
              style={{ width: `${lowPct}%` }}
              title={`Low Stock (1-5): ${lowPct}%`}
            />
            <div
              className="bg-red-500 transition-all duration-300"
              style={{ width: `${oosPct}%` }}
              title={`Out of Stock (0): ${oosPct}%`}
            />
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 p-3">
              <p className="text-xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {data.inventoryInsights.healthyVariants}
              </p>
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mt-0.5">
                In Stock (&gt;5)
              </p>
            </div>

            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 p-3">
              <p className="text-xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                {data.inventoryInsights.lowStockVariants}
              </p>
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400 mt-0.5">
                Low Stock (1–5)
              </p>
            </div>

            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-3">
              <p className="text-xl font-bold text-red-700 dark:text-red-300 tabular-nums">
                {data.inventoryInsights.outOfStockVariants}
              </p>
              <p className="text-[11px] font-medium text-red-700 dark:text-red-400 mt-0.5">
                Out of Stock
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Total physical units available:{" "}
            <strong className="text-slate-900 dark:text-white">
              {data.inventoryInsights.totalUnitsInStock.toLocaleString("en-IN")}
            </strong>
          </p>
        </div>
      </div>

      {/* Third Row: Top-Selling Products + Category-Wise Sales */}
      <div
        className={`grid lg:grid-cols-12 gap-6 transition-opacity ${
          loading ? "opacity-60" : "opacity-100"
        }`}
      >
        {/* Top-Selling Products Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 size={18} className="text-blue-600 dark:text-blue-400" />
            Top-Selling Products
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-5">
            Ranked by net order revenue in the selected date range
          </p>

          {data.topProducts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No product sales recorded in this period.
            </p>
          ) : (
            <div className="space-y-4">
              {data.topProducts.map((product) => {
                const widthPct = Math.max(
                  6,
                  Math.round((product.revenue / topProductMaxRev) * 100)
                );
                return (
                  <Link
                    key={product.productId}
                    href={`/admin/products/${product.productId}`}
                    className="block group"
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5 gap-3">
                      <span className="font-semibold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                        {product.name}
                      </span>
                      <span className="shrink-0 text-slate-600 dark:text-slate-300 tabular-nums">
                        {product.unitsSold} sold •{" "}
                        <strong className="text-slate-900 dark:text-white">
                          {formatCurrency(product.revenue)}
                        </strong>
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-blue-600 group-hover:bg-blue-500 transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Category-Wise Sales Distribution */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers size={18} className="text-emerald-600 dark:text-emerald-400" />
            Category Sales Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
            Revenue split across store departments
          </p>

          {catSlices.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
              No category revenue in this period.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5">
              <div className="relative flex items-center justify-center shrink-0">
                <svg width="144" height="144" viewBox="0 0 148 148">
                  <g transform="rotate(-90 74 74)">
                    {catSlices.map((slice) => {
                      const active = hoveredCategory === slice.category;
                      return (
                        <circle
                          key={slice.category}
                          cx="74"
                          cy="74"
                          r={donutRadius}
                          fill="transparent"
                          stroke={slice.color}
                          strokeWidth={active ? 20 : 16}
                          strokeDasharray={`${slice.dashLength} ${donutCircumference}`}
                          strokeDashoffset={slice.offset}
                          onMouseEnter={() => setHoveredCategory(slice.category)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          className="cursor-pointer transition-all duration-150"
                        />
                      );
                    })}
                  </g>
                </svg>
                <div className="absolute text-center pointer-events-none px-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                    {hoveredCategory
                      ? formatCurrency(
                          catSlices.find((c) => c.category === hoveredCategory)
                            ?.revenue ?? 0
                        )
                      : formatCurrency(catTotalRev)}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[82px]">
                    {hoveredCategory || "Categories"}
                  </p>
                </div>
              </div>

              <div className="w-full space-y-2">
                {catSlices.map((cat) => (
                  <div
                    key={cat.category}
                    onMouseEnter={() => setHoveredCategory(cat.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    className={`flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                      hoveredCategory === cat.category
                        ? "bg-slate-100 dark:bg-slate-800"
                        : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200 truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.category}</span>
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                      {cat.sharePct}% • {formatCurrency(cat.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
