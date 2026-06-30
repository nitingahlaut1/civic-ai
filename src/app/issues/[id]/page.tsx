"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { CommentSection } from "@/components/CommentSection";
import { VerificationButton } from "@/components/VerificationButton";
import { CategoryBadge } from "@/components/CategoryBadge";
import { IssueSkeleton } from "@/components/LoadingSkeleton";
import { LoginPrompt, useLoginPrompt } from "@/components/LoginPrompt";
import { ResolveIssueModal } from "@/components/ResolveIssueModal";
import { formatDate, getInitials } from "@/utils/helpers";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Trash2,
  AtSign,
  CheckCircle2,
  Sparkles,
  Brain,
  TrendingUp,
} from "lucide-react";
import toast from "react-hot-toast";

export default function IssueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const [issue, setIssue] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mapMounted, setMapMounted] = useState(false);
  const [isResolveOpen, setIsResolveOpen] = useState(false);
  const { isOpen, message, showLoginPrompt, closeLoginPrompt } = useLoginPrompt();
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loadingAi, setLoadingAi] = useState(true);

  useEffect(() => {
    fetchIssue();
    setMapMounted(true);
  }, [id]);

  const fetchIssue = async () => {
    try {
      const res = await fetch(`/api/issues/${id}`);
      const data = await res.json();
      if (data.success) {
        setIssue(data.data);
        fetchAiInsights();
      }
    } catch {
      // Error
    } finally {
      setLoading(false);
    }
  };

  const fetchAiInsights = async () => {
    setLoadingAi(true);
    try {
      const res = await fetch(`/api/issues/${id}/insights`);
      const data = await res.json();
      if (data.success) {
        setAiInsights(data.data);
      }
    } catch {
      // Fail silently
    } finally {
      setLoadingAi(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this issue?")) return;

    try {
      const res = await fetch(`/api/issues/${id}`, { method: "DELETE" });
      const data = await res.json();

      if (data.success) {
        toast.success("Issue deleted");
        router.push("/");
      } else {
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleCommentAdded = (comment: any) => {
    setIssue((prev: any) => ({
      ...prev,
      comments: [comment, ...prev.comments],
      _count: { ...prev._count, comments: prev._count.comments + 1 },
    }));
  };

  const handleCommentDeleted = (commentId: string) => {
    setIssue((prev: any) => ({
      ...prev,
      comments: prev.comments.filter((c: any) => c.id !== commentId),
      _count: { ...prev._count, comments: prev._count.comments - 1 },
    }));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <IssueSkeleton />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-20 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">Issue Not Found</h2>
        <p className="text-slate-400 mb-6">
          This issue may have been deleted or doesn&apos;t exist.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500/20 text-teal-400 font-medium hover:bg-teal-500/30 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Feed
        </Link>
      </div>
    );
  }

  const userVerification = issue.verifications?.find(
    (v: any) => v.userId === user?.id
  );

  const isResolved = issue.status === "RESOLVED";

  return (
    <div className="min-h-[calc(100vh-4rem)] py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to feed
        </Link>

        {/* Status Banner */}
        {isResolved && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 flex-shrink-0" />
              <div>
                <p className="font-bold">RESOLVED</p>
                <p className="text-xs text-slate-300">
                  This issue has been verified and marked resolved by the community and AI supervisor.
                </p>
              </div>
            </div>
            {issue.resolvedAt && (
              <span className="text-xs text-emerald-400/80 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                {formatDate(issue.resolvedAt)}
              </span>
            )}
          </div>
        )}

        <article className="space-y-8">
          {/* Header */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <CategoryBadge category={issue.category} size="lg" />
              <span className="flex items-center gap-1.5 text-sm text-slate-400">
                <Clock className="h-4 w-4" />
                {formatDate(issue.createdAt)}
              </span>
              {isResolved && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  ✓ Resolved
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              {issue.title}
            </h1>

            {/* User Info */}
            <div className="flex items-center justify-between">
              <Link
                href={`/profile/${issue.user.username}`}
                className="flex items-center gap-3 group"
              >
                {issue.user.profileImage ? (
                  <img
                    src={issue.user.profileImage}
                    alt={issue.user.name}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-white/10 group-hover:ring-teal-500/50 transition-all"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-sm font-bold text-white">
                    {getInitials(issue.user.name)}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-white group-hover:text-teal-400 transition-colors">
                    {issue.user.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    @{issue.user.username}
                  </p>
                </div>
              </Link>

              <div className="flex items-center gap-2">
                {user && !isResolved && (
                  <button
                    onClick={() => setIsResolveOpen(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm bg-teal-500 text-white font-semibold hover:bg-teal-400 shadow-md shadow-teal-500/10 transition-colors"
                  >
                    <Sparkles className="h-4 w-4" />
                    Mark Resolved
                  </button>
                )}
                {user?.id === issue.userId && (
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Before & After Image Display if Resolved */}
          {isResolved && issue.resolvedImageUrl ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Before */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Before (Reported)
                </p>
                <div className="rounded-2xl overflow-hidden border border-white/10 aspect-video">
                  <img
                    src={issue.imageUrl || "/placeholder-image.jpg"}
                    alt="Original reported issue"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              {/* After */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  After (Resolved)
                </p>
                <div className="rounded-2xl overflow-hidden border border-emerald-500/20 aspect-video ring-2 ring-emerald-500/10">
                  <img
                    src={issue.resolvedImageUrl}
                    alt="Resolved state"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Single original image if not resolved */
            issue.imageUrl && (
              <div className="rounded-2xl overflow-hidden border border-white/10">
                <img
                  src={issue.imageUrl}
                  alt={issue.title}
                  className="w-full max-h-[500px] object-cover"
                />
              </div>
            )
          )}

          {/* Description & Fix Details */}
          {isResolved && issue.resolvedDescription ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-2xl bg-slate-800/30 border border-white/5 space-y-2">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Reported Problem Description
                </p>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {issue.description}
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 space-y-2">
                <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> Resolution Details
                </p>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {issue.resolvedDescription}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-800/30 border border-white/5">
              <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                {issue.description}
              </p>
            </div>
          )}

          {/* AI local predictive analytics card */}
          {!isResolved && (
            <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800/40 to-slate-900 border border-teal-500/10 shadow-2xl relative overflow-hidden backdrop-blur-xl">
              <div className="absolute top-0 right-0 w-[200px] h-[100px] bg-teal-500/5 rounded-full blur-2xl pointer-events-none" />
              
              <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                <h3 className="flex items-center gap-2 text-md font-bold text-white">
                  <Brain className="h-5 w-5 text-teal-400 animate-pulse" />
                  AI Local Predictive Intelligence
                </h3>
                {loadingAi ? (
                  <span className="text-xs text-slate-500 animate-pulse">Running geo-analysis...</span>
                ) : aiInsights?.isPartOfCluster ? (
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wider bg-red-500/10 border border-red-500/20 text-red-400 animate-pulse">
                    Risk Hotspot Detected
                  </span>
                ) : (
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wider bg-slate-800 border border-white/10 text-slate-400">
                    Low Local Risk
                  </span>
                )}
              </div>

              {loadingAi ? (
                <div className="space-y-2 py-2">
                  <div className="h-4 bg-slate-800/50 rounded w-3/4 animate-pulse" />
                  <div className="h-4 bg-slate-800/50 rounded w-5/6 animate-pulse" />
                  <div className="h-3 bg-slate-800/30 rounded w-1/2 animate-pulse mt-4" />
                </div>
              ) : aiInsights ? (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-xl bg-white/5 border border-white/5">
                    <p className="text-xs text-slate-400 font-semibold mb-1 uppercase tracking-wider">Neighborhood Trend</p>
                    <p className="text-sm text-slate-200">{aiInsights.trendAnalysis}</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3.5 rounded-xl bg-red-950/10 border border-red-500/10">
                      <p className="text-xs text-red-400 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" /> Predictive Future Impact
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed italic">
                        &quot;{aiInsights.prediction}&quot;
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-teal-950/10 border border-teal-500/10">
                      <p className="text-xs text-teal-400 font-bold mb-1 uppercase tracking-wider flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5" /> Action Plan
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {aiInsights.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Failed to generate AI localized predictions.</p>
              )}
            </div>
          )}

          {/* Location */}
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
              <MapPin className="h-5 w-5 text-teal-400" />
              Location
            </h3>
            {issue.address && (
              <p className="text-sm text-slate-400">{issue.address}</p>
            )}
            <p className="text-xs text-slate-500">
              Lat: {issue.latitude.toFixed(4)}, Lng:{" "}
              {issue.longitude.toFixed(4)}
            </p>

            {/* Map */}
            {mapMounted && (
              <IssueMap lat={issue.latitude} lng={issue.longitude} />
            )}
          </div>

          {/* Tagged Users */}
          {issue.tags?.length > 0 && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
                <AtSign className="h-5 w-5 text-teal-400" />
                Tagged Users
              </h3>
              <div className="flex flex-wrap gap-2">
                {issue.tags.map((tag: any) => (
                  <Link
                    key={tag.id}
                    href={`/profile/${tag.user.username}`}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-sm text-teal-300 hover:bg-teal-500/20 transition-colors"
                  >
                    <AtSign className="h-3 w-3" />
                    {tag.user.username}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Verification */}
          {!isResolved && (
            <div className="p-6 rounded-2xl bg-slate-800/30 border border-white/5">
              <VerificationButton
                issueId={issue.id}
                verifiedCount={issue.verifiedCount}
                falseCount={issue.falseCount}
                userVerification={userVerification || null}
                onVerified={fetchIssue}
              />
            </div>
          )}

          {/* Comments */}
          <div className="p-6 rounded-2xl bg-slate-800/30 border border-white/5">
            <CommentSection
              issueId={issue.id}
              comments={issue.comments}
              onCommentAdded={handleCommentAdded}
              onCommentDeleted={handleCommentDeleted}
            />
          </div>
        </article>
      </div>

      <LoginPrompt isOpen={isOpen} onClose={closeLoginPrompt} message={message} />
      
      <ResolveIssueModal
        isOpen={isResolveOpen}
        onClose={() => setIsResolveOpen(false)}
        issueId={issue.id}
        onSuccess={fetchIssue}
      />
    </div>
  );
}

// Inline map component for issue detail
function IssueMap({ lat, lng }: { lat: number; lng: number }) {
  const mapRef = { current: null as HTMLDivElement | null };
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !mapRef.current) return;

    let map: L.Map | null = null;

    const initMap = async () => {
      const L = (await import("leaflet")).default;

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
      });

      map = L.map(mapRef.current!, {
        center: [lat, lng],
        zoom: 16,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      L.marker([lat, lng]).addTo(map);
    };

    initMap();

    return () => {
      if (map) map.remove();
    };
  }, [mounted, lat, lng]);

  if (!mounted) {
    return (
      <div className="h-[300px] rounded-2xl bg-slate-800/50 border border-white/10 flex items-center justify-center">
        <span className="text-slate-400">Loading map...</span>
      </div>
    );
  }

  return (
    <div
      ref={(el) => {
        mapRef.current = el;
      }}
      className="h-[300px] rounded-2xl overflow-hidden border border-white/10"
      style={{ zIndex: 1 }}
    />
  );
}
