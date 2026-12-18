"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FilePlus2, Sliders } from "lucide-react";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { InventoryPolicyItem, PurchaseRequisitionHeader } from "@/shared/types/supplyChain";
import { fetchApi, fetchApiEnvelope } from "@/shared/utils/apiClient";
import {
  STORE_OPTIONS,
  formatCompactVnd,
  formatNumber,
  getZScoreForServiceLevel,
} from "@/shared/utils/formatters";

interface SuggestionResponse {
  items: InventoryPolicyItem[];
}

interface GenerateBatchResponse {
  generatedCount: number;
  items: PurchaseRequisitionHeader[];
}

function simulatePolicyWithZ(item: InventoryPolicyItem, simulatedServiceLevelPct: number | null) {
  if (simulatedServiceLevelPct === null) {
    return {
      safetyStock: item.safety_stock,
      reorderPoint: item.reorder_point,
      recommendedQty: item.recommended_order_qty,
      orderValueVnd: item.estimated_order_value_vnd,
    };
  }
  const simZ = getZScoreForServiceLevel(simulatedServiceLevelPct);
  const simSafetyStock = Math.round(simZ * item.sigma_ddlt);
  const simRop = Math.round(item.lead_time_demand_forecast + simSafetyStock);
  const simOrderUpTo = Math.round(
    simRop + item.review_period_days * item.mean_daily_lead_demand
  );
  let simQty = 0;
  if (item.inventory_position <= simRop) {
    const rawShortfall = Math.max(0, simOrderUpTo - item.inventory_position);
    if (rawShortfall > 0) {
      const casePack = Math.max(1, item.case_pack_size);
      const rounded = Math.ceil(rawShortfall / casePack) * casePack;
      simQty = Math.max(rounded, item.min_order_qty);
    }
  }
  return {
    safetyStock: simSafetyStock,
    reorderPoint: simRop,
    recommendedQty: simQty,
    orderValueVnd: simQty * item.unit_cost_vnd,
  };
}

