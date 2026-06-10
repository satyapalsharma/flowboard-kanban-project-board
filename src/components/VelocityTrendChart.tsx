"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartOptions,
  type ChartData,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

/**
 * A single point on the velocity trend line chart.
 */
export interface VelocityTrendPoint {
  /** ISO date string (e.g. "2024-01-07") used as the x-axis label. */
  date: string;
  /** Number of commits recorded for that date bucket. */
  commits: number;
}

interface VelocityTrendChartProps {
  /** Ordered array of velocity data points to plot. */
  data: VelocityTrendPoint[];
  /** Optional chart title. Defaults to a sensible label. */
  title?: string;
}

/**
 * Renders a responsive line chart of team velocity (commits per week)
 * using Chart.js via react-chartjs-2.
 */
export default function VelocityTrendChart({
  data,
  title = "Team Velocity (Commits per Week)",
}: VelocityTrendChartProps) {
  const labels = data.map((point) => point.date);
  const values = data.map((point) => point.commits);

  const chartData: ChartData<"line"> = {
    labels,
    datasets: [
      {
        label: "Commits",
        data: values,
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.12)",
        fill: true,
        tension: 0.3,
        pointBackgroundColor: "rgb(59, 130, 246)",
        pointBorderColor: "#ffffff",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: "top",
        labels: {
          usePointStyle: true,
          boxWidth: 8,
        },
      },
      title: {
        display: true,
        text: title,
        font: {
          size: 16,
          weight: "600",
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => `${context.parsed.y} commits`,
        },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: "Date",
        },
        grid: {
          display: false,
        },
        ticks: {
          maxRotation: 45,
          autoSkip: true,
        },
      },
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: "Commits",
        },
        ticks: {
          precision: 0,
        },
      },
    },
  };

  return (
    <div className="relative h-72 w-full">
      <Line data={chartData} options={options} />
    </div>
  );
}
