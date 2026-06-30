"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { getInitials, formatDate } from "@/utils/helpers";
import { Trophy, Users, Award, ShieldCheck, ArrowRight, ArrowLeft } from "lucide-react";

interface LeaderboardEntry {
  id: string;
  name: string;
  username: string;
  profileImage: string | null;
  createdAt: string;
  verifiedIssuesCount: number;
  totalVerifications: number;
  followersCount: number;
  score: number;
}

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      if (data.success) {
        setLeaders(data.data);
      }
    } catch {
      // Error
    } finally {
      setLoading(false);
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return "bg-amber-500/10 border-amber-500/30 text-amber-400";
    if (rank === 2) return "bg-slate-300/10 border-slate-300/30 text-slate-300";
    if (rank === 3) return "bg-amber-700/10 border-amber-700/30 text-amber-600";
    return "bg-slate-800/30 border-white/5 text-slate-400";
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8 relative">
      <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-emerald-500/5 pointer-events-none" />

      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to feed
        </Link>

        {/* Title */}
        <div className="text-center mb-12">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 shadow-lg shadow-teal-500/25 mb-4">
            <Trophy className="h-8 w-8 text-white animate-pulse" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
            Civic Leaderboard
          </h1>
          <p className="text-slate-400 max-w-md mx-auto">
            Honoring community members who identify, verify, and resolve real social issues.
          </p>
        </div>

        {/* Top 3 podium display */}
        {!loading && leaders.length >= 3 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* 2nd Place */}
            <div className="order-2 md:order-1 flex flex-col items-center p-6 rounded-2xl bg-slate-850 border border-slate-300/20 bg-slate-800/40 backdrop-blur-sm relative pt-10">
              <div className="absolute top-0 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-slate-300 text-slate-900 font-bold text-lg border-4 border-slate-900">
                2
              </div>
              {leaders[1].profileImage ? (
                <img
                  src={leaders[1].profileImage}
                  alt={leaders[1].name}
                  className="h-16 w-16 rounded-full object-cover mb-4 ring-4 ring-slate-300/30"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-700 text-lg font-bold text-slate-300 mb-4">
                  {getInitials(leaders[1].name)}
                </div>
              )}
              <Link href={`/profile/${leaders[1].username}`} className="text-lg font-bold text-white hover:text-teal-400 transition-colors">
                {leaders[1].name}
              </Link>
              <p className="text-xs text-slate-400 mb-4">@{leaders[1].username}</p>
              <div className="flex gap-4 text-center mt-2 w-full pt-4 border-t border-white/5">
                <div className="flex-1">
                  <p className="text-xl font-bold text-white">{leaders[1].verifiedIssuesCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Verified</p>
                </div>
                <div className="flex-1">
                  <p className="text-xl font-bold text-white">{leaders[1].followersCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Followers</p>
                </div>
              </div>
            </div>

            {/* 1st Place */}
            <div className="order-1 md:order-2 flex flex-col items-center p-6 rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 to-slate-800/40 backdrop-blur-sm relative pt-12 transform md:-translate-y-4 shadow-xl shadow-amber-500/5">
              <div className="absolute top-0 -translate-y-1/2 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-slate-900 font-bold text-xl border-4 border-slate-900 animate-bounce">
                1
              </div>
              {leaders[0].profileImage ? (
                <img
                  src={leaders[0].profileImage}
                  alt={leaders[0].name}
                  className="h-20 w-20 rounded-full object-cover mb-4 ring-4 ring-amber-500/30"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-amber-600 text-xl font-bold text-white mb-4">
                  {getInitials(leaders[0].name)}
                </div>
              )}
              <Link href={`/profile/${leaders[0].username}`} className="text-xl font-bold text-white hover:text-teal-400 transition-colors">
                {leaders[0].name}
              </Link>
              <p className="text-xs text-amber-400 mb-4 flex items-center gap-1">
                <Award className="h-4 w-4" /> Top Contributor
              </p>
              <div className="flex gap-4 text-center mt-2 w-full pt-4 border-t border-white/5">
                <div className="flex-1">
                  <p className="text-2xl font-bold text-amber-400">{leaders[0].verifiedIssuesCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Verified</p>
                </div>
                <div className="flex-1">
                  <p className="text-2xl font-bold text-amber-400">{leaders[0].followersCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Followers</p>
                </div>
              </div>
            </div>

            {/* 3rd Place */}
            <div className="order-3 flex flex-col items-center p-6 rounded-2xl bg-slate-850 border border-amber-700/20 bg-slate-800/40 backdrop-blur-sm relative pt-10">
              <div className="absolute top-0 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-amber-700 text-white font-bold text-lg border-4 border-slate-900">
                3
              </div>
              {leaders[2].profileImage ? (
                <img
                  src={leaders[2].profileImage}
                  alt={leaders[2].name}
                  className="h-16 w-16 rounded-full object-cover mb-4 ring-4 ring-amber-700/30"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-700 text-lg font-bold text-slate-300 mb-4">
                  {getInitials(leaders[2].name)}
                </div>
              )}
              <Link href={`/profile/${leaders[2].username}`} className="text-lg font-bold text-white hover:text-teal-400 transition-colors">
                {leaders[2].name}
              </Link>
              <p className="text-xs text-slate-400 mb-4">@{leaders[2].username}</p>
              <div className="flex gap-4 text-center mt-2 w-full pt-4 border-t border-white/5">
                <div className="flex-1">
                  <p className="text-xl font-bold text-white">{leaders[2].verifiedIssuesCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Verified</p>
                </div>
                <div className="flex-1">
                  <p className="text-xl font-bold text-white">{leaders[2].followersCount}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Followers</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-800/40 backdrop-blur-sm">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="h-8 w-8 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 text-sm mt-4">Loading leaderboard...</p>
            </div>
          ) : leaders.length === 0 ? (
            <p className="text-center text-slate-500 py-12">No leaderboard data found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-white/5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4 text-center">Verified Reports</th>
                    <th className="px-6 py-4 text-center">Total Verifications</th>
                    <th className="px-6 py-4 text-center">Followers</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {leaders.map((entry, idx) => (
                    <tr
                      key={entry.id}
                      className="hover:bg-white/5 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center justify-center h-8 w-12 rounded-lg text-xs font-bold border ${getRankColor(idx + 1)}`}>
                          {getRankBadge(idx + 1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {entry.profileImage ? (
                            <img
                              src={entry.profileImage}
                              alt={entry.name}
                              className="h-9 w-9 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-xs font-bold text-white">
                              {getInitials(entry.name)}
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-white group-hover:text-teal-400 transition-colors">
                              {entry.name}
                            </p>
                            <p className="text-xs text-slate-400">@{entry.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center font-semibold text-teal-400">
                        {entry.verifiedIssuesCount}
                      </td>
                      <td className="px-6 py-4 text-center text-slate-300">
                        {entry.totalVerifications}
                      </td>
                      <td className="px-6 py-4 text-center text-slate-300">
                        {entry.followersCount}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/profile/${entry.username}`}
                          className="inline-flex p-2 rounded-lg bg-slate-800 border border-white/5 text-slate-400 hover:text-white hover:border-teal-500/30 transition-all"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
