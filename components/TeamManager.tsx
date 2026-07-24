"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  Team,
  TeamDetail,
  TeamMember,
  TeamRole,
} from "@/types/team-management";

interface ApiError {
  error?: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as ApiError).error ?? `Request failed (${res.status})`);
  }
  return data as T;
}

interface ListTeamsResponse {
  teams: Team[];
}
interface TeamResponse {
  team: TeamDetail;
}
interface CreateTeamResponse {
  team: Team;
}
interface InviteResponse {
  invite: { membershipId: string; status: "pending"; email: string; role: TeamRole };
}
interface MemberResponse {
  member: TeamMember;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** Case-insensitive substring match against a list of candidate strings. */
function matchesQuery(query: string, ...values: (string | null | undefined)[]): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return values.some((v) => (v ?? "").toLowerCase().includes(q));
}

/**
 * TeamManager: lists the current user's teams, allows creating a new team, and
 * shows selected team details with members and role assignment. A search bar at
 * the top filters the displayed teams and members by name (case-insensitive).
 */
export default function TeamManager() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TeamDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search state
  const [query, setQuery] = useState("");

  // Create form state
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  // Add member / invite form state
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<TeamRole>("MEMBER");
  const [memberAction, setMemberAction] = useState<"invite" | "add">("add");
  const [memberBusy, setMemberBusy] = useState(false);

  const refreshTeams = useCallback(async () => {
    const data = await request<ListTeamsResponse>("/api/teams");
    setTeams(data.teams);
    setSelectedId((current) => {
      if (current && data.teams.some((t) => t.id === current)) {
        return current;
      }
      return data.teams[0]?.id ?? null;
    });
  }, []);

  const loadDetail = useCallback(async (teamId: string) => {
    const data = await request<TeamResponse>(`/api/teams/${teamId}`);
    setDetail(data.team);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    refreshTeams()
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [refreshTeams]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setError(null);
    loadDetail(selectedId).catch((e) =>
      setError(e instanceof Error ? e.message : String(e)),
    );
  }, [selectedId, loadDetail]);

  // Client-side, case-insensitive filtering of teams by name.
  const filteredTeams = useMemo(
    () => teams.filter((team) => matchesQuery(query, team.name)),
    [teams, query],
  );

  // Client-side, case-insensitive filtering of the selected team's members by name/email.
  const filteredMembers = useMemo(() => {
    if (!detail) return [];
    return detail.members.filter((member) =>
      matchesQuery(query, member.user.name, member.user.email),
    );
  }, [detail, query]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    setError(null);
    try {
      await request<CreateTeamResponse>("/api/teams", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      setNewName("");
      await refreshTeams();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (name: string) => {
    if (!selectedId) return;
    setError(null);
    try {
      await request<{ team: Team }>(`/api/teams/${selectedId}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      await loadDetail(selectedId);
      await refreshTeams();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    if (!window.confirm("Delete this team? This cannot be undone.")) return;
    setError(null);
    try {
      await request<{ success: boolean }>(`/api/teams/${selectedId}`, {
        method: "DELETE",
      });
      setSelectedId(null);
      setDetail(null);
      await refreshTeams();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = memberEmail.trim();
    if (!selectedId || !email) return;
    setMemberBusy(true);
    setError(null);
    try {
      if (memberAction === "invite") {
        await request<InviteResponse>(`/api/teams/${selectedId}/invite`, {
          method: "POST",
          body: JSON.stringify({ email, role: memberRole }),
        });
      } else {
        await request<MemberResponse>(`/api/teams/${selectedId}/members`, {
          method: "POST",
          body: JSON.stringify({ email, role: memberRole }),
        });
      }
      setMemberEmail("");
      await loadDetail(selectedId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setMemberBusy(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: TeamRole) => {
    if (!detail) return;
    const member = detail.members.find((m) => m.id === memberId);
    if (!member || member.role === role) return;
    if (!window.confirm(`Set ${member.user.email} to ${capitalize(role)}?`)) return;
    setError(null);
    try {
      await request<MemberResponse>(`/api/teams/${detail.id}/members`, {
        method: "PATCH",
        body: JSON.stringify({ memberId, role }),
      });
      await loadDetail(detail.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6">
      <h1 className="text-2xl font-bold">Team Management</h1>

      {/* Search bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="team-search" className="mb-1 block text-sm font-medium text-slate-700">
          Search teams and members
        </label>
        <input
          id="team-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by team or member name..."
          aria-label="Search teams and members by name"
          autoComplete="off"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        <p className="mt-1 text-xs text-slate-400" aria-live="polite">
          {query.trim()
            ? `${filteredTeams.length} team${filteredTeams.length === 1 ? "" : "s"} and ${
                filteredMembers.length
              } member${filteredMembers.length === 1 ? "" : "s"} match`
            : "Showing all teams and members"}
        </p>
      </div>

      {/* Create team form */}
      <form
        onSubmit={handleCreate}
        className="flex gap-2 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
      >
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New team name"
          className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={creating || !newName.trim()}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {creating ? "Creating..." : "Create Team"}
        </button>
      </form>

      {error && (
        <div className="rounded-md bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading && <p className="text-sm text-slate-500">Loading teams...</p>}

      {/* Team list */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Your Teams</h2>
        {filteredTeams.length === 0 && !loading ? (
          <p className="text-sm text-slate-500">
            {query.trim()
              ? "No teams match your search."
              : "No teams yet. Create one above."}
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {filteredTeams.map((team) => (
              <li key={team.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(team.id)}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${
                    selectedId === team.id
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span className="font-medium">{team.name}</span>
                  <span className="text-xs text-slate-400">
                    {new Date(team.createdAt).toLocaleDateString()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Selected team details */}
      {detail && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{detail.name}</h2>
            <div className="flex items-center gap-2">
              <input
                type="text"
                defaultValue={detail.name}
                key={detail.name}
                onBlur={(e) => {
                  const val = e.target.value.trim();
                  if (val && val !== detail.name) handleRename(val);
                }}
                className="w-48 rounded-md border border-slate-300 px-2 py-1 text-sm"
              />
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>

          {/* Add member / invite form */}
          <div className="mt-5 rounded-lg bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-700">
              Invite or add a member
            </h3>
            <form onSubmit={handleMemberSubmit} className="flex flex-wrap items-end gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-500">Email</label>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  className="w-56 rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-500">Role</label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as TeamRole)}
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="MEMBER">Member</option>
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-500">Action</label>
                <select
                  value={memberAction}
                  onChange={(e) =>
                    setMemberAction(e.target.value as "invite" | "add")
                  }
                  className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="add">Add directly</option>
                  <option value="invite">Send invite</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={memberBusy || !memberEmail.trim()}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {memberBusy
                  ? "Submitting..."
                  : memberAction === "invite"
                    ? "Send Invite"
                    : "Add Member"}
              </button>
            </form>
          </div>

          {/* Members list */}
          <div className="mt-5">
            <h3 className="mb-2 text-sm font-semibold text-slate-700">Members</h3>
            {filteredMembers.length === 0 ? (
              <p className="text-sm text-slate-500">
                {query.trim()
                  ? "No members match your search."
                  : "No members in this team yet."}
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {filteredMembers.map((member) => (
                  <li key={member.id} className="flex items-center justify-between py-2">
                    <div className="text-sm">
                      <span className="font-medium">
                        {member.user.name ?? member.user.email}
                      </span>
                      {member.user.name && (
                        <span className="ml-1 text-slate-500">{member.user.email}</span>
                      )}
                    </div>
                    <select
                      value={member.role}
                      onChange={(e) =>
                        handleRoleChange(member.id, e.target.value as TeamRole)
                      }
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs"
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="MEMBER">Member</option>
                    </select>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
