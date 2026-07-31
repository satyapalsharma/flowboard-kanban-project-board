"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export interface Team {
  id: string;
  name: string;
  createdAt: string;
}

export interface TeamComparisonMetric {
  teamId: string;
  teamName: string;
  averageVelocity: number;
  throughput: number;
}

interface ListTeamsResponse {
  teams: Team[];
}

interface ComparisonResponse {
  teams: TeamComparisonMetric[];
}

interface ApiError {
  error?: string;
}

const PALETTE = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

async function request<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as ApiError).error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

/**
 * TeamComparison: lets a user pick multiple teams and view their velocity
 * metrics (average velocity and throughput) side-by-side in a table and a
 * grouped bar chart.
 */
export default function TeamComparison() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<TeamComparisonMetric[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the list of teams the user belongs to.
  useEffect(() => {
    let cancelled = false;
    request<ListTeamsResponse>("/api/teams")
      .then((data) => {
        if (cancelled) return;
        setTeams(data.teams);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : String(e));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTeams(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch comparison metrics whenever the selection changes.
  const loadComparison = useCallback(async (ids: string[]) => {
    if (ids.length === 0) {
      setMetrics([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await request<ComparisonResponse>(
        `/api/teams/comparison?teamIds=${ids.map(encodeURIComponent).join(",")}`
      );
      setMetrics(Array.isArray(data.teams) ? data.teams : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setMetrics([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadComparison(selectedIds);
  }, [selectedIds, loadComparison]);

  const toggleTeam = (id: string) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((t) => t !== id)
        : [...current, id],
    );
  };

  const colorFor = (index: number) => PALETTE[index % PALETTE.length];

  const chartData = useMemo(() => {
    const labels = metrics.map((m) => m.teamName);
    return {
      labels,
      datasets: [
        {
          label: "Average Velocity",
          data: metrics.map((m) => m.averageVelocity),
          backgroundColor: metrics.map((_, i) => colorFor(i)),
          borderRadius: 4,
        },
        {
          label: "Throughput",
          data: metrics.map((m) => m.throughput),
          backgroundColor: metrics.map((_, i) => colorFor(i)),
          borderRadius: 4,
        },
      ],
    };
  }, [metrics]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: "top" as const },
      tooltip: {
        callbacks: {
          label: (ctx: { dataset: { label?: string }; parsed: { y: number } }) =>
            `${ctx.dataset.label ?? ""}: ${ctx.parsed.y}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { maxRotation: 45, font: { size: 11 } },
      },
      y: {
        beginAtZero: true,
        grid: { color: "rgba(0,0,0,0.06)" },
      },
    },
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <h1 className="text-2xl font-bold">Team Comparison</h1>
      <p className="text-sm text-slate-500">
        Select multiple teams to compare their velocity metrics side-by-side.
      </p>

      {error && (
        <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Multi-select team picker */}
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">Select Teams</h2>
        {loadingTeams ? (
          <p className="text-sm text-slate-500">Loading teams...</p>
        ) : teams.length === 0 ? (
          <p className="text-sm text-slate-500">
            No teams available. Create a team first.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {teams.map((team) => {
                const selected = selectedIds.includes(team.id);
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => toggleTeam(team.id)}
                    aria-pressed={selected}
                    className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {team.name}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-slate-500">
                {selectedIds.length} selected
              </p>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-medium text-blue-600 hover:underline"
                >
                  Clear selection
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Comparison results */}
      {loading && <p className="text-sm text-slate-500">Loading comparison...</p>}

      {!loading && metrics.length > 0 && (
        <>
          {/* Bar chart */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <header className="mb-4">
              <h2 className="text-lg font-semibold">Velocity Overview</h2>
            </header>
            <div className="relative h-80 w-full">
              <Bar data={chartData} options={chartOptions} />
            </div>
          </section>

          {/* Table */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <header className="mb-4">
              <h2 className="text-lg font-semibold">Metrics</h2>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-2 font-medium">Team</th>
                    <th className="px-4 py-2 font-medium">Average Velocity</th>
                    <th className="px-4 py-2 font-medium">Throughput</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.map((m, i) => (
                    <tr key={m.teamId}>
                      <td className="px-4 py-3">
                        <span className="flex items-center gap-2 font-medium">
                          <span
                            className="inline-block h-3 w-3 rounded-full"
                            style={{ backgroundColor: colorFor(i) }}
                          />
                          {m.teamName}
                        </span>
                      </td>
                      <td className="px-4 py-3">{m.averageVelocity}</td>
                      <td className="px-4 py-3">{m.throughput}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {!loading && selectedIds.length > 0 && metrics.length === 0 && (
        <p className="text-sm text-slate-500">
          No comparison data available for the selected teams.
        </p>
      )}
    </div>
  );
}
