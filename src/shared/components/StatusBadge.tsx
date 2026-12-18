"use client";

import React from "react";

interface StatusBadgeProps {
  status: string;
}

const BADGE_STYLES: Record<string, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  WARNING: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  HEALTHY: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  OVERSTOCK: "bg-violet-50 text-violet-700 ring-1 ring-violet-600/20",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20",
  PENDING: "bg-slate-100 text-slate-700 ring-1 ring-slate-600/15",
  RUNNING: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/20",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20",
  REJECTED: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  FAILED: "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
  DRAFT: "bg-slate-100 text-slate-600 ring-1 ring-slate-500/15",
};

const DOT_STYLES: Record<string, string> = {
  CRITICAL: "bg-rose-500 animate-pulse",
  WARNING: "bg-amber-500",
  HEALTHY: "bg-emerald-500",
  OVERSTOCK: "bg-violet-500",
  PENDING_APPROVAL: "bg-amber-500",
  PENDING: "bg-slate-400",
  RUNNING: "bg-sky-500 animate-pulse",
  COMPLETED: "bg-emerald-500",
  APPROVED: "bg-emerald-500",
  REJECTED: "bg-rose-500",
  FAILED: "bg-rose-500",
  DRAFT: "bg-slate-400",
};

const STATUS_LABELS: Record<string, string> = {
  CRITICAL: "Báo động đỏ",
  WARNING: "Cần đặt hàng",
  HEALTHY: "An toàn",
  OVERSTOCK: "Tồn cao",
  PENDING_APPROVAL: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Từ chối",
  COMPLETED: "Hoàn tất",
  RUNNING: "Đang chạy",
  PENDING: "Chờ xử lý",
  FAILED: "Lỗi",
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const styleClass = BADGE_STYLES[status] ?? "bg-slate-100 text-slate-700 ring-1 ring-slate-500/15";
  const dotClass = DOT_STYLES[status] ?? "bg-slate-400";
  const label = STATUS_LABELS[status] ?? status;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${styleClass}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      <span>{label}</span>
    </span>
  );
}
