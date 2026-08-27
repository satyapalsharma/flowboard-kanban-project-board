"use client";

import { useState } from "react";
import TeamManager from "../../components/TeamManager";
import ExportButton from "../../components/ExportButton";

export const metadata = {
  title: "Team Management",
};

export default function TeamsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Team Management</h1>
          <input
            type="text"
            placeholder="Search teams..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
        </div>
        <ExportButton
          label="Export CSV"
          description="Download team velocity data as a CSV file"
        />
      </div>
      <TeamManager searchQuery={searchQuery} />
    </div>
  );
}
