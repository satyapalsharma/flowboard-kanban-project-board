import TeamManager from "../../components/TeamManager";
import ExportButton from "../../components/ExportButton";

export const metadata = {
  title: "Team Management",
};

export default function TeamsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Team Management</h1>
        <ExportButton
          label="Export CSV"
          description="Download team velocity data as a CSV file"
        />
      </div>
      <TeamManager />
    </div>
  );
}