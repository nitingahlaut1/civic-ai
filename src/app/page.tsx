"use client";

import { useState, useEffect } from "react";
import { IssueCard } from "@/components/IssueCard";
import { MapView } from "@/components/MapView";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import {
  Filter,
  Map,
  LayoutGrid,
  TrendingUp,
  Clock,
  CheckCircle,
  Navigation,
  Search,
  Plus,
  MapPin,
  Shield,
  Users,
  ArrowRight,
} from "lucide-react";
import type { Category } from "@prisma/client";

const categories: { value: Category | "ALL"; label: string; icon: string }[] = [
  { value: "ALL", label: "All", icon: "📋" },
  { value: "ROAD", label: "Road", icon: "🛣️" },
  { value: "GARBAGE", label: "Garbage", icon: "🗑️" },
  { value: "WATER", label: "Water", icon: "💧" },
  { value: "ELECTRICITY", label: "Electricity", icon: "⚡" },
  { value: "SAFETY", label: "Safety", icon: "🛡️" },
  { value: "OTHER", label: "Other", icon: "📌" },
];

const sortOptions = [
  { value: "latest", label: "Latest", icon: Clock },
  { value: "verified", label: "Most Verified", icon: CheckCircle },
  { value: "nearby", label: "Nearby", icon: Navigation },
];

export default function FeedPage() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<Category | "ALL">("ALL");
  const [sort, setSort] = useState("latest");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "map">("grid");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    // Try to get user location for nearby sorting
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // Denied or error - use default
        }
      );
    }
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [category, sort, search, userLocation]);

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== "ALL") params.set("category", category);
      params.set("sort", sort);
      if (search) params.set("search", search);
      if (sort === "nearby" && userLocation) {
        params.set("lat", userLocation.lat.toString());
        params.set("lng", userLocation.lng.toString());
      }
      params.set("limit", "24");

      const res = await fetch(`/api/issues?${params}`);
      const data = await res.json();

      if (data.success) {
        setIssues(data.data);
      }
    } catch {
      // Fail silently
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-br from-teal-500/10 via-transparent to-emerald-500/5" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-teal-500/10 rounded-full blur-3xl" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-sm font-medium mb-6">
              <MapPin className="h-4 w-4" />
              Community-Driven Social Impact
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Report Issues,{" "}
              <span className="bg-gradient-to-r from-teal-400 to-emerald-400 bg-clip-text text-transparent">
                Build Community
              </span>
            </h1>
            
            <p className="text-lg text-slate-400 mb-10 max-w-2xl mx-auto">
              Spot a problem in your area? Report it, tag neighbors, and let the
              community verify. Together, we make our neighborhoods better.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              {user ? (
                <Link
                  href="/issues/create"
                  className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-lg hover:from-teal-400 hover:to-emerald-400 transition-all shadow-2xl shadow-teal-500/25 hover:shadow-teal-500/40 hover:-translate-y-0.5"
                >
                  <Plus className="h-5 w-5" />
                  Report an Issue
                </Link>
              ) : (
                <Link
                  href="/signup"
                  className="flex items-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-semibold text-lg hover:from-teal-400 hover:to-emerald-400 transition-all shadow-2xl shadow-teal-500/25 hover:shadow-teal-500/40 hover:-translate-y-0.5"
                >
                  Get Started
                  <ArrowRight className="h-5 w-5" />
                </Link>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto mt-16">
            <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/5">
              <Shield className="h-6 w-6 text-teal-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">{issues.length}+</p>
              <p className="text-xs text-slate-400">Issues Reported</p>
            </div>
            <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/5">
              <CheckCircle className="h-6 w-6 text-emerald-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">
                {issues.reduce((acc: number, i: any) => acc + i.verifiedCount, 0)}
              </p>
              <p className="text-xs text-slate-400">Verifications</p>
            </div>
            <div className="text-center p-4 rounded-2xl bg-white/5 border border-white/5">
              <Users className="h-6 w-6 text-blue-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-white">
                {new Set(issues.map((i: any) => i.userId)).size}
              </p>
              <p className="text-xs text-slate-400">Contributors</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters & Content */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Search & Controls */}
        <div className="flex flex-col lg:flex-row gap-4 mb-8">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search issues..."
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-slate-800/50 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all"
            />
          </div>

          {/* Sort */}
          <div className="flex gap-2">
            {sortOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  onClick={() => setSort(opt.value)}
                  className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    sort === opt.value
                      ? "bg-teal-500/20 border border-teal-500/30 text-teal-400"
                      : "bg-slate-800/50 border border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* View Toggle */}
          <div className="flex rounded-xl bg-slate-800/50 border border-white/10 p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                viewMode === "grid"
                  ? "bg-teal-500/20 text-teal-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("map")}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                viewMode === "map"
                  ? "bg-teal-500/20 text-teal-400"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Map className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategory(cat.value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                category === cat.value
                  ? "bg-teal-500/20 border border-teal-500/30 text-teal-400"
                  : "bg-slate-800/50 border border-white/10 text-slate-400 hover:text-white hover:border-white/20"
              }`}
            >
              <span>{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <LoadingSkeleton />
        ) : issues.length === 0 ? (
          <div className="text-center py-20">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-800/50 mb-6">
              <MapPin className="h-10 w-10 text-slate-600" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              No issues found
            </h3>
            <p className="text-slate-400 mb-6">
              {search
                ? "Try adjusting your search or filters"
                : "Be the first to report an issue in your community"}
            </p>
            {user && (
              <Link
                href="/issues/create"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-medium hover:from-teal-400 hover:to-emerald-400 transition-all"
              >
                <Plus className="h-4 w-4" />
                Report First Issue
              </Link>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {issues.map((issue, index) => (
              <div
                key={issue.id}
                className="animate-slide-up"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <IssueCard issue={issue} />
              </div>
            ))}
          </div>
        ) : (
          <MapView issues={issues} />
        )}
      </section>
    </div>
  );
}
