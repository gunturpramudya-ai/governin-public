"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`text-center flex flex-col items-center justify-center ${
        compact ? "py-7 px-4" : "py-12 px-6"
      }`}
    >
      <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3 border border-slate-200/80">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="text-sm font-bold text-slate-800">{title}</p>
      {description && (
        <p className="text-xs text-slate-500 max-w-md mt-1 leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3.5 gov-btn-secondary"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SkeletonCardList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Memuat data">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="p-4 rounded-xl border border-slate-200/80 bg-white space-y-2.5 animate-pulse motion-reduce:animate-none"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-4 w-20 bg-slate-100 rounded" />
          </div>
          <div className="h-3.5 w-3/4 bg-slate-200 rounded" />
          <div className="h-3 w-1/2 bg-slate-100 rounded" />
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({
  rows = 4,
  cols = 5,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr
          key={rIdx}
          className="animate-pulse motion-reduce:animate-none"
          aria-hidden="true"
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="py-4 px-4">
              <div
                className={`h-3.5 rounded bg-slate-200/80 ${
                  cIdx === 0 ? "w-40" : cIdx === cols - 1 ? "w-20 ml-auto" : "w-24"
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
