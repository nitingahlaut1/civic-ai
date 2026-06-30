"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { LoginPrompt, useLoginPrompt } from "./LoginPrompt";
import { formatDate, getInitials } from "@/utils/helpers";
import { Send, Trash2, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";

interface Comment {
  id: string;
  text: string;
  userId: string;
  issueId: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username: string;
    profileImage: string | null;
  };
}

interface CommentSectionProps {
  issueId: string;
  comments: Comment[];
  onCommentAdded: (comment: Comment) => void;
  onCommentDeleted: (commentId: string) => void;
}

export function CommentSection({
  issueId,
  comments,
  onCommentAdded,
  onCommentDeleted,
}: CommentSectionProps) {
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { isOpen, message, showLoginPrompt, closeLoginPrompt } = useLoginPrompt();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      showLoginPrompt("Login to comment on this issue");
      return;
    }

    if (!text.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/issues/${issueId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();

      if (data.success) {
        onCommentAdded(data.data);
        setText("");
        toast.success("Comment added");
      } else {
        toast.error(data.error || "Failed to add comment");
      }
    } catch {
      toast.error("Failed to add comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    setDeletingId(commentId);
    try {
      const res = await fetch(
        `/api/issues/${issueId}/comments/${commentId}`,
        { method: "DELETE" }
      );
      const data = await res.json();

      if (data.success) {
        onCommentDeleted(commentId);
        toast.success("Comment deleted");
      } else {
        toast.error(data.error || "Failed to delete comment");
      }
    } catch {
      toast.error("Failed to delete comment");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="flex items-center gap-2 text-lg font-semibold text-white">
        <MessageCircle className="h-5 w-5 text-teal-400" />
        Comments
        <span className="text-sm font-normal text-slate-400">
          ({comments.length})
        </span>
      </h3>

      {/* Comment Form */}
      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="flex-1 relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={user ? "Write a comment..." : "Login to comment"}
            rows={2}
            className="w-full px-4 py-3 rounded-xl bg-slate-800/50 border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all resize-none"
            onClick={() => !user && showLoginPrompt("Login to comment on this issue")}
          />
        </div>
        <button
          type="submit"
          disabled={submitting || !text.trim()}
          className="self-end px-4 py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white hover:from-teal-400 hover:to-emerald-400 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-teal-500/25"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Comments List */}
      <div className="space-y-4">
        {comments.length === 0 && (
          <p className="text-center text-sm text-slate-500 py-8">
            No comments yet. Be the first to comment!
          </p>
        )}

        {comments.map((comment) => (
          <div
            key={comment.id}
            className="group flex gap-3 p-4 rounded-xl bg-slate-800/30 border border-white/5 hover:border-white/10 transition-colors"
          >
            {/* Avatar */}
            {comment.user.profileImage ? (
              <img
                src={comment.user.profileImage}
                alt={comment.user.name}
                className="h-8 w-8 rounded-full object-cover flex-shrink-0"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 text-xs font-bold text-white flex-shrink-0">
                {getInitials(comment.user.name)}
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-medium text-white">
                  {comment.user.name}
                </span>
                <span className="text-xs text-slate-500">
                  @{comment.user.username}
                </span>
                <span className="text-xs text-slate-600">•</span>
                <span className="text-xs text-slate-500">
                  {formatDate(comment.createdAt)}
                </span>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap break-words">
                {comment.text}
              </p>
            </div>

            {/* Delete button */}
            {user?.id === comment.userId && (
              <button
                onClick={() => handleDelete(comment.id)}
                disabled={deletingId === comment.id}
                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <LoginPrompt isOpen={isOpen} onClose={closeLoginPrompt} message={message} />
    </div>
  );
}
