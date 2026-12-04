import React from 'react';

export const SkeletonBlock: React.FC<{ className?: string }> = ({
  className = 'h-4 w-full',
}) => (
  <div
    aria-hidden="true"
    className={`animate-pulse rounded-md bg-slate-200/70 dark:bg-slate-800/80 ${className}`}
  />
);

export const WorkspaceSkeleton: React.FC = () => (
  <div className="space-y-8" aria-busy="true" aria-label="Loading workspace">
    <div className="space-y-3 border-b border-slate-200 pb-6">
      <SkeletonBlock className="h-3.5 w-44" />
      <SkeletonBlock className="h-8 w-80 max-w-full" />
      <SkeletonBlock className="h-4 w-64 max-w-full" />
    </div>
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
        >
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-7 w-16" />
          <SkeletonBlock className="h-3 w-36" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <SkeletonBlock className="h-5 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <SkeletonBlock className="h-3.5 w-full" />
            <SkeletonBlock className="h-2 w-full" />
          </div>
        ))}
      </div>
      <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <SkeletonBlock className="h-5 w-40" />
        {[0, 1, 2].map((i) => (
          <SkeletonBlock key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  </div>
);
