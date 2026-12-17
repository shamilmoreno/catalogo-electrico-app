import React from 'react';

export default function CatalogSkeleton({ count = 8, viewMode = 'grid' }) {
  if (viewMode === 'table') {
    return (
      <div className="bg-white rounded-2xl border border-zinc-200/80 shadow-card overflow-hidden animate-pulse">
        <div className="h-11 bg-zinc-100 border-b border-zinc-200/80" />
        <div className="divide-y divide-zinc-100">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="px-4 py-3.5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-zinc-200/80 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-zinc-200/80 rounded w-1/3" />
                <div className="h-2.5 bg-zinc-100 rounded w-1/2" />
              </div>
              <div className="h-6 w-24 bg-zinc-100 rounded-full hidden sm:block" />
              <div className="h-6 w-16 bg-zinc-200/70 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-2xl border border-zinc-200/80 overflow-hidden shadow-card flex flex-col animate-pulse"
        >
          <div className="h-44 bg-zinc-100 relative p-3 flex items-center justify-center">
            <div className="w-16 h-16 rounded-2xl bg-zinc-200/70" />
            <div className="absolute top-3 left-3 h-5 w-10 rounded-md bg-zinc-200/80" />
          </div>
          <div className="p-4 space-y-3 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-24 rounded-full bg-zinc-200/80" />
              <div className="h-5 w-16 rounded-full bg-zinc-100" />
            </div>
            <div className="space-y-1.5">
              <div className="h-4 w-full rounded bg-zinc-200/80" />
              <div className="h-4 w-3/4 rounded bg-zinc-200/70" />
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="h-3 w-full rounded bg-zinc-100" />
              <div className="h-3 w-5/6 rounded bg-zinc-100" />
            </div>
            <div className="h-8 w-full rounded-lg bg-zinc-100/90 mt-auto" />
            <div className="pt-2.5 border-t border-zinc-100 flex items-center justify-between">
              <div className="h-7 w-24 rounded-lg bg-zinc-200/80" />
              <div className="h-7 w-16 rounded-lg bg-zinc-100" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
