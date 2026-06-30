"use client";

import { categoryConfig } from "@/utils/helpers";
import type { Category } from "@prisma/client";

interface CategoryBadgeProps {
  category: Category;
  size?: "sm" | "md" | "lg";
}

export function CategoryBadge({ category, size = "md" }: CategoryBadgeProps) {
  const config = categoryConfig[category];

  const sizes = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-3 py-1 text-xs",
    lg: "px-4 py-1.5 text-sm",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium border ${config.bgColor} ${config.color} ${sizes[size]}`}
    >
      <span>{config.icon}</span>
      {config.label}
    </span>
  );
}
