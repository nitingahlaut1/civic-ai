"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";
import { LoginPrompt, useLoginPrompt } from "./LoginPrompt";
import { CheckCircle, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";

interface VerificationButtonProps {
  issueId: string;
  verifiedCount: number;
  falseCount: number;
  userVerification: { status: string } | null;
  onVerified: () => void;
}

export function VerificationButton({
  issueId,
  verifiedCount,
  falseCount,
  userVerification,
  onVerified,
}: VerificationButtonProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const { isOpen, message, showLoginPrompt, closeLoginPrompt } = useLoginPrompt();

  const handleVerify = async (status: "VERIFIED" | "FALSE") => {
    if (!user) {
      showLoginPrompt("Login to verify this issue");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/issues/${issueId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(data.message);
        onVerified();
      } else {
        toast.error(data.error || "Failed to verify");
      }
    } catch {
      toast.error("Failed to verify");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-slate-400">
        Community Verification
      </h4>

      <div className="flex gap-3">
        {/* Verify as real */}
        <button
          onClick={() => handleVerify("VERIFIED")}
          disabled={loading}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
            userVerification?.status === "VERIFIED"
              ? "bg-emerald-500/20 border-2 border-emerald-500/50 text-emerald-400"
              : "bg-slate-800/50 border border-white/10 text-slate-300 hover:border-emerald-500/30 hover:text-emerald-400"
          }`}
        >
          <CheckCircle className="h-5 w-5" />
          <span>Verify</span>
          <span className="ml-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-xs">
            {verifiedCount}
          </span>
        </button>

        {/* Flag as false */}
        <button
          onClick={() => handleVerify("FALSE")}
          disabled={loading}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
            userVerification?.status === "FALSE"
              ? "bg-red-500/20 border-2 border-red-500/50 text-red-400"
              : "bg-slate-800/50 border border-white/10 text-slate-300 hover:border-red-500/30 hover:text-red-400"
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
          <span>Flag</span>
          <span className="ml-1 px-2 py-0.5 rounded-full bg-red-500/20 text-xs">
            {falseCount}
          </span>
        </button>
      </div>

      <LoginPrompt isOpen={isOpen} onClose={closeLoginPrompt} message={message} />
    </div>
  );
}
