"use client";

import React from "react";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { InventoryPolicyItem, SkuBenchmarkMetrics } from "@/shared/types/supplyChain";
import { formatNumber } from "@/shared/utils/formatters";

interface ModelBenchmarkCardProps {
  skuBenchmark: SkuBenchmarkMetrics | null;
  policySnapshot: InventoryPolicyItem;
}

export function ModelBenchmarkCard({ skuBenchmark, policySnapshot }: ModelBenchmarkCardProps) {
  const tiers = skuBenchmark
    ? [
        { label: "Tier 1 (Moving Average)", wmape: skuBenchmark.tier1_wmape, mae: skuBenchmark.tier1_mae, rmse: skuBenchmark.tier1_rmse, bias: skuBenchmark.tier1_bias },
        { label: "Tier 2 (Holt-Winters)", wmape: skuBenchmark.tier2_wmape, mae: skuBenchmark.tier2_mae, rmse: skuBenchmark.tier2_rmse, bias: skuBenchmark.tier2_bias },
        { label: "Tier 3 (LightGBM ML)", wmape: skuBenchmark.tier3_wmape, mae: skuBenchmark.tier3_mae, rmse: skuBenchmark.tier3_rmse, bias: skuBenchmark.tier3_bias },
      ]
    : [];

  return (
    <div data-testid="model-benchmark-comparison" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Hiệu năng 3 Tầng trên SKU đang chọn</h2>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
            Champion: {skuBenchmark?.champion_model ?? policySnapshot.champion_model}
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">Mô hình</th>
              <th className="px-2 py-2 font-medium text-right">WMAPE</th>
              <th className="px-2 py-2 font-medium text-right">MAE</th>
              <th className="px-2 py-2 font-medium text-right">RMSE</th>
              <th className="px-3 py-2 font-medium text-right">Bias</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tiers.map((tier) => (
              <tr key={tier.label}>
                <td className="px-3 py-2 font-medium text-slate-800">{tier.label}</td>
                <td className="px-2 py-2 text-right font-semibold text-indigo-700">{(tier.wmape * 100).toFixed(2)}%</td>
                <td className="px-2 py-2 text-right text-slate-600">{tier.mae.toFixed(2)}</td>
                <td className="px-2 py-2 text-right text-slate-600">{tier.rmse.toFixed(2)}</td>
                <td className="px-3 py-2 text-right text-slate-600">{(tier.bias * 100).toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Thông số Chính sách Tồn kho (Live ROP/SS)</h2>
          <StatusBadge status={policySnapshot.stock_alert_status} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Vị thế tồn kho (IP)</div>
            <div className="mt-1 text-base font-bold text-slate-900">{formatNumber(policySnapshot.inventory_position)}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Tồn an toàn (SS)</div>
            <div className="mt-1 text-base font-bold text-slate-900">{formatNumber(policySnapshot.safety_stock)}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Điểm đặt hàng (ROP)</div>
            <div className="mt-1 text-base font-bold text-amber-700">{formatNumber(policySnapshot.reorder_point)}</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Đề xuất nhập (ROQ)</div>
            <div className="mt-1 text-base font-bold text-indigo-700">
              {formatNumber(policySnapshot.recommended_order_qty)} ({policySnapshot.recommended_cases} thùng)
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Lead Time TB / Lệch</div>
            <div className="mt-1 text-base font-bold text-slate-900">
              {policySnapshot.lead_time_mean_days.toFixed(1)}d / {policySnapshot.lead_time_std_days.toFixed(1)}d
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3 border border-slate-100">
            <div className="text-slate-500">Ma trận &amp; Service Level</div>
            <div className="mt-1 text-base font-bold text-emerald-700">
              {policySnapshot.matrix_class} ({(policySnapshot.target_service_level * 100).toFixed(0)}%)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
