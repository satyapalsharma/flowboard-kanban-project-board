import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface VelocityTrendPoint {
  week: string;
  count: number;
}

interface VelocityApiResponse {
  points: VelocityTrendPoint[];
}

interface CommitChartProps {
  data: VelocityTrendPoint[];
}

function CommitChart({ data }: CommitChartProps) {
  if (!data.length) {
    return <p className="muted">No velocity data available.</p>;
  }

  const max = Math.max(...data.map((point) => point.count), 1);

  return (
    <div className="commit-chart" role="img" aria-label="Velocity trend chart">
      <div className="commit-chart-bars">
        {data.map((point) => (
          <div key={point.week} className="commit-chart-bar-wrap">
            <div
              className="commit-chart-bar"
              style={{ height: `${(point.count / max) * 100}%` }}
              title={`${point.week}: ${point.count} commits`}
            />
            <span className="commit-chart-label">{point.week}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ActivityFeedProps {
  teamId: string;
}

function ActivityFeed({ teamId }: ActivityFeedProps) {
  return (
    <section className="card">
      <header className="card-header">
        <h2>Recent Activity</h2>
      </header>
      {teamId ? (
        <p className="muted">Loading activity for team {teamId}…</p>
      ) : (
        <p className="muted">Select a team to see recent activity.</p>
      )}
    </section>
  );
}

function SprintOverview() {
  return (
    <section className="card">
      <header className="card-header">
        <h2>Sprint Overview</h2>
      </header>
      <p className="muted">No active sprint.</p>
    </section>
  );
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
