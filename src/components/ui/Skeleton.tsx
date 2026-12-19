import React from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border-subtle bg-surface-card p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-9 w-9 rounded-xl" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-4 h-4 w-28" />
            <Skeleton className="mt-2 h-7 w-36" />
            <Skeleton className="mt-4 h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-border-subtle bg-surface-card p-6 lg:col-span-8">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-2 h-4 w-64" />
          <Skeleton className="mt-6 h-64 w-full rounded-xl" />
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-border-subtle bg-surface-card p-6">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="mx-auto mt-6 h-36 w-56 rounded-t-full" />
          </div>
          <div className="rounded-2xl bg-avelonn-ink p-6">
            <Skeleton className="h-5 w-36 opacity-20" />
            <Skeleton className="mt-3 h-8 w-44 opacity-20" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-surface-card p-6">
        <Skeleton className="h-5 w-44" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3].map((row) => (
            <Skeleton key={row} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
