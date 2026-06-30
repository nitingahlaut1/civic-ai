"use client";

import { useState } from "react";
import { X, CheckCircle, AlertTriangle, ArrowRight, Sparkles, FileText } from "lucide-react";
import { ImageUpload } from "./ImageUpload";
import toast from "react-hot-toast";

interface ResolveIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  issueId: string;
  onSuccess: () => void;
}

export function ResolveIssueModal({
  isOpen,
  onClose,
  issueId,
  onSuccess,
}: ResolveIssueModalProps) {
  const [resolvedImageUrl, setResolvedImageUrl] = useState<string | null>(null);
  const [resolvedDescription, setResolvedDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ resolved: boolean; reason: string } | null>(null);

  if (!isOpen) return null;

  const handleVerifyAndResolve = async () => {
    if (!resolvedImageUrl) {
      toast.error("Please upload a resolution image first");
      return;
    }

    if (resolvedDescription.trim().length < 10) {
      toast.error("Please provide a fix description (minimum 10 characters)");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const res = await fetch(`/api/issues/${issueId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolvedImageUrl,
          resolvedDescription: resolvedDescription.trim(),
        }),
      });
      const data = await res.json();

      if (data.success) {
        setResult(data.data);
        if (data.data.resolved) {
          toast.success("Issue resolved successfully!");
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 4000);
        } else {
          toast.error("AI validation failed. Please check the details.");
        }
      } else {
        toast.error(data.error || "Verification failed");
      }
    } catch {
      toast.error("Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-slate-850 bg-slate-900/95 backdrop-blur-xl p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          disabled={loading}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-teal-400" />
          AI Resolve Verification
        </h3>
        <p className="text-sm text-slate-400 mb-6">
          Provide details and a resolution image showing that this issue has been resolved. Our AI supervisor will verify the fix.
        </p>

        <div className="space-y-4">
          {/* Image Uploader */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Resolution Photo
            </label>
            <ImageUpload
              imageUrl={resolvedImageUrl}
              onImageUploaded={setResolvedImageUrl}
            />
          </div>

          {/* Description of fix */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <FileText className="h-4 w-4 text-teal-400" />
              Description of the Fix
            </label>
            <textarea
              value={resolvedDescription}
              onChange={(e) => setResolvedDescription(e.target.value)}
              placeholder="e.g. The garbage pile was cleared by the municipal truck, and the spot has been thoroughly cleaned and sanitized."
              rows={3}
              required
              className="w-full px-3 py-2 rounded-xl bg-slate-800/50 border border-white/10 text-white text-sm placeholder:text-slate-500 focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/25 transition-all resize-none"
            />
            <p className="text-[10px] text-slate-500 text-right">
              {resolvedDescription.length}/10 minimum characters
            </p>
          </div>

          {/* AI Outcome message if available */}
          {result && (
            <div
              className={`p-4 rounded-xl border flex gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${
                result.resolved
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : "bg-red-500/10 border-red-500/25 text-red-300"
              }`}
            >
              {result.resolved ? (
                <CheckCircle className="h-5 w-5 text-emerald-400 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {result.resolved ? "AI Confirmed: Resolved!" : "AI Denied: Unresolved"}
                </p>
                <p className="text-xs mt-1 text-slate-300 leading-relaxed">{result.reason}</p>
                {result.resolved && (
                  <p className="text-[10px] text-emerald-400 mt-2 font-medium">
                    Updating issue status to RESOLVED... Closing modal.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-white/5">
            <button
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl border border-white/10 text-slate-300 text-sm font-semibold hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleVerifyAndResolve}
              disabled={loading || !resolvedImageUrl || resolvedDescription.trim().length < 10}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white text-sm font-semibold hover:from-teal-400 hover:to-emerald-400 transition-all shadow-lg shadow-teal-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  AI Evaluating...
                </>
              ) : (
                <>
                  Verify & Mark Resolved
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
