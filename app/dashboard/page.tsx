"use client";

import { useCallback, useEffect, useState } from "react";
import VelocityTrendChart, {
  type VelocityTrendPoint,
} from "@/components/VelocityTrendChart";

/** Number of days in the fixed lookback window (last 4 weeks). */
const LOOKBACK_DAYS = 28;

interface VelocityApiResponse {
  buckets?: Array<{ date: string; commits: number }>;
  points?: Array<{ date: string; commits: number }>;
  report?: {
    buckets?: Array<{ date: string; commits: number }>;
  };
}

/**
 * Defensively normalizes the /api/velocity response into the shape
 * expected by VelocityTrendChart, tolerating a few common payload shapes.
 */
function toTrendPoints(data: unknown): VelocityTrendPoint[] {
  if (!data || typeof data !== "object") {
    return [];
  }

  const body = data as VelocityApiResponse;
  const raw =
    body.points ?? body.buckets ?? body.report?.buckets ?? [];

  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(
      (point): point is { date: string; commits: number } =>
        !!point &&
        typeof point.date === "string" &&
        typeof point.commits === "number"
    )
    .map((point) => ({
      date: point.date,
      commits: point.commits,
    }));
}

export default function DashboardPage() {
  const [points, setPoints] = useState<VelocityTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVelocity = useCallback(async () => {
    setLoading(true);
    setError(null);

    const until = new Date();
    const since = new Date(until);
    since.setDate(since.getDate() - LOOKBACK_DAYS);

    const params = new URLSearchParams({
      since: since.toISOString(),
      until: until.toISOString(),
    });

    try {
      const res = await fetch(`/api/velocity?${params.toString()}`, {
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        throw new Error(`Failed to load velocity data (${res.status})`);
      }

      const data: unknown = await res.json();
      setPoints(toTrendPoints(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load velocity data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVelocity();
  }, [loadVelocity]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Team velocity over the last 4 sprints (weeks).
        </p>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">
          Velocity Trend
        </h2>

        {loading && (
          <div className="flex h-72 items-center justify-center text-sm text-gray-500">
            Loading velocity data…
          </div>
        )}

        {!loading && error && (
          <div className="flex h-72 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadVelocity()}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && points.length === 0 && (
          <div className="flex h-72 items-center justify-center text-sm text-gray-500">
            No velocity data available for the last 4 weeks.
          </div>
        )}

        {!loading && !error && points.length > 0 && (
          <VelocityTrendChart data={points} />
        )}
      </section>
    </main>
  );
}
