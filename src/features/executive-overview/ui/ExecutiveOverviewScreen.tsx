"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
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
          <h1 className="text-xl font-bold text-slate-900">Tổng quan Điều hành Chuỗi cung ứng</h1>
          <p className="text-sm text-slate-500">
            Theo dõi KPI dự báo nhu cầu, cảnh báo đứt hàng và hiệu quả mô hình 3 tầng
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          <span>Làm mới (Ctrl+R)</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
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
            <div data-testid="overview-critical-alerts" className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Cảnh báo Tồn kho Nghiêm trọng (Critical)</h2>
                  <p className="text-xs text-slate-500">Vị thế tồn kho nhỏ hơn Tồn kho an toàn (Safety Stock)</p>
                </div>
                <Link href="/replenishment" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                  Xem toàn bộ &rarr;
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">SKU / Cửa hàng</th>
                      <th className="px-3 py-2.5 font-medium text-right">IP / SS</th>
                      <th className="px-3 py-2.5 font-medium text-right">Đề xuất nhập</th>
                      <th className="px-4 py-2.5 font-medium text-right">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {criticalAlerts.map((item) => (
                      <tr key={`${item.location_id}-${item.sku_id}`} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <Link
                            href={`/forecasting?locationId=${item.location_id}&skuId=${item.sku_id}`}
                            className="font-medium text-slate-800 hover:text-indigo-600 block"
                          >
                            {item.product_name}
                          </Link>
                          <span className="text-xs text-slate-500">
                            {item.sku_id} · {item.location_id} ({item.matrix_class})
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-700">
                          {formatNumber(item.inventory_position)} / {formatNumber(item.safety_stock)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                          {formatNumber(item.recommended_order_qty)} sp
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <StatusBadge status={item.stock_alert_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Top Mặt hàng Bán chạy Theo Doanh thu</h2>
                  <p className="text-xs text-slate-500">Nhóm chủ lực hạng A dẫn đầu đóng góp doanh số</p>
                </div>
                <Link href="/catalog" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                  Mở Ma trận ABC-XYZ &rarr;
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Sản phẩm</th>
                      <th className="px-3 py-2.5 font-medium">Nhóm</th>
                      <th className="px-3 py-2.5 font-medium text-right">Bình quân/ngày</th>
                      <th className="px-4 py-2.5 font-medium text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.topSellingSkus.map((sku) => (
                      <tr key={`${sku.location_id}-${sku.sku_id}`} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-800">{sku.product_name}</div>
                          <div className="text-xs text-slate-500">
                            {sku.sku_id} · {sku.location_id}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="inline-flex rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                            {sku.matrix_class}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-700">
                          {formatNumber(sku.mean_daily_demand, 1)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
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
