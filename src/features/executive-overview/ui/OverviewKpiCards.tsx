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
      icon: TrendingUp,
      accent: "text-indigo-600 bg-indigo-50",
    },
    {
      label: "Giá trị đề xuất nhập hàng",
      value: formatCompactVnd(summary.totalRecommendedPurchaseValueVnd),
      subtext: `${formatNumber(summary.warningReorderNowCount)} cảnh báo cận điểm đặt hàng`,
      icon: DollarSign,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Mã hàng rủi ro đứt hàng (Critical)",
      value: formatNumber(summary.criticalStockoutRiskCount),
      subtext: `${formatNumber(summary.healthyStockCount)} an toàn · ${formatNumber(summary.overstockCount)} tồn cao`,
      icon: AlertTriangle,
      accent: "text-rose-600 bg-rose-50",
    },
    {
      label: "Đơn nhập hàng chờ duyệt",
      value: formatNumber(pendingRequisitionsCount),
      subtext: `WMAPE Champion LightGBM: ${lightGbmWmapePct.toFixed(2)}%`,
      icon: ClipboardList,
      accent: "text-amber-600 bg-amber-50",
    },
  ];

  return (
    <div data-testid="overview-kpi-grid" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl bg-white p-5 border border-slate-200 shadow-sm flex items-start justify-between gap-3"
          >
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className="text-2xl font-bold text-slate-900 tracking-tight">{card.value}</p>
              <p className="text-xs text-slate-500">{card.subtext}</p>
            </div>
            <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${card.accent}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
