"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import ModalDialog from "./ModalDialog";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  tone = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const btnCls =
    tone === "danger"
      ? "bg-rose-600 hover:bg-rose-700 text-white"
      : tone === "warning"
      ? "bg-amber-600 hover:bg-amber-700 text-white"
      : "bg-indigo-600 hover:bg-indigo-700 text-white";

  const iconBoxCls =
    tone === "danger"
      ? "bg-rose-50 text-rose-600 border-rose-100"
      : tone === "warning"
      ? "bg-amber-50 text-amber-600 border-amber-100"
      : "bg-indigo-50 text-indigo-600 border-indigo-100";

  return (
    <ModalDialog
      open={open}
      onClose={onCancel}
      title={title}
      maxWidthClass="max-w-md"
      busy={loading}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl border shrink-0 ${iconBoxCls}`}>
            {tone === "danger" ? (
              <Trash2 className="h-5 w-5" aria-hidden="true" />
            ) : tone === "warning" ? (
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {description}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="gov-btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold shadow-sm transition-colors disabled:opacity-50 ${btnCls}`}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
