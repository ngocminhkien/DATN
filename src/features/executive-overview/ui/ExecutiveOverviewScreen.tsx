"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { StatusBadge } from "@/shared/components/StatusBadge";
import {
  ExperimentEvaluationPayload,
  InventoryPolicyItem,
  OverviewKpisPayload,
} from "@/shared/types/supplyChain";
import { fetchApi, fetchApiEnvelope } from "@/shared/utils/apiClient";
import { formatCompactVnd, formatNumber } from "@/shared/utils/formatters";
import { BenchmarkComparisonPanel } from "./BenchmarkComparisonPanel";
import { InventoryExperimentCard } from "./InventoryExperimentCard";
import { OverviewKpiCards } from "./OverviewKpiCards";

export function ExecutiveOverviewScreen() {
  const [overview, setOverview] = useState<OverviewKpisPayload | null>(null);
  const [evaluation, setEvaluation] = useState<ExperimentEvaluationPayload | null>(null);
  const [criticalAlerts, setCriticalAlerts] = useState<InventoryPolicyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [kpiData, evalData, alertEnvelope] = await Promise.all([
        fetchApi<OverviewKpisPayload>("/api/v1/overview/kpis"),
        fetchApi<ExperimentEvaluationPayload>("/api/v1/analytics/experiment-evaluation"),
        fetchApiEnvelope<{ items: InventoryPolicyItem[] }>(
          "/api/v1/inventory/replenishment-suggestions?alertStatus=CRITICAL&limit=8"
        ),
      ]);
      setOverview(kpiData);
      setEvaluation(evalData);
      setCriticalAlerts(alertEnvelope.data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu tổng quan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "r") {
        event.preventDefault();
        void loadData();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loadData]);

  return (
    <div data-testid="screen-executive-overview" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Tổng quan Điều hành Chuỗi cung ứng</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi KPI dự báo nhu cầu, thực nghiệm chính sách tồn kho và hiệu quả mô hình 3 tầng
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-xl bg-white ring-1 ring-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm transition-all cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 text-indigo-600 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới (Ctrl+R)</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 ring-1 ring-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {overview && (
        <>
          <OverviewKpiCards
            summary={overview.inventorySummary}
            pendingRequisitionsCount={overview.pendingRequisitionsCount}
            lightGbmWmapePct={overview.benchmarkSummary.tierMetrics.tier3LightGbmGlobal.wmapePct}
          />

          <BenchmarkComparisonPanel benchmark={overview.benchmarkSummary} />

          {evaluation && <InventoryExperimentCard evaluation={evaluation} />}

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div data-testid="overview-critical-alerts" className="surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Cảnh báo Tồn kho Nghiêm trọng (Critical)</h2>
                  <p className="text-xs text-slate-500">Vị thế tồn kho nhỏ hơn Tồn kho an toàn (Safety Stock)</p>
                </div>
                <Link
                  href="/replenishment"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <span>Xem toàn bộ</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">SKU / Cửa hàng</th>
                      <th className="px-3 py-2.5 font-semibold text-right">IP / SS</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Đề xuất nhập</th>
                      <th className="px-5 py-2.5 font-semibold text-right">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {criticalAlerts.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-xs text-slate-500">
                          Không có mã SKU nào ở ngưỡng báo động đỏ (Critical) sau tối ưu ROP/SS.
                        </td>
                      </tr>
                    ) : (
                      criticalAlerts.map((item) => (
                        <tr key={`${item.location_id}-${item.sku_id}`} className="hover:bg-slate-50/80">
                          <td className="px-5 py-3">
                            <Link
                              href={`/forecasting?locationId=${item.location_id}&skuId=${item.sku_id}`}
                              className="font-semibold text-slate-800 hover:text-indigo-600 block"
                            >
                              {item.product_name}
                            </Link>
                            <span className="text-xs font-mono text-slate-500">
                              {item.sku_id} · {item.location_id} ({item.matrix_class})
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right text-slate-700">
                            {formatNumber(item.inventory_position)} / {formatNumber(item.safety_stock)}
                          </td>
                          <td className="px-3 py-3 text-right font-bold text-indigo-700">
                            {formatNumber(item.recommended_order_qty)} sp
                          </td>
                          <td className="px-5 py-3 text-right">
                            <StatusBadge status={item.stock_alert_status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="surface-card overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Top Mặt hàng Bán chạy Theo Doanh thu</h2>
                  <p className="text-xs text-slate-500">Nhóm chủ lực hạng A dẫn đầu đóng góp doanh số toàn chuỗi</p>
                </div>
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <span>Ma trận ABC-XYZ</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Sản phẩm</th>
                      <th className="px-3 py-2.5 font-semibold">Nhóm</th>
                      <th className="px-3 py-2.5 font-semibold text-right">TB/ngày</th>
                      <th className="px-5 py-2.5 font-semibold text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {overview.topSellingSkus.map((sku) => (
                      <tr key={`${sku.location_id}-${sku.sku_id}`} className="hover:bg-slate-50/80">
                        <td className="px-5 py-2.5">
                          <Link
                            href={`/forecasting?locationId=${sku.location_id}&skuId=${sku.sku_id}`}
                            className="font-semibold text-slate-800 hover:text-indigo-600 block"
                          >
                            {sku.product_name}
                          </Link>
                          <div className="text-xs font-mono text-slate-500">
                            {sku.sku_id} · {sku.location_id}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/15">
                            {sku.matrix_class}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-700">
                          {formatNumber(sku.mean_daily_demand, 1)}
                        </td>
                        <td className="px-5 py-2.5 text-right font-bold text-slate-900">
                          {formatCompactVnd(sku.total_revenue_vnd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
