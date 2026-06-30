"use client";

import { useState, useEffect, use } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { IssueCard } from "@/components/IssueCard";
import { CategoryBadge } from "@/components/CategoryBadge";
import { LoginPrompt, useLoginPrompt } from "@/components/LoginPrompt";
import { formatDate, getInitials } from "@/utils/helpers";
import {
  ArrowLeft,
  Calendar,
  Mail,
  MapPin,
  MessageCircle,
  CheckCircle,
  FileText,
  ExternalLink,
  UserPlus,
  UserMinus,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";

type Tab = "issues" | "comments" | "verifications";

export default function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const { user: currentUser } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("issues");
  const [followLoading, setFollowLoading] = useState(false);
  const { isOpen, message, showLoginPrompt, closeLoginPrompt } = useLoginPrompt();

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const fetchProfile = async () => {
    try {
      const res = await fetch(`/api/users/${username}`);
      const data = await res.json();
      if (data.success) {
        setProfile(data.data);
      }
    } catch {
      // Error
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser) {
      showLoginPrompt(`Login to follow @${profile?.username || username}`);
      return;
    }
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${profile.username}/follow`, {
        method: "POST",
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        setProfile((prev: any) => ({
          ...prev,
          isFollowing: data.data.following,
          _count: {
            ...prev._count,
            followers: data.data.following
              ? prev._count.followers + 1
              : prev._count.followers - 1,
          },
        }));
      } else {
        toast.error(data.error || "Failed to complete action");
      }
    } catch {
      toast.error("Failed to complete action");
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <div className="animate-pulse space-y-6">
          <div className="flex items-center gap-6">
            <div className="h-24 w-24 rounded-2xl bg-slate-700" />
            <div className="space-y-3">
              <div className="h-6 w-40 rounded bg-slate-700" />
              <div className="h-4 w-24 rounded bg-slate-700" />
            </div>
          </div>
          <div className="h-40 rounded-2xl bg-slate-700" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-20 text-center">
        <h2 className="text-2xl font-bold text-white mb-4">User Not Found</h2>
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

  const tabs: { key: Tab; label: string; icon: React.ElementType; count: number }[] = [
    { key: "issues", label: "Issues", icon: FileText, count: profile._count.issues },
    { key: "comments", label: "Comments", icon: MessageCircle, count: profile._count.comments },
    { key: "verifications", label: "Verified", icon: CheckCircle, count: profile._count.verifications },
  ];

  const isOwnProfile = currentUser?.id === profile.id;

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

        {/* Profile Card */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-800/50 backdrop-blur-sm p-8 mb-8">
          <div className="absolute inset-0 bg-gradient-to-br from-teal-500/5 via-transparent to-emerald-500/5" />
          
          <div className="relative flex flex-col sm:flex-row items-start gap-6 justify-between">
            <div className="flex flex-col sm:flex-row items-start gap-6">
              {/* Avatar */}
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.name}
                  className="h-24 w-24 rounded-2xl object-cover ring-4 ring-teal-500/20"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-emerald-500 text-3xl font-bold text-white shadow-lg shadow-teal-500/25">
                  {getInitials(profile.name)}
                </div>
              )}

              <div>
                <h1 className="text-2xl font-bold text-white mb-1">
                  {profile.name}
                </h1>
                <p className="text-slate-400 mb-4">@{profile.username}</p>

                <div className="flex flex-wrap gap-4 text-sm text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-teal-400" />
                    {profile.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-teal-400" />
                    Joined {formatDate(profile.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {/* Follow/Unfollow Button */}
            {!isOwnProfile && (
              <button
                onClick={handleFollow}
                disabled={followLoading}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  profile.isFollowing
                    ? "bg-slate-700 text-slate-300 border border-white/10 hover:bg-slate-600"
                    : "bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-lg shadow-teal-500/20 hover:from-teal-400 hover:to-emerald-400"
                }`}
              >
                {profile.isFollowing ? (
                  <>
                    <UserMinus className="h-4 w-4" />
                    Unfollow
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Follow
                  </>
                )}
              </button>
            )}
          </div>

          {/* Stats Grid including follows */}
          <div className="relative grid grid-cols-2 sm:grid-cols-5 gap-4 mt-8 pt-8 border-t border-white/5 text-center">
            <div>
              <p className="text-2xl font-bold text-white">{profile._count.issues}</p>
              <p className="flex items-center justify-center gap-1 text-xs text-slate-400 mt-1">
                <FileText className="h-3.5 w-3.5 text-teal-400" />
                Issues
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{profile._count.comments}</p>
              <p className="flex items-center justify-center gap-1 text-xs text-slate-400 mt-1">
                <MessageCircle className="h-3.5 w-3.5 text-teal-400" />
                Comments
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{profile._count.verifications}</p>
              <p className="flex items-center justify-center gap-1 text-xs text-slate-400 mt-1">
                <CheckCircle className="h-3.5 w-3.5 text-teal-400" />
                Verified
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{profile._count.followers || 0}</p>
              <p className="flex items-center justify-center gap-1 text-xs text-slate-400 mt-1">
                <Users className="h-3.5 w-3.5 text-teal-400" />
                Followers
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{profile._count.following || 0}</p>
              <p className="flex items-center justify-center gap-1 text-xs text-slate-400 mt-1">
                <Users className="h-3.5 w-3.5 text-teal-400" />
                Following
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? "bg-teal-500/20 border border-teal-500/30 text-teal-400"
                    : "bg-slate-800/50 border border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                <span className="px-2 py-0.5 rounded-full bg-white/10 text-xs">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === "issues" && (
          <div className="space-y-6">
            {profile.issues.length === 0 ? (
              <p className="text-center text-slate-500 py-12">
                No issues reported yet
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile.issues.map((issue: any) => {
                  const verifiedCount = issue.verifications?.filter(
                    (v: any) => v.status === "VERIFIED"
                  ).length || 0;
                  const falseCount = issue.verifications?.filter(
                    (v: any) => v.status === "FALSE"
                  ).length || 0;

                  return (
                    <IssueCard
                      key={issue.id}
                      issue={{
                        ...issue,
                        user: {
                          name: profile.name,
                          username: profile.username,
                          profileImage: profile.profileImage,
                        },
                        verifiedCount,
                        falseCount,
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "comments" && (
          <div className="space-y-4">
            {profile.comments.length === 0 ? (
              <p className="text-center text-slate-500 py-12">
                No comments yet
              </p>
            ) : (
              profile.comments.map((comment: any) => (
                <div
                  key={comment.id}
                  className="p-5 rounded-xl bg-slate-800/30 border border-white/5 hover:border-white/10 transition-colors"
                >
                  <Link
                    href={`/issues/${comment.issue.id}`}
                    className="flex items-center gap-2 text-sm text-teal-400 hover:text-teal-300 transition-colors mb-3"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {comment.issue.title}
                  </Link>
                  <p className="text-sm text-slate-300">{comment.text}</p>
                  <p className="text-xs text-slate-500 mt-2">
                    {formatDate(comment.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === "verifications" && (
          <div className="space-y-4">
            {profile.verifications.length === 0 ? (
              <p className="text-center text-slate-500 py-12">
                No verifications yet
              </p>
            ) : (
              profile.verifications.map((v: any) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between p-5 rounded-xl bg-slate-800/30 border border-white/5 hover:border-white/10 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        v.status === "VERIFIED"
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {v.status === "VERIFIED" ? (
                        <CheckCircle className="h-5 w-5" />
                      ) : (
                        <MapPin className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <Link
                        href={`/issues/${v.issue.id}`}
                        className="text-sm font-medium text-white hover:text-teal-400 transition-colors"
                      >
                        {v.issue.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <CategoryBadge category={v.issue.category} size="sm" />
                        <span
                          className={`text-xs font-medium ${
                            v.status === "VERIFIED"
                              ? "text-emerald-400"
                              : "text-red-400"
                          }`}
                        >
                          {v.status === "VERIFIED" ? "Verified" : "Flagged"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <LoginPrompt isOpen={isOpen} onClose={closeLoginPrompt} message={message} />
    </div>
  );
}
