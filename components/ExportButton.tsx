"use client";

import { useState } from "react";

interface ExportButtonProps {
  /** Optional team id to scope the export. Omit for all teams. */
  teamId?: string;
  /** Accessible label describing what will be exported. */
  label?: string;
  /** Additional steps appended to the accessible label. */
  description?: string;
}

/**
 * ExportButton: triggers a browser download of the team velocity CSV by
 * pointing at the /api/export/csv endpoint.
 */
export default function ExportButton({
  teamId,
  label = "Export CSV",
  description = "Download team velocity data as a CSV file",
}: ExportButtonProps) {
  const [downloading, setDownloading] = useState(false);

  const query = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";

  const handleExport = () => {
    setDownloading(true);
    try {
      const anchor = document.createElement("a");
      anchor.href = `/api/export/csv${query}`;
      anchor.download = "";
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } finally {
      // Briefly keep the loading state so the user gets visual feedback.
      window.setTimeout(() => setDownloading(false), 600);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      aria-label={description}
      title={description}
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <svg
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      {downloading ? "Preparing..." : label}
    </button>
  );
}