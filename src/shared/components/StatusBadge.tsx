"use client";

import React from "react";

interface StatusBadgeProps {
  status: string;
}

const BADGE_STYLES: Record<string, string> = {
  CRITICAL: "bg-rose-50 text-rose-700 border-rose-200",
  WARNING: "bg-amber-50 text-amber-700 border-amber-200",
  HEALTHY: "bg-emerald-50 text-emerald-700 border-emerald-200",
  OVERSTOCK: "bg-violet-50 text-violet-700 border-violet-200",
  PENDING_APPROVAL: "bg-amber-50 text-amber-700 border-amber-200",
  PENDING: "bg-slate-100 text-slate-700 border-slate-200",
  RUNNING: "bg-sky-50 text-sky-700 border-sky-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
  FAILED: "bg-rose-50 text-rose-700 border-rose-200",
  DRAFT: "bg-slate-100 text-slate-600 border-slate-200",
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
  const styleClass = BADGE_STYLES[status] ?? "bg-slate-100 text-slate-700 border-slate-200";
  const label = STATUS_LABELS[status] ?? status;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styleClass}`}>
      {label}
    </span>
  );
}
