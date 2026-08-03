"use client";

import { useCallback, useEffect, useState } from "react";

interface SprintProgress {
  total: number;
  completed: number;
  remaining: number;
  percentComplete: number;
}

interface SprintApiResponse extends SprintProgress {
  error?: string;
}

const INITIAL_STATE: SprintProgress = {
  total: 0,
  completed: 0,
  remaining: 0,
  percentComplete: 0,
};

export default function SprintOverview() {
  const [progress, setProgress] = useState<SprintProgress>(INITIAL_STATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/sprint/progress");
      if (!res.ok) {
        throw new Error("Failed to load sprint progress");
      }
      const data = (await res.json()) as SprintApiResponse;
      if (data.error) {
        throw new Error(data.error);
      }
      setProgress({
        total: data.total ?? 0,
        completed: data.completed ?? 0,
        remaining: data.remaining ?? 0,
        percentComplete: data.percentComplete ?? 0,
      });
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sprint progress");
      setProgress(INITIAL_STATE);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="card sprint-overview">
      <header className="card-header">
        <h2>Sprint Overview</h2>
      </header>

      {loading && <p className="muted">Loading sprint progress…</p>}

      {!loading && error && <p className="error">{error}</p>}

      {!loading && !error && (
        <div className="sprint-progress">
          <div className="sprint-progress-bar">
            <div
              className="sprint-progress-fill"
              role="progressbar"
              aria-valuenow={progress.percentComplete}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ width: `${Math.min(100, Math.max(0, progress.percentComplete))}%` }}
            />
          </div>
          <p className="sprint-progress-percent">{progress.percentComplete}% complete</p>

          {progress.total === 0 ? (
            <p className="muted">No work items scheduled in the current sprint.</p>
          ) : (
            <ul className="sprint-stats">
              <li className="sprint-stat">
                <span className="sprint-stat-label">Total</span>
                <strong>{progress.total}</strong>
              </li>
              <li className="sprint-stat sprint-stat-completed">
                <span className="sprint-stat-label">Completed</span>
                <strong>{progress.completed}</strong>
              </li>
              <li className="sprint-stat sprint-stat-remaining">
                <span className="sprint-stat-label">Remaining</span>
                <strong>{progress.remaining}</strong>
              </li>
            </ul>
          )}
        </div>
      )}
    </section>
  );
}