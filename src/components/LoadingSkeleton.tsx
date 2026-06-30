"use client";

export function LoadingSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-white/10 bg-slate-800/50 p-5 animate-pulse"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="h-6 w-20 rounded-full bg-slate-700" />
            <div className="h-4 w-16 rounded bg-slate-700" />
          </div>
          <div className="h-6 w-3/4 rounded bg-slate-700 mb-2" />
          <div className="h-4 w-full rounded bg-slate-700 mb-1" />
          <div className="h-4 w-2/3 rounded bg-slate-700 mb-4" />
          <div className="h-4 w-1/2 rounded bg-slate-700 mb-4" />
          <div className="flex items-center justify-between pt-4 border-t border-white/5">
            <div className="flex items-center gap-2">
              <div className="h-6 w-6 rounded-full bg-slate-700" />
              <div className="h-4 w-20 rounded bg-slate-700" />
            </div>
            <div className="flex items-center gap-3">
              <div className="h-4 w-8 rounded bg-slate-700" />
              <div className="h-4 w-8 rounded bg-slate-700" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function IssueSkeleton() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="h-8 w-2/3 rounded bg-slate-700" />
      <div className="flex gap-4">
        <div className="h-6 w-20 rounded-full bg-slate-700" />
        <div className="h-6 w-32 rounded bg-slate-700" />
      </div>
      <div className="h-64 rounded-2xl bg-slate-700" />
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-slate-700" />
        <div className="h-4 w-full rounded bg-slate-700" />
        <div className="h-4 w-3/4 rounded bg-slate-700" />
      </div>
    </div>
  );
}
