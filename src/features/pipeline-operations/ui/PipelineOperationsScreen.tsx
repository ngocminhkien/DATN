"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Play, RefreshCw } from "lucide-react";
import { StatusBadge } from "@/shared/components/StatusBadge";
import { ForecastRunRecord } from "@/shared/types/supplyChain";
import { fetchApi } from "@/shared/utils/apiClient";

interface TriggerRunResponse {
  runId: string;
  status: string;
}

interface HealthResponse {
  status: string;
  activeRunId: string | null;
}

export function PipelineOperationsScreen() {
  const [runs, setRuns] = useState<ForecastRunRecord[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [triggering, setTriggering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = useCallback(async () => {
    setError(null);
    try {
      const [list, healthRes] = await Promise.all([
        fetchApi<ForecastRunRecord[]>("/api/v1/forecasts/runs?limit=20"),
        fetchApi<HealthResponse>("/api/v1/health"),
      ]);
      setRuns(list);
      setHealth(healthRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải lịch sử vận hành pipeline.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  const hasActiveRun = runs.some((run) => run.status === "PENDING" || run.status === "RUNNING");

  useEffect(() => {
    if (!hasActiveRun) return;
    const timer = window.setInterval(() => {
      void loadRuns();
    }, 2000);
    return () => window.clearInterval(timer);
  }, [hasActiveRun, loadRuns]);

  const handleTriggerRun = async () => {
    setTriggering(true);
    setError(null);
    try {
      await fetchApi<TriggerRunResponse>("/api/v1/forecasts/runs", {
        method: "POST",
        body: JSON.stringify({
          horizonDays: 14,
          locationScope: [],
          triggeredBy: "operations_console",
        }),
      });
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể kích hoạt phiên chạy pipeline.");
    } finally {
      setTriggering(false);
    }
  };

  const latestRun = runs[0] ?? null;
  const stages = [
    { label: "1. Hàng đợi Job", minPct: 0 },
    { label: "2. Feature Store", minPct: 20 },
    { label: "3. Mô hình 3 Tầng", minPct: 50 },
    { label: "4. Chính sách ROP/SS", minPct: 80 },
    { label: "5. Atomic Promote", minPct: 100 },
  ];

  return (
    <div data-testid="screen-pipeline-operations" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Giám sát Vận hành Pipeline Bất đồng bộ</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo dõi tiến trình huấn luyện AI 3 tầng, tính toán ABC-XYZ và đồng bộ chính sách ROP/SS
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadRuns()}
            className="inline-flex items-center gap-2 rounded-xl bg-white ring-1 ring-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 text-indigo-600 ${hasActiveRun ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            disabled={triggering || hasActiveRun}
            onClick={() => void handleTriggerRun()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white hover:from-indigo-700 hover:to-violet-700 shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            <span>{triggering ? "Đang gửi lệnh..." : "Kích hoạt Pipeline Toàn chuỗi"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="surface-card p-5">
          <div className="text-xs font-medium text-slate-500">Trạng thái Backend FastAPI</div>
          <div className="mt-1.5 text-base font-extrabold text-emerald-700">
            {health?.status === "HEALTHY" ? "Sẵn sàng (SQLite WAL)" : "Đang kiểm tra..."}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono truncate">
            Champion: {health?.activeRunId ?? "seed-run-001"}
          </div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs font-medium text-slate-500">Kho Dữ liệu Chuỗi thời gian</div>
          <div className="mt-1.5 text-base font-extrabold text-slate-900 tabular-nums">913.000 dòng</div>
          <div className="mt-1 text-xs text-slate-500">50 SKUs Việt Nam × 10 Kho</div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs font-medium text-slate-500">Kiểm định Walk-Forward</div>
          <div className="mt-1.5 text-base font-extrabold text-indigo-700 tabular-nums">4 Folds (28.000 điểm)</div>
          <div className="mt-1 text-xs text-slate-500">LightGBM P10 – P50 – P90</div>
        </div>
        <div className="surface-card p-5">
          <div className="text-xs font-medium text-slate-500">Chất lượng &amp; Kiểm thử Tự động</div>
          <div className="mt-1.5 text-base font-extrabold text-slate-900">47+ Pytest &amp; Vibe Guard</div>
          <div className="mt-1 text-xs text-slate-500">Zero-Leakage &amp; Feature-Isolated</div>
        </div>
      </div>

      {latestRun && (
        <div className="surface-card p-5 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800">Luồng xử lý 5 bước Async Pipeline ({latestRun.run_id})</span>
            <span className="font-mono text-indigo-700 font-semibold">{latestRun.progress_pct}%</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {stages.map((stage) => {
              const reached = latestRun.status === "COMPLETED" || latestRun.progress_pct >= stage.minPct;
              return (
                <div
                  key={stage.label}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold border transition-colors ${
                    reached
                      ? "bg-emerald-50/80 border-emerald-200 text-emerald-800"
                      : "bg-slate-50 border-slate-200 text-slate-400"
                  }`}
                >
                  {stage.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div data-testid="async-job-monitor" className="surface-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900">
            Lịch sử Các phiên Chạy Dự báo ({loading ? "Đang tải..." : runs.length})
          </span>
          {hasActiveRun && (
            <span className="text-xs font-semibold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-full">
              Đang tự động polling mỗi 2s...
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 font-medium">Run ID</th>
                <th className="px-3 py-3 font-medium">Mốc cắt</th>
                <th className="px-3 py-3 font-medium">Bước hiện tại</th>
                <th className="px-3 py-3 font-medium">Tiến độ</th>
                <th className="px-3 py-3 font-medium">Người kích hoạt</th>
                <th className="px-4 py-3 font-medium text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {runs.map((run) => (
                <tr key={run.run_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-semibold text-slate-800">{run.run_id}</td>
                  <td className="px-3 py-3 text-slate-600">{run.cutoff_date} ({run.horizon_days}d)</td>
                  <td className="px-3 py-3 text-slate-700">{run.current_step}</td>
                  <td className="px-3 py-3 w-44">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 transition-all"
                          style={{ width: `${run.progress_pct}%` }}
                        />
                      </div>
                      <span className="font-semibold text-slate-700">{run.progress_pct}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{run.triggered_by}</td>
                  <td className="px-4 py-3 text-right">
                    <StatusBadge status={run.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
