import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminAnalytics,
  normalizeAnalyticsGranularity,
  normalizeAnalyticsRange,
} from "@/lib/admin-analytics";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const range = normalizeAnalyticsRange(searchParams.get("range"));
    const granularity = normalizeAnalyticsGranularity(
      searchParams.get("granularity")
    );

    const data = await getAdminAnalytics(range, granularity);
    return NextResponse.json(data);
  } catch (error) {
    console.error("ADMIN ANALYTICS ERROR:", error);
    return NextResponse.json(
      { error: "Failed to load analytics data" },
      { status: 500 }
    );
  }
}
