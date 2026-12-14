"use client";

import React from "react";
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
      <div className="xl:col-span-7 rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Thực nghiệm Đối sánh Chính sách Tồn kho ({evaluationWindow.simulationDays} ngày)
            </h2>
            <p className="text-xs text-slate-500">
              Kiểm chứng ghép cặp trên {formatNumber(evaluationWindow.totalSkuDays)} ngày-SKU ({evaluationWindow.startDate} &rarr; {evaluationWindow.endDate})
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
            Giảm {comparativeImpact.stockoutRateReductionPct.toFixed(1)}% đứt hàng
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-100">
              <tr>
                <th className="px-3 py-2.5 font-medium">Chính sách đặt hàng</th>
                <th className="px-3 py-2.5 font-medium text-right">Ngày đứt hàng</th>
                <th className="px-3 py-2.5 font-medium text-right">Tỷ lệ đứt hàng</th>
                <th className="px-3 py-2.5 font-medium text-right">Unit Fill Rate</th>
                <th className="px-3 py-2.5 font-medium text-right">DoS TB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="px-3 py-2.5 font-medium text-slate-700">Đặt hàng cảm tính (SMA-7D)</td>
                <td className="px-3 py-2.5 text-right text-rose-600 font-semibold">{formatNumber(naiveRuleOfThumb.stockoutDaysCount)}</td>
                <td className="px-3 py-2.5 text-right text-rose-600 font-semibold">{naiveRuleOfThumb.stockoutEventRatePct.toFixed(2)}%</td>
                <td className="px-3 py-2.5 text-right text-slate-700">{naiveRuleOfThumb.unitFillRatePct.toFixed(2)}%</td>
                <td className="px-3 py-2.5 text-right text-slate-600">{naiveRuleOfThumb.averageDaysOfSupply.toFixed(2)}d</td>
              </tr>
              <tr className="bg-emerald-50/40">
                <td className="px-3 py-2.5 font-semibold text-indigo-800">AI LightGBM + Stochastic ROP</td>
                <td className="px-3 py-2.5 text-right text-emerald-700 font-bold">{formatNumber(stochasticAiRop.stockoutDaysCount)}</td>
                <td className="px-3 py-2.5 text-right text-emerald-700 font-bold">{stochasticAiRop.stockoutEventRatePct.toFixed(2)}%</td>
                <td className="px-3 py-2.5 text-right text-emerald-700 font-bold">{stochasticAiRop.unitFillRatePct.toFixed(2)}%</td>
                <td className="px-3 py-2.5 text-right font-semibold text-slate-800">{stochasticAiRop.averageDaysOfSupply.toFixed(2)}d</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="xl:col-span-5 rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Đánh giá Giá trị Gia tăng Con người (FVA)</h2>
          <p className="text-xs text-slate-500">
            So sánh trên {formatNumber(fvaEvaluation.validationRows)} điểm kiểm định Walk-Forward
          </p>
        </div>
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 border border-slate-100">
            <span className="font-medium text-slate-700">AI Baseline (LightGBM P50)</span>
            <span className="font-bold text-indigo-700">WMAPE {fvaEvaluation.aiBaselineWmapePct.toFixed(2)}%</span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3.5 py-2.5 border border-emerald-200">
            <span className="font-medium text-emerald-900">
              HITL Điều chỉnh có cơ sở ({formatNumber(fvaEvaluation.informedHitlOverride.eventAdjustedPoints)} điểm)
            </span>
            <span className="font-bold text-emerald-700">
              WMAPE {fvaEvaluation.informedHitlOverride.wmapeConsensusPct.toFixed(2)}% (FVA +{fvaEvaluation.informedHitlOverride.fvaAbsPct.toFixed(2)}%)
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-rose-50 px-3.5 py-2.5 border border-rose-200">
            <span className="font-medium text-rose-900">Điều chỉnh cảm tính thiếu cơ sở (+12%)</span>
            <span className="font-bold text-rose-700">
              WMAPE {fvaEvaluation.uncalibratedBiasOverride.wmapeConsensusPct.toFixed(2)}% (FVA {fvaEvaluation.uncalibratedBiasOverride.fvaAbsPct.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