export function InventoryReplenishmentScreen() {
  const [locationId, setLocationId] = useState<string>("");
  const [alertStatus, setAlertStatus] = useState<string>("");
  const [abcClass, setAbcClass] = useState<string>("");
  const [whatIfEnabled, setWhatIfEnabled] = useState<boolean>(false);
  const [whatIfServicePct, setWhatIfServicePct] = useState<number>(95);
  const [items, setItems] = useState<InventoryPolicyItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (locationId) params.set("locationId", locationId);
      if (alertStatus) params.set("alertStatus", alertStatus);
      if (abcClass) params.set("abcClass", abcClass);

      const envelope = await fetchApiEnvelope<SuggestionResponse>(
        `/api/v1/inventory/replenishment-suggestions?${params.toString()}`
      );
      setItems(envelope.data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải bảng đề xuất nhập hàng.");
    } finally {
      setLoading(false);
    }
  }, [locationId, alertStatus, abcClass]);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  const handleGenerateBatch = useCallback(async () => {
    setGenerating(true);
    setBatchMessage(null);
    setError(null);
    try {
      const result = await fetchApi<GenerateBatchResponse>(
        "/api/v1/requisitions/generate?createdBy=planner_ui",
        { method: "POST" }
      );
      setBatchMessage(
        `Đã tổng hợp ${result.generatedCount} đơn đề xuất nhập hàng (Purchase Requisitions) chờ duyệt.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo lô đơn nhập hàng.");
    } finally {
      setGenerating(false);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "g") {
        event.preventDefault();
        void handleGenerateBatch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleGenerateBatch]);

  const simulatedTotals = useMemo(() => {
    const baseTotal = items.reduce((sum, item) => sum + item.estimated_order_value_vnd, 0);
    const activePct = whatIfEnabled ? whatIfServicePct : null;
    const simTotal = items.reduce(
      (sum, item) => sum + simulatePolicyWithZ(item, activePct).orderValueVnd,
      0
    );
    return { baseTotal, simTotal, delta: simTotal - baseTotal };
  }, [items, whatIfEnabled, whatIfServicePct]);

  return (
    <div data-testid="screen-inventory-replenishment" className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Tối ưu Tồn kho &amp; Đề xuất Đặt hàng (SS / ROP / ROQ)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tính toán Safety Stock kết hợp sai số dự báo và biến động Lead Time, làm tròn Case Pack &amp; MOQ
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleGenerateBatch()}
          disabled={generating}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:from-emerald-700 hover:to-teal-700 shadow-sm disabled:opacity-50 cursor-pointer"
        >
          <FilePlus2 className="h-4 w-4" />
          <span>{generating ? "Đang tạo đơn..." : "Tạo Lô Đơn Nhập (Alt+G)"}</span>
        </button>
      </div>

      {batchMessage && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-3">
          <span>{batchMessage}</span>
          <Link href="/requisitions" className="font-semibold underline">
            Mở Duyệt Đơn &rarr;
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div data-testid="service-level-control" className="surface-card p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Lọc cửa hàng"
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
            >
              <option value="">Tất cả 10 cửa hàng</option>
              {STORE_OPTIONS.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc mức cảnh báo"
              value={alertStatus}
              onChange={(e) => setAlertStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="CRITICAL">Báo động đỏ (CRITICAL)</option>
              <option value="WARNING">Cần đặt hàng (WARNING)</option>
              <option value="HEALTHY">An toàn (HEALTHY)</option>
              <option value="OVERSTOCK">Tồn cao (OVERSTOCK)</option>
            </select>

            <select
              aria-label="Lọc hạng ABC"
              value={abcClass}
              onChange={(e) => setAbcClass(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
            >
              <option value="">Tất cả nhóm ABC</option>
              <option value="A">Nhóm A</option>
              <option value="B">Nhóm B</option>
              <option value="C">Nhóm C</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50/90 px-4 py-3 ring-1 ring-slate-200/80">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={whatIfEnabled}
                onChange={(e) => setWhatIfEnabled(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              <Sliders className="h-3.5 w-3.5 text-indigo-600" />
              <span>Mô phỏng What-If Service Level: {whatIfServicePct}% (Z={getZScoreForServiceLevel(whatIfServicePct)})</span>
            </label>
            <input
              aria-label="Thanh trượt Service Level"
              type="range"
              min={90}
              max={99}
              step={1}
              value={whatIfServicePct}
              disabled={!whatIfEnabled}
              onChange={(e) => setWhatIfServicePct(Number(e.target.value))}
              className="w-32 accent-indigo-600"
            />
            <div className="inline-flex items-center gap-1">
              {[90, 95, 98, 99].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={!whatIfEnabled}
                  onClick={() => setWhatIfServicePct(preset)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-mono font-semibold transition-colors cursor-pointer disabled:opacity-40 ${
                    whatIfEnabled && whatIfServicePct === preset
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Vốn nhập: <span className="font-extrabold text-slate-900">{formatCompactVnd(simulatedTotals.simTotal)}</span>
              {whatIfEnabled && (
                <span className={`ml-1.5 font-bold ${simulatedTotals.delta >= 0 ? "text-amber-700" : "text-emerald-700"}`}>
                  ({simulatedTotals.delta >= 0 ? "+" : ""}
                  {formatCompactVnd(simulatedTotals.delta)})
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div data-testid="replenishment-rop-table" className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-sm font-bold text-slate-900">
            Bảng Tham số Tồn kho ({loading ? "Đang tải..." : `${items.length} dòng hiển thị`})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-500 uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 font-semibold">SKU / Cửa hàng</th>
                <th className="px-3 py-3 font-semibold">Nhóm</th>
                <th className="px-3 py-3 font-semibold text-right">IP (Tồn + Đang về)</th>
                <th className="px-3 py-3 font-semibold text-right">Safety Stock</th>
                <th className="px-3 py-3 font-semibold text-right">ROP</th>
                <th className="px-3 py-3 font-semibold text-right">Đề xuất nhập (ROQ)</th>
                <th className="px-3 py-3 font-semibold text-right">Giá trị nhập</th>
                <th className="px-5 py-3 font-semibold text-right">Cảnh báo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {items.map((item) => {
                const sim = simulatePolicyWithZ(item, whatIfEnabled ? whatIfServicePct : null);
                const ratio = Math.min(100, (item.inventory_position / Math.max(sim.reorderPoint * 1.5, 1)) * 100);
                return (
                  <tr key={`${item.location_id}-${item.sku_id}`} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3">
                      <Link
                        href={`/forecasting?locationId=${item.location_id}&skuId=${item.sku_id}`}
                        className="font-semibold text-slate-800 hover:text-indigo-600 block"
                      >
                        {item.product_name}
                      </Link>
                      <span className="text-slate-500 font-mono text-[11px]">
                        {item.sku_id} · {item.location_id} · {item.supplier_name}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 ring-1 ring-indigo-600/15">
                        {item.matrix_class}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <div className="font-semibold text-slate-800">{formatNumber(item.inventory_position)}</div>
                      <div className="mt-1 h-1 w-16 ml-auto rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.inventory_position <= sim.reorderPoint ? "bg-amber-500" : "bg-emerald-500"}`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right text-slate-700">{formatNumber(sim.safetyStock)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-amber-700">{formatNumber(sim.reorderPoint)}</td>
                    <td className="px-3 py-3 text-right font-extrabold text-indigo-700">
                      {formatNumber(sim.recommendedQty)} sp
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-slate-800">
                      {formatCompactVnd(sim.orderValueVnd)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <StatusBadge status={item.stock_alert_status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
