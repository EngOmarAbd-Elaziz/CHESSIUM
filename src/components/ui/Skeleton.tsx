'use client';

import React from 'react';

export function SkeletonLine({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[#C59B43]/15 ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonStudioShell() {
  return (
    <div className="min-h-screen studio-bg p-6 space-y-6" aria-busy="true" aria-label="Loading CHESSIUM">
      <div className="mx-auto max-w-7xl flex items-center justify-between border-b studio-border pb-4">
        <SkeletonLine className="h-8 w-36" />
        <div className="flex gap-2">
          <SkeletonLine className="h-8 w-20" />
          <SkeletonLine className="h-8 w-20" />
          <SkeletonLine className="h-8 w-20" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl border studio-border studio-surface p-5 space-y-3">
            <SkeletonLine className="h-28 w-full rounded-xl" />
            <SkeletonLine className="h-5 w-3/4" />
            <SkeletonLine className="h-3 w-full" />
            <SkeletonLine className="h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
