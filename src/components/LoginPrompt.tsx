"use client";

import { useState } from "react";
import Link from "next/link";
import { LogIn, X } from "lucide-react";

interface LoginPromptProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export function LoginPrompt({
  isOpen,
  onClose,
  message = "You need to be logged in to perform this action",
}: LoginPromptProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center p-4" style={{ zIndex: 9999 }}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-md rounded-2xl border border-white/10 bg-slate-800/95 backdrop-blur-xl p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400/20 to-emerald-500/20 mb-6">
            <LogIn className="h-8 w-8 text-teal-400" />
          </div>

          <h3 className="text-xl font-bold text-white mb-2">
            Login Required
          </h3>
          <p className="text-sm text-slate-400 mb-8">{message}</p>

          <div className="flex flex-col gap-3">
            <Link
              href="/login"
              className="w-full py-3 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-medium hover:from-teal-400 hover:to-emerald-400 transition-all shadow-lg shadow-teal-500/25 text-center"
              onClick={onClose}
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="w-full py-3 rounded-xl border border-white/10 text-slate-300 font-medium hover:bg-white/5 transition-all text-center"
              onClick={onClose}
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// Hook for managing login prompt state
export function useLoginPrompt() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<string>();

  const showLoginPrompt = (msg?: string) => {
    setMessage(msg);
    setIsOpen(true);
  };

  const closeLoginPrompt = () => {
    setIsOpen(false);
  };

  return { isOpen, message, showLoginPrompt, closeLoginPrompt };
}
