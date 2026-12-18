"use client";

import React from "react";
import { AlertTriangle, ClipboardList, DollarSign, TrendingUp } from "lucide-react";
import { InventorySummaryKpis } from "@/shared/types/supplyChain";
import { formatCompactVnd, formatNumber } from "@/shared/utils/formatters";

interface OverviewKpiCardsProps {
  summary: InventorySummaryKpis;
  pendingRequisitionsCount: number;
  lightGbmWmapePct: number;
}

export function OverviewKpiCards({
  summary,
  pendingRequisitionsCount,
  lightGbmWmapePct,
}: OverviewKpiCardsProps) {
  const cards = [
    {
      label: "Tổng doanh thu lịch sử (50 SKUs)",
      value: formatCompactVnd(summary.totalAnnualRevenueVnd ?? 0),
      subtext: `${formatNumber(summary.totalSkusEvaluated)} cặp SKU-Kho đang theo dõi`,
      tag: "2024–2026",
      icon: TrendingUp,
      accent: "bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-indigo-500/25",
      tagStyle: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/15",
    },
    {
      label: "Giá trị đề xuất nhập hàng",
      value: formatCompactVnd(summary.totalRecommendedPurchaseValueVnd),
      subtext: `${formatNumber(summary.warningReorderNowCount)} cảnh báo cận điểm đặt hàng`,
      tag: "MOQ · Case Pack",
      icon: DollarSign,
      accent: "bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/25",
      tagStyle: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15",
    },
    {
      label: "Mã hàng rủi ro đứt hàng (Critical)",
      value: formatNumber(summary.criticalStockoutRiskCount),
      subtext: `${formatNumber(summary.healthyStockCount)} an toàn · ${formatNumber(summary.overstockCount)} tồn cao`,
      tag: summary.criticalStockoutRiskCount === 0 ? "Kiểm soát tốt" : "Cần xử lý ngay",
      icon: AlertTriangle,
      accent: "bg-gradient-to-br from-rose-500 to-orange-500 text-white shadow-rose-500/25",
      tagStyle: summary.criticalStockoutRiskCount === 0
        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15"
        : "bg-rose-50 text-rose-700 ring-1 ring-rose-600/20",
    },
    {
      label: "Đơn nhập hàng chờ duyệt",
      value: formatNumber(pendingRequisitionsCount),
      subtext: `WMAPE Champion LightGBM: ${lightGbmWmapePct.toFixed(2)}%`,
      tag: "HITL Ready",
      icon: ClipboardList,
      accent: "bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-amber-500/25",
      tagStyle: "bg-amber-50 text-amber-700 ring-1 ring-amber-600/15",
    },
  ];

  return (
    <div data-testid="overview-kpi-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="surface-card p-5 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${card.tagStyle}`}>
                  {card.tag}
                </span>
                <p className="text-xs font-medium text-slate-500 pt-1">{card.label}</p>
              </div>
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-md ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight tabular-nums leading-none">
                {card.value}
              </p>
              <p className="mt-2 text-xs text-slate-500">{card.subtext}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
