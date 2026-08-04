import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import CommitChart from "@/components/team/CommitChart";
import ActivityFeed from "@/components/ActivityFeed";
import SprintOverview from "@/components/SprintOverview";

interface VelocityTrendPoint {
  week: string;
  count: number;
}

interface VelocityApiResponse {
  points: VelocityTrendPoint[];
}

const LOOKBACK_DAYS = 28;

export default function DashboardPage() {
  const searchParams = useSearchParams();
  const teamId = searchParams.get("teamId") ?? "";

  const [velocityData, setVelocityData] = useState<VelocityTrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVelocity = useCallback(async () => {
    if (!teamId) {
      setVelocityData([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const until = new Date();
      const since = new Date(until);
      since.setDate(until.getDate() - LOOKBACK_DAYS);

      const res = await fetch(
        `/api/velocity?teamId=${encodeURIComponent(teamId)}&since=${since.toISOString()}&until=${until.toISOString()}`
      );
      if (!res.ok) {
        throw new Error("Failed to load velocity");
      }
      const data: VelocityApiResponse = await res.json();
      setVelocityData(Array.isArray(data?.points) ? data.points : []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load velocity");
      setVelocityData([]);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    void loadVelocity();
  }, [loadVelocity]);

  return (
    <main className="dashboard">
      <h1>Dashboard</h1>

      {error && <p className="error">{error}</p>}

      {/* Sprint overview */}
      <SprintOverview />

      {/* Velocity chart */}
      <section className="card">
        <header className="card-header">
          <h2>Velocity</h2>
        </header>
        {loading ? (
          <p className="muted">Loading velocity…</p>
        ) : (
          <CommitChart data={velocityData} />
        )}
      </section>

      {/* Recent activity feed */}
      <ActivityFeed teamId={teamId} />
    </main>
  );
}