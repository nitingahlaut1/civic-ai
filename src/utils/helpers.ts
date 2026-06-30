import { Category } from "@prisma/client";

export const categoryConfig: Record<
  Category,
  { label: string; color: string; bgColor: string; icon: string }
> = {
  ROAD: {
    label: "Road",
    color: "text-amber-400",
    bgColor: "bg-amber-400/10 border-amber-400/20",
    icon: "🛣️",
  },
  GARBAGE: {
    label: "Garbage",
    color: "text-green-400",
    bgColor: "bg-green-400/10 border-green-400/20",
    icon: "🗑️",
  },
  WATER: {
    label: "Water",
    color: "text-blue-400",
    bgColor: "bg-blue-400/10 border-blue-400/20",
    icon: "💧",
  },
  ELECTRICITY: {
    label: "Electricity",
    color: "text-yellow-400",
    bgColor: "bg-yellow-400/10 border-yellow-400/20",
    icon: "⚡",
  },
  SAFETY: {
    label: "Safety",
    color: "text-red-400",
    bgColor: "bg-red-400/10 border-red-400/20",
    icon: "🛡️",
  },
  OTHER: {
    label: "Other",
    color: "text-purple-400",
    bgColor: "bg-purple-400/10 border-purple-400/20",
    icon: "📌",
  },
};

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + "…";
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .substring(0, 2);
}
