"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  DigestSettings,
  DigestSettingsError,
  DigestSettingsResponse,
} from "@/types/digest-settings";

export const metadata = {
  title: "Digest Email Preferences",
};

interface FetchState {
  loading: boolean;
  error: string;
  saved: boolean;
}

async function request<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as DigestSettingsError).error ?? "Something went wrong";
    throw new Error(message);
  }
  return data as T;
}

const INITIAL_SETTINGS: DigestSettings = {
  digestFrequency: "WEEKLY",
  digestIncludePRs: true,
  digestIncludeCommits: true,
};

const FREQUENCY_OPTIONS: { value: DigestSettings["digestFrequency"]; label: string }[] = [
  { value: "DAILY", label: "Daily" },
  { value: "WEEKLY", label: "Weekly" },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState<DigestSettings>(INITIAL_SETTINGS);
  const [state, setState] = useState<FetchState>({
    loading: true,
    error: "",
    saved: false,
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const data = await request<DigestSettingsResponse>("/api/settings");
      setSettings(data.settings);
      setState({ loading: false, error: "", saved: false });
    } catch (err) {
      setState({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to load settings",
        saved: false,
      });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setState((s) => ({ ...s, loading: true, error: "", saved: false }));
    try {
      const data = await request<DigestSettingsResponse>("/api/settings", {
        method: "PATCH",
        body: JSON.stringify(settings),
      });
      setSettings(data.settings);
      setState({ loading: false, error: "", saved: true });
    } catch (err) {
      setState({
        loading: false,
        error: err instanceof Error ? err.message : "Failed to save settings",
        saved: false,
      });
    }
  };

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-2xl font-semibold">Digest Email Preferences</h1>
        <p className="mt-1 text-sm text-gray-600">
          Choose how you&apos;d like to receive your daily or weekly digest.
        </p>
      </header>

      <form
        onSubmit={save}
        className="flex flex-col gap-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-medium text-gray-900">
            Email frequency
          </legend>
          <div className="flex gap-4">
            {FREQUENCY_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-2 text-sm text-gray-800"
              >
                <input
                  type="radio"
                  name="digestFrequency"
                  value={option.value}
                  checked={settings.digestFrequency === option.value}
                  onChange={() =>
                    setSettings((s) => ({
                      ...s,
                      digestFrequency: option.value,
                    }))
                  }
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-medium text-gray-900">
            Include in digest
          </legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={settings.digestIncludePRs}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  digestIncludePRs: e.target.checked,
                }))
              }
            />
            Pull requests (PRs)
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
            <input
              type="checkbox"
              checked={settings.digestIncludeCommits}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  digestIncludeCommits: e.target.checked,
                }))
              }
            />
            Commits
          </label>
        </fieldset>

        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}

        {state.saved && (
          <p className="text-sm text-green-600">
            Your preferences have been saved.
          </p>
        )}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => void load()}
            disabled={state.loading}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={state.loading}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.loading ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </main>
  );
}