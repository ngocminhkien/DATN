"use client";

import React from "react";
import { Award } from "lucide-react";
import { BenchmarkSummary } from "@/shared/types/supplyChain";

interface BenchmarkComparisonPanelProps {
  benchmark: BenchmarkSummary;
}

export function BenchmarkComparisonPanel({ benchmark }: BenchmarkComparisonPanelProps) {
  const rows = [
    { name: "Tier 1: Seasonal Moving Average", barColor: "bg-slate-400", isChampion: false, stats: benchmark.tierMetrics.tier1SeasonalMovingAverage },
    { name: "Tier 2: Holt-Winters Exponential", barColor: "bg-sky-500", isChampion: false, stats: benchmark.tierMetrics.tier2HoltWinters },
    { name: "Tier 3: LightGBM Global ML", barColor: "bg-gradient-to-r from-indigo-600 to-violet-500", isChampion: true, stats: benchmark.tierMetrics.tier3LightGbmGlobal },
  ];

  const maxWmape = Math.max(...rows.map((r) => r.stats.wmapePct), 15);

  return (
    <div className="surface-card overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-slate-50/50">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Đối sánh Mô hình Dự báo 3 Tầng (Walk-Forward)</h2>
          <p className="text-xs text-slate-500">
            Đánh giá trên {benchmark.totalSeriesEvaluated} chuỗi SKU-Kho ({benchmark.totalValidationRows.toLocaleString("vi-VN")} quan sát thực nghiệm)
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
          <Award className="h-3.5 w-3.5" />
          <span>LightGBM thắng 472/500 chuỗi</span>
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
            <tr>
              <th className="px-6 py-3 font-semibold">Mô hình</th>
              <th className="px-4 py-3 font-semibold">WMAPE (%)</th>
              <th className="px-4 py-3 font-semibold text-right">MAE</th>
              <th className="px-4 py-3 font-semibold text-right">RMSE</th>
              <th className="px-4 py-3 font-semibold text-right">Bias (%)</th>
              <th className="px-6 py-3 font-semibold text-right">Số chuỗi thắng</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {rows.map((row) => {
              const barPct = Math.min(100, (row.stats.wmapePct / maxWmape) * 100);
              return (
                <tr
                  key={row.name}
                  className={row.isChampion ? "bg-indigo-50/40 hover:bg-indigo-50/60 transition-colors" : "hover:bg-slate-50/80 transition-colors"}
                >
                  <td className="px-6 py-3.5 font-semibold text-slate-800">
                    <div className="flex items-center gap-2">
                      <span>{row.name}</span>
                      {row.isChampion && (
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Champion
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 w-56">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${row.barColor}`} style={{ width: `${barPct}%` }} />
                      </div>
                      <span className={`font-bold w-14 text-right ${row.isChampion ? "text-indigo-700" : "text-slate-700"}`}>
                        {row.stats.wmapePct.toFixed(2)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right text-slate-600">{row.stats.mae.toFixed(2)}</td>
                  <td className="px-4 py-3.5 text-right text-slate-600">{row.stats.rmse.toFixed(2)}</td>
                  <td className="px-4 py-3.5 text-right text-slate-600">{row.stats.biasPct.toFixed(2)}%</td>
                  <td className="px-6 py-3.5 text-right font-bold text-slate-900">{row.stats.championWinCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
