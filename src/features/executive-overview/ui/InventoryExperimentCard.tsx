"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { ExperimentEvaluationPayload } from "@/shared/types/supplyChain";
import { formatNumber } from "@/shared/utils/formatters";

interface InventoryExperimentCardProps {
  evaluation: ExperimentEvaluationPayload;
}

export function InventoryExperimentCard({ evaluation }: InventoryExperimentCardProps) {
  const { inventoryPolicyEvaluation, fvaEvaluation } = evaluation;
  const { naiveRuleOfThumb, stochasticAiRop, comparativeImpact, evaluationWindow } =
    inventoryPolicyEvaluation;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="xl:col-span-7 surface-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Thực nghiệm Đối sánh Chính sách Tồn kho ({evaluationWindow.simulationDays} ngày)
            </h2>
            <p className="text-xs text-slate-500">
              Kiểm chứng ghép cặp trên {formatNumber(evaluationWindow.totalSkuDays)} ngày-SKU ({evaluationWindow.startDate} &rarr; {evaluationWindow.endDate})
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 ring-1 ring-emerald-600/20 px-3 py-1 text-xs font-bold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Giảm {comparativeImpact.stockoutRateReductionPct.toFixed(1)}% đứt hàng</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Chính sách đặt hàng</th>
                <th className="px-3 py-2.5 font-semibold text-right">Ngày đứt hàng</th>
                <th className="px-3 py-2.5 font-semibold text-right">Tỷ lệ đứt hàng</th>
                <th className="px-3 py-2.5 font-semibold text-right">Unit Fill Rate</th>
                <th className="px-3 py-2.5 font-semibold text-right">DoS TB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              <tr>
                <td className="px-3 py-3 font-medium text-slate-700">Đặt hàng cảm tính (SMA-7D)</td>
                <td className="px-3 py-3 text-right text-rose-600 font-semibold">{formatNumber(naiveRuleOfThumb.stockoutDaysCount)}</td>
                <td className="px-3 py-3 text-right text-rose-600 font-semibold">{naiveRuleOfThumb.stockoutEventRatePct.toFixed(2)}%</td>
                <td className="px-3 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${naiveRuleOfThumb.unitFillRatePct}%` }} />
                    </div>
                    <span className="text-slate-700 font-semibold">{naiveRuleOfThumb.unitFillRatePct.toFixed(2)}%</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right text-slate-600">{naiveRuleOfThumb.averageDaysOfSupply.toFixed(2)}d</td>
              </tr>
              <tr className="bg-emerald-50/50">
                <td className="px-3 py-3 font-bold text-indigo-800">AI LightGBM + Stochastic ROP</td>
                <td className="px-3 py-3 text-right text-emerald-700 font-bold">{formatNumber(stochasticAiRop.stockoutDaysCount)}</td>
                <td className="px-3 py-3 text-right text-emerald-700 font-bold">{stochasticAiRop.stockoutEventRatePct.toFixed(2)}%</td>
                <td className="px-3 py-3 text-right">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-16 h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${stochasticAiRop.unitFillRatePct}%` }} />
                    </div>
                    <span className="text-emerald-700 font-bold">{stochasticAiRop.unitFillRatePct.toFixed(2)}%</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-right font-bold text-slate-900">{stochasticAiRop.averageDaysOfSupply.toFixed(2)}d</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-5 surface-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Đánh giá Giá trị Gia tăng Con người (FVA)</h2>
          <p className="text-xs text-slate-500">
            So sánh trên {formatNumber(fvaEvaluation.validationRows)} điểm kiểm định Walk-Forward
          </p>
        </div>
        <div className="space-y-2.5 text-xs tabular-nums">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
            <span className="font-semibold text-slate-700">AI Baseline (LightGBM P50)</span>
            <span className="font-bold text-indigo-700">WMAPE {fvaEvaluation.aiBaselineWmapePct.toFixed(2)}%</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-emerald-50/90 px-4 py-3 ring-1 ring-emerald-500/25">
            <span className="font-semibold text-emerald-950">
              HITL Điều chỉnh có cơ sở ({formatNumber(fvaEvaluation.informedHitlOverride.eventAdjustedPoints)} điểm)
            </span>
            <span className="font-bold text-emerald-700">
              WMAPE {fvaEvaluation.informedHitlOverride.wmapeConsensusPct.toFixed(2)}% (FVA +{fvaEvaluation.informedHitlOverride.fvaAbsPct.toFixed(2)}%)
            </span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-rose-50/90 px-4 py-3 ring-1 ring-rose-500/25">
            <span className="font-semibold text-rose-950">Điều chỉnh cảm tính thiếu cơ sở (+12%)</span>
            <span className="font-bold text-rose-700">
              WMAPE {fvaEvaluation.uncalibratedBiasOverride.wmapeConsensusPct.toFixed(2)}% (FVA {fvaEvaluation.uncalibratedBiasOverride.fvaAbsPct.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
