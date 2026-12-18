"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { ForecastHorizonPoint, ForecastOverrideLog } from "@/shared/types/supplyChain";
import { fetchApi } from "@/shared/utils/apiClient";
import { OVERRIDE_REASON_LABELS, formatNumber } from "@/shared/utils/formatters";

interface OverrideApiResponse {
  detailId: number;
  aiBaselineP50: number;
  newConsensusForecast: number;
  overridePctChange: number;
  guardrailWarning: string | null;
  recalculatedReplenishment: {
    previousRop: number;
    newRop: number;
    previousSafetyStock: number;
    newSafetyStock: number;
    previousRecommendedOrderQty: number;
    newRecommendedOrderQty: number;
    newRecommendedCases: number;
    stockAlertStatus: string;
  };
}

interface HitlOverrideEditorProps {
  selectedPoint: ForecastHorizonPoint | null;
  reasonCodes: string[];
  overrideLogs: ForecastOverrideLog[];
  inputRef: React.RefObject<HTMLInputElement | null>;
  onOverrideSuccess: () => void;
}

export function HitlOverrideEditor({
  selectedPoint,
  reasonCodes,
  overrideLogs,
  inputRef,
  onOverrideSuccess,
}: HitlOverrideEditorProps) {
  const [forecastValue, setForecastValue] = useState<string>("");
  const [reasonCode, setReasonCode] = useState<string>("LOCAL_MARKETING_EVENT");
  const [plannerNote, setPlannerNote] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<OverrideApiResponse | null>(null);

  useEffect(() => {
    if (selectedPoint) {
      setForecastValue(String(selectedPoint.consensus_forecast));
    }
    if (reasonCodes.length > 0 && !reasonCodes.includes(reasonCode)) {
      setReasonCode(reasonCodes[0]);
    }
  }, [selectedPoint, reasonCodes, reasonCode]);

  const numericForecast = Number(forecastValue);
  const baseline = selectedPoint?.ai_forecast_p50 ?? 0;
  const pctDeviation = baseline > 0 && !Number.isNaN(numericForecast)
    ? ((numericForecast - baseline) / baseline) * 100
    : 0;
  const exceedsGuardrail = Math.abs(pctDeviation) > 25;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedPoint || Number.isNaN(numericForecast) || numericForecast < 0) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await fetchApi<OverrideApiResponse>(
        `/api/v1/forecasts/details/${selectedPoint.detail_id}/override`,
        {
          method: "PATCH",
          body: JSON.stringify({
            overriddenForecast: numericForecast,
            reasonCode,
            plannerNote,
            plannerUsername: "planner_linh",
          }),
        }
      );
      setLastResult(result);
      setPlannerNote("");
      onOverrideSuccess();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Lưu điều chỉnh HITL thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetToAi = async () => {
    if (!selectedPoint) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await fetchApi<OverrideApiResponse>(
        `/api/v1/forecasts/details/${selectedPoint.detail_id}/reset`,
        {
          method: "POST",
          body: JSON.stringify({ plannerUsername: "planner_linh" }),
        }
      );
      setLastResult(result);
      setForecastValue(String(result.newConsensusForecast));
      onOverrideSuccess();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Khôi phục AI P50 thất bại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div data-testid="hitl-consensus-editor" className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Chỉnh sửa Consensus Human-in-the-Loop (Alt+E)</h2>
          <p className="text-xs text-slate-500">
            Can thiệp dự báo máy theo sự kiện điểm bán và tự động tính lại ROP / Safety Stock tức thời
          </p>
        </div>
        {selectedPoint && (
          <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
            Ngày đang chọn: {selectedPoint.target_date} (AI P50: {formatNumber(selectedPoint.ai_forecast_p50, 1)})
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Số lượng Consensus mới</label>
          <input
            ref={inputRef}
            type="number"
            step="0.01"
            min="0"
            value={forecastValue}
            onChange={(e) => setForecastValue(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Mã lý do chuẩn (Reason Code)</label>
          <select
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
          >
            {reasonCodes.map((code) => (
              <option key={code} value={code}>
                {OVERRIDE_REASON_LABELS[code] ?? code}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú chuyên viên (Bắt buộc nếu lệch &gt;25%)</label>
          <input
            type="text"
            value={plannerNote}
            onChange={(e) => setPlannerNote(e.target.value)}
            placeholder="Ví dụ: Roadshow cuối tuần"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={submitting || !selectedPoint}
            className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "Đang lưu..." : "Lưu Consensus"}
          </button>
          <button
            type="button"
            disabled={submitting || !selectedPoint || selectedPoint.is_overridden !== 1}
            onClick={() => void handleResetToAi()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            Khôi phục AI
          </button>
        </div>
      </form>

      {exceedsGuardrail && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>
            Cảnh báo sai lệch {pctDeviation.toFixed(1)}% so với AI Baseline P50 (&gt;25%). Vui lòng nhập ghi chú chi tiết để ghi nhận vào FVA Audit Trail.
          </span>
        </div>
      )}

      {submitError && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
          {submitError}
        </div>
      )}

      {lastResult && (
        <div className="flex items-start gap-2.5 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">
              Đã cập nhật Consensus = {formatNumber(lastResult.newConsensusForecast, 1)} (sai lệch {lastResult.overridePctChange.toFixed(1)}%).
            </div>
            <div>
              ROP: {formatNumber(lastResult.recalculatedReplenishment.previousRop)} &rarr;{" "}
              <span className="font-bold">{formatNumber(lastResult.recalculatedReplenishment.newRop)}</span> ·{" "}
              ROQ: {formatNumber(lastResult.recalculatedReplenishment.previousRecommendedOrderQty)} &rarr;{" "}
              <span className="font-bold">{formatNumber(lastResult.recalculatedReplenishment.newRecommendedOrderQty)} sp</span>{" "}
              ({lastResult.recalculatedReplenishment.newRecommendedCases} thùng)
            </div>
          </div>
        </div>
      )}

      {overrideLogs.length > 0 && (
        <div className="border-t border-slate-100 pt-4 space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Nhật ký Điều chỉnh Gần đây (Audit Trail)</h3>
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {overrideLogs.map((log) => (
              <div key={log.override_id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 flex flex-wrap justify-between gap-2 border border-slate-100">
                <div>
                  <span className="font-semibold text-slate-900">{log.target_date}</span> ·{" "}
                  <span>{formatNumber(log.previous_forecast, 1)} &rarr; {formatNumber(log.overridden_forecast, 1)}</span> ·{" "}
                  <span className="text-indigo-700 font-medium">{OVERRIDE_REASON_LABELS[log.reason_code] ?? log.reason_code}</span>
                  {log.planner_note && <span className="text-slate-500"> ({log.planner_note})</span>}
                </div>
                <span className="text-slate-400">{log.planner_username}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
