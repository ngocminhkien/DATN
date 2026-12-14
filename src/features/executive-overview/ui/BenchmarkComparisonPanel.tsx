"use client";

import React from "react";
import { BenchmarkSummary } from "@/shared/types/supplyChain";

interface BenchmarkComparisonPanelProps {
  benchmark: BenchmarkSummary;
}

export function BenchmarkComparisonPanel({ benchmark }: BenchmarkComparisonPanelProps) {
  const rows = [
    { name: "Tier 1: Seasonal Moving Average", stats: benchmark.tierMetrics.tier1SeasonalMovingAverage },
    { name: "Tier 2: Holt-Winters Exponential", stats: benchmark.tierMetrics.tier2HoltWinters },
    { name: "Tier 3: LightGBM Global ML", stats: benchmark.tierMetrics.tier3LightGbmGlobal },
  ];

  return (
    <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Đối sánh Mô hình Dự báo 3 Tầng</h2>
          <p className="text-xs text-slate-500">
            Đánh giá Walk-forward trên {benchmark.totalSeriesEvaluated} chuỗi SKU-Kho ({benchmark.totalValidationRows.toLocaleString("vi-VN")} quan sát)
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
            <tr>
              <th className="px-5 py-3 font-medium">Mô hình</th>
              <th className="px-4 py-3 font-medium text-right">WMAPE (%)</th>
              <th className="px-4 py-3 font-medium text-right">MAE</th>
              <th className="px-4 py-3 font-medium text-right">RMSE</th>
              <th className="px-4 py-3 font-medium text-right">Bias (%)</th>
              <th className="px-5 py-3 font-medium text-right">Số chuỗi thắng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.name} className="hover:bg-slate-50/80 transition-colors">
                <td className="px-5 py-3 font-medium text-slate-800">{row.name}</td>
                <td className="px-4 py-3 text-right font-semibold text-indigo-600">{row.stats.wmapePct.toFixed(2)}%</td>
                <td className="px-4 py-3 text-right text-slate-600">{row.stats.mae.toFixed(2)}</td>
                <td className="px-4 py-3 text-right text-slate-600">{row.stats.rmse.toFixed(2)}</td>
                <td className="px-4 py-3 text-right text-slate-600">{row.stats.biasPct.toFixed(2)}%</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-800">{row.stats.championWinCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
