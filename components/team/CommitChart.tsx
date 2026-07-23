"use client";

import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

export interface CommitChartPoint {
  week: string;
  commits: number;
}

interface CommitChartProps {
  data: CommitChartPoint[];
}

export default function CommitChart({ data }: CommitChartProps) {
  const labels = data.map((d) => d.week);
  const values = data.map((d) => d.commits);

  const chartData = {
    labels,
    datasets: [
      {
        label: "Commits",
        data: values,
        borderColor: "#6366f1",
        backgroundColor: "rgba(99, 102, 241, 0.1)",
        fill: true,
        tension: 0.35,
        pointBackgroundColor: "#6366f1",
        pointRadius: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: { parsed: { y: number } }) => `${ctx.parsed.y} commits`,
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
        ticks: { precision: 0 },
      },
    },
  };

  return (
    <div className="relative h-72 w-full">
      <Line data={chartData} options={options} />
    </div>
  );
}
