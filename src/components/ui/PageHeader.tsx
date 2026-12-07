"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  eyebrow?: string;
  icon?: LucideIcon;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  metaBadge?: React.ReactNode;
  hideOnPrint?: boolean;
}

export default function PageHeader({
  eyebrow,
  icon: Icon,
  title,
  description,
  actions,
  metaBadge,
  hideOnPrint = false,
}: PageHeaderProps) {
  return (
    <header
      className={`bg-white rounded-2xl border border-slate-200/90 shadow-soft p-5 sm:p-6 ${
        hideOnPrint ? "print:hidden" : ""
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          {(eyebrow || metaBadge) && (
            <div className="flex flex-wrap items-center gap-2">
              {eyebrow && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-bold tracking-wide uppercase">
                  {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                  <span>{eyebrow}</span>
                </span>
              )}
              {metaBadge}
            </div>
          )}

          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>

          {description && (
            <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {description}
            </div>
          )}
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
