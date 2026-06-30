"use client";

import Link from "next/link";
import { categoryConfig, formatDate, truncateText } from "@/utils/helpers";
import { MapPin, MessageCircle, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import type { Category } from "@prisma/client";

interface IssueCardProps {
  issue: {
    id: string;
    title: string;
    description: string;
    category: Category;
    latitude: number;
    longitude: number;
    address: string | null;
    imageUrl: string | null;
    createdAt: string;
    user: {
      name: string;
      username: string;
      profileImage: string | null;
    };
    _count: {
      comments: number;
      verifications: number;
    };
    verifiedCount: number;
    falseCount: number;
    status: string;
  };
}

export function IssueCard({ issue }: IssueCardProps) {
  const catConfig = categoryConfig[issue.category];
  const isResolved = issue.status === "RESOLVED";

  return (
    <Link href={`/issues/${issue.id}`} className="group block">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-800/50 backdrop-blur-sm transition-all duration-300 hover:border-teal-500/30 hover:bg-slate-800/80 hover:shadow-xl hover:shadow-teal-500/5 hover:-translate-y-1">
        {/* Resolved status overlay */}
        {isResolved && (
          <div className="absolute top-3 right-3 z-10 bg-emerald-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg border border-emerald-400/25">
            ✓ Resolved
          </div>
        )}

        {/* Image */}
        {issue.imageUrl && (
          <div className="relative h-48 overflow-hidden">
            <img
              src={issue.imageUrl}
              alt={issue.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
          </div>
        )}

        <div className="p-5">
          {/* Category Badge */}
          <div className="flex items-center justify-between mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${catConfig.bgColor} ${catConfig.color}`}
            >
              <span>{catConfig.icon}</span>
              {catConfig.label}
            </span>
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3 w-3" />
              {formatDate(issue.createdAt)}
            </span>
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-white mb-2 group-hover:text-teal-400 transition-colors line-clamp-2">
            {issue.title}
          </h3>

          {/* Description */}
          <p className="text-sm text-slate-400 mb-4 line-clamp-2">
            {truncateText(issue.description, 120)}
          </p>

          {/* Location */}
          {issue.address && (
            <div className="flex items-start gap-2 mb-4">
              <MapPin className="h-4 w-4 text-teal-400 mt-0.5 flex-shrink-0" />
              <span className="text-xs text-slate-400 line-clamp-1">
                {issue.address}
              </span>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            {/* User */}
            <div className="flex items-center gap-2">
              {issue.user.profileImage ? (
                <img
                  src={issue.user.profileImage}
                  alt={issue.user.name}
                  className="h-6 w-6 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-[10px] font-bold text-white">
                  {issue.user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="text-xs text-slate-400">
                @{issue.user.username}
              </span>
            </div>

            {/* Stats */}
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-xs text-emerald-400">
                <CheckCircle className="h-3.5 w-3.5" />
                {issue.verifiedCount}
              </span>
              {issue.falseCount > 0 && (
                <span className="flex items-center gap-1 text-xs text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {issue.falseCount}
                </span>
              )}
              <span className="flex items-center gap-1 text-xs text-slate-400">
                <MessageCircle className="h-3.5 w-3.5" />
                {issue._count.comments}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
