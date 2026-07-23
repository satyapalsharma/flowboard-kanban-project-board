"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActivityEvent } from "@/app/api/activity/route";

interface ActivityApiResponse {
  events: ActivityEvent[];
}

interface ActivityFeedProps {
  teamId: string;
}

function formatRelative(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default function ActivityFeed({ teamId }: ActivityFeedProps) {
  const [events, setEvents] = useState<ActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!teamId) {
      setEvents([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`/api/activity?teamId=${encodeURIComponent(teamId)}`);
      if (!res.ok) {
        throw new Error("Failed to load activity");
      }
      const data = (await res.json()) as ActivityApiResponse;
      setEvents(data.events ?? []);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load activity");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="activity-feed">
      <h2>Recent Activity</h2>
      {loading && <p className="muted">Loading activity…</p>}
      {!loading && error && <p className="error">{error}</p>}
      {!loading && !error && events.length === 0 && (
        <p className="muted">No recent activity yet.</p>
      )}
      <ul className="activity-list">
        {events.map((event, index) => (
          <li key={`${event.repo}-${event.date}-${index}`} className="activity-item">
            <CommitIcon />
            <div className="activity-content">
              <div className="activity-message">{event.message}</div>
              <div className="activity-meta">
                <span className="activity-author">{event.author}</span>
                <span className="activity-repo">{event.repo}</span>
                <time dateTime={event.date}>{formatRelative(event.date)}</time>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CommitIcon() {
  return (
    <svg
      className="activity-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 1a2 2 0 0 0-1.75 1.03H.75a.75.75 0 0 0 0 1.5h5.5A2 2 0 1 0 8 1Zm0 3a1 1 0 1 1 0-2 1 1 0 0 1 0 2ZM8 6.25c.848 0 1.61.32 2.2.84l3.9-3.9a.75.75 0 1 1 1.06 1.06l-3.9 3.9A3.25 3.25 0 0 1 10 12.53v2.72a.75.75 0 0 1-1.5 0v-2.72A3.25 3.25 0 0 1 6.5 9.3V6.5a.75.75 0 0 1 1.5 0v2.8a3.25 3.25 0 0 1 1.5-1.47V9.5A2.75 2.75 0 0 0 8 7.75Zm0 1.5A1.75 1.75 0 0 1 9.75 11a1.75 1.75 0 1 1-3.5 0A1.75 1.75 0 0 1 8 8.25Z"
        fill="currentColor"
      />
    </svg>
  );
}
