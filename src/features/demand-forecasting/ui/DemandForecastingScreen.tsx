"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { AbcXyzItem, ForecastHorizonPoint, ForecastSeriesPayload } from "@/shared/types/supplyChain";
import { fetchApi } from "@/shared/utils/apiClient";
import { STORE_OPTIONS } from "@/shared/utils/formatters";
import { ForecastFanChart } from "./ForecastFanChart";
import { HitlOverrideEditor } from "./HitlOverrideEditor";
import { ModelBenchmarkCard } from "./ModelBenchmarkCard";

interface CatalogLookupResponse {
  items: AbcXyzItem[];
}

interface TriggerRunResponse {
  runId: string;
  status: string;
}

export function DemandForecastingScreen() {
  const [locationId, setLocationId] = useState<string>("STORE-HCM-01");
  const [skuId, setSkuId] = useState<string>("");
  const [skuOptions, setSkuOptions] = useState<AbcXyzItem[]>([]);
  const [seriesPayload, setSeriesPayload] = useState<ForecastSeriesPayload | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<ForecastHorizonPoint | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [runNotice, setRunNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hitlInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const qLoc = query.get("locationId");
    const qSku = query.get("skuId");
    if (qLoc) setLocationId(qLoc);
    if (qSku) setSkuId(qSku);
  }, []);

  useEffect(() => {
    const loadSkuChoices = async () => {
      try {
        const res = await fetchApi<CatalogLookupResponse>(`/api/v1/catalog/abc-xyz?locationId=${locationId}`);
        setSkuOptions(res.items);
        if (res.items.length > 0 && !res.items.some((i) => i.sku_id === skuId)) {
          setSkuId(res.items[0].sku_id);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Không thể tải danh sách SKU.");
      }
    };
    void loadSkuChoices();
  }, [locationId, skuId]);

  const loadForecastSeries = useCallback(async () => {
    if (!locationId || !skuId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchApi<ForecastSeriesPayload>(
        `/api/v1/forecasts/series?locationId=${encodeURIComponent(locationId)}&skuId=${encodeURIComponent(skuId)}`
      );
      setSeriesPayload(data);
      setSelectedDetail((prev) => {
        if (!prev) return data.forecastHorizon[0] ?? null;
        return data.forecastHorizon.find((pt) => pt.detail_id === prev.detail_id) ?? data.forecastHorizon[0] ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu dự báo SKU.");
    } finally {
      setLoading(false);
    }
  }, [locationId, skuId]);

  useEffect(() => {
    void loadForecastSeries();
  }, [loadForecastSeries]);

  const triggerForecastRun = useCallback(async () => {
    setRunNotice(null);
    setError(null);
    try {
      const result = await fetchApi<TriggerRunResponse>("/api/v1/forecasts/runs", {
        method: "POST",
        body: JSON.stringify({
          horizonDays: 14,
          locationScope: [locationId],
          triggeredBy: "planner_ui",
        }),
      });
      setRunNotice(`Đã kích hoạt phiên chạy AI bất đồng bộ: ${result.runId} (${result.status}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kích hoạt job dự báo.");
    }
  }, [locationId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key === "Enter") {
        event.preventDefault();
        void triggerForecastRun();
      } else if (event.altKey && event.key.toLowerCase() === "e") {
        event.preventDefault();
        hitlInputRef.current?.focus();
        hitlInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerForecastRun]);

  return (
    <div data-testid="screen-demand-forecasting" className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Dự báo Nhu cầu AI &amp; Human-in-the-Loop</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Phân tích chuỗi thời gian 14 ngày, đối sánh 3 tầng mô hình và hiệu chỉnh Consensus
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Chọn cửa hàng"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
          >
            {STORE_OPTIONS.map((store) => (
              <option key={store.id} value={store.id}>
                {store.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Chọn mã SKU"
            value={skuId}
            onChange={(e) => setSkuId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 max-w-xs shadow-sm"
          >
            {skuOptions.map((item) => (
              <option key={item.sku_id} value={item.sku_id}>
                {item.sku_id} - {item.product_name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void triggerForecastRun()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>Chạy AI Dự báo (Ctrl+Enter)</span>
          </button>
        </div>
      </div>

      {runNotice && (
        <div className="rounded-lg bg-indigo-50 border border-indigo-200 px-4 py-3 text-sm text-indigo-800">
          {runNotice}
        </div>
      )}

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading && !seriesPayload && (
        <div className="rounded-xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
          Đang tải chuỗi thời gian dự báo...
        </div>
      )}

      {seriesPayload && (
        <>
          <ModelBenchmarkCard
            skuBenchmark={seriesPayload.skuBenchmark}
            policySnapshot={seriesPayload.policySnapshot}
          />
          <ForecastFanChart
            historical={seriesPayload.historicalSeries}
            horizon={seriesPayload.forecastHorizon}
            selectedDetailId={selectedDetail?.detail_id ?? null}
            onSelectDetail={setSelectedDetail}
          />
          <HitlOverrideEditor
            selectedPoint={selectedDetail}
            reasonCodes={seriesPayload.overrideReasonCodes}
            overrideLogs={seriesPayload.overrideLogs}
            inputRef={hitlInputRef}
            onOverrideSuccess={() => void loadForecastSeries()}
          />
        </>
      )}
    </div>
  );
}
