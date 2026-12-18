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

  const maxLevel = Math.max(policySnapshot.order_up_to_level, policySnapshot.inventory_position, 1);
  const ipPct = Math.min(100, (policySnapshot.inventory_position / maxLevel) * 100);
  const ssMarkerPct = Math.min(100, (policySnapshot.safety_stock / maxLevel) * 100);
  const ropMarkerPct = Math.min(100, (policySnapshot.reorder_point / maxLevel) * 100);

  return (
    <div data-testid="model-benchmark-comparison" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="surface-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Hiệu năng 3 Tầng trên SKU đang chọn</h2>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
            Champion: {skuBenchmark?.champion_model ?? policySnapshot.champion_model}
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-3 py-2 font-semibold">Mô hình</th>
              <th className="px-2 py-2 font-semibold text-right">WMAPE</th>
              <th className="px-2 py-2 font-semibold text-right">MAE</th>
              <th className="px-2 py-2 font-semibold text-right">RMSE</th>
              <th className="px-3 py-2 font-semibold text-right">Bias</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {tiers.map((tier) => (
              <tr key={tier.label} className="hover:bg-slate-50/70">
                <td className="px-3 py-2.5 font-semibold text-slate-800">{tier.label}</td>
                <td className="px-2 py-2.5 text-right font-bold text-indigo-700">{(tier.wmape * 100).toFixed(2)}%</td>
                <td className="px-2 py-2.5 text-right text-slate-600">{tier.mae.toFixed(2)}</td>
                <td className="px-2 py-2.5 text-right text-slate-600">{tier.rmse.toFixed(2)}</td>
                <td className="px-3 py-2.5 text-right text-slate-600">{(tier.bias * 100).toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="surface-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Thông số Chính sách Tồn kho (Live ROP/SS)</h2>
          <StatusBadge status={policySnapshot.stock_alert_status} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
            <span>Vị thế tồn kho ({formatNumber(policySnapshot.inventory_position)})</span>
            <span>Ngưỡng SS ({formatNumber(policySnapshot.safety_stock)}) · ROP ({formatNumber(policySnapshot.reorder_point)})</span>
          </div>
          <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                policySnapshot.inventory_position <= policySnapshot.safety_stock
                  ? "bg-rose-500"
                  : policySnapshot.inventory_position <= policySnapshot.reorder_point
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${ipPct}%` }}
            />
            <div className="absolute top-0 bottom-0 w-0.5 bg-rose-700" style={{ left: `${ssMarkerPct}%` }} />
            <div className="absolute top-0 bottom-0 w-0.5 bg-amber-700" style={{ left: `${ropMarkerPct}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs tabular-nums">
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Vị thế tồn kho (IP)</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">{formatNumber(policySnapshot.inventory_position)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Tồn an toàn (SS)</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">{formatNumber(policySnapshot.safety_stock)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Điểm đặt hàng (ROP)</div>
            <div className="mt-1 text-base font-extrabold text-amber-700">{formatNumber(policySnapshot.reorder_point)}</div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Đề xuất nhập (ROQ)</div>
            <div className="mt-1 text-base font-extrabold text-indigo-700">
              {formatNumber(policySnapshot.recommended_order_qty)} ({policySnapshot.recommended_cases} thùng)
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Lead Time TB / Lệch</div>
            <div className="mt-1 text-base font-extrabold text-slate-900">
              {policySnapshot.lead_time_mean_days.toFixed(1)}d / {policySnapshot.lead_time_std_days.toFixed(1)}d
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
            <div className="text-slate-500">Ma trận &amp; Service Level</div>
            <div className="mt-1 text-base font-extrabold text-emerald-700">
              {policySnapshot.matrix_class} ({(policySnapshot.target_service_level * 100).toFixed(0)}%)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
