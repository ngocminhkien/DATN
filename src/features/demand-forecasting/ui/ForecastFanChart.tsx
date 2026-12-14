"use client";

import React, { useMemo, useState } from "react";
import { ForecastHorizonPoint, HistoricalSalesPoint } from "@/shared/types/supplyChain";
import { formatNumber } from "@/shared/utils/formatters";

interface ForecastFanChartProps {
  historical: HistoricalSalesPoint[];
  horizon: ForecastHorizonPoint[];
  selectedDetailId: number | null;
  onSelectDetail: (point: ForecastHorizonPoint) => void;
}

export function ForecastFanChart({
  historical,
  horizon,
  selectedDetailId,
  onSelectDetail,
}: ForecastFanChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chartModel = useMemo(() => {
    const histTail = historical.slice(-30);
    const totalPoints = histTail.length + horizon.length;
    if (totalPoints === 0) return null;

    const width = 920;
    const height = 280;
    const padLeft = 48;
    const padRight = 20;
    const padTop = 20;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const allValues: number[] = [
      ...histTail.map((h) => h.actualSales),
      ...horizon.flatMap((f) => [f.ai_bound_p10, f.ai_bound_p90, f.ai_forecast_p50, f.consensus_forecast]),
    ];
    const maxVal = Math.max(...allValues, 10) * 1.12;
    const minVal = 0;

    const xAt = (idx: number) =>
      padLeft + (totalPoints <= 1 ? 0 : (idx / (totalPoints - 1)) * plotW);
    const yAt = (val: number) =>
      padTop + plotH - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

    const histPath = histTail
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${xAt(idx).toFixed(1)} ${yAt(pt.actualSales).toFixed(1)}`)
      .join(" ");

    const fStart = histTail.length;
    const p50Path = horizon
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${xAt(fStart + idx).toFixed(1)} ${yAt(pt.ai_forecast_p50).toFixed(1)}`)
      .join(" ");
    const consensusPath = horizon
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${xAt(fStart + idx).toFixed(1)} ${yAt(pt.consensus_forecast).toFixed(1)}`)
      .join(" ");

    const upperPts = horizon.map((pt, idx) => `${xAt(fStart + idx).toFixed(1)},${yAt(pt.ai_bound_p90).toFixed(1)}`);
    const lowerPts = [...horizon]
      .reverse()
      .map((pt, rIdx) => {
        const origIdx = horizon.length - 1 - rIdx;
        return `${xAt(fStart + origIdx).toFixed(1)},${yAt(pt.ai_bound_p10).toFixed(1)}`;
      });
    const bandPolygon = horizon.length > 0 ? [...upperPts, ...lowerPts].join(" ") : "";

    const cutoffX = histTail.length > 0 ? xAt(histTail.length - 0.5) : padLeft;
    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      val: minVal + t * (maxVal - minVal),
      y: yAt(minVal + t * (maxVal - minVal)),
    }));

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      histTail,
      histPath,
      p50Path,
      consensusPath,
      bandPolygon,
      cutoffX,
      yTicks,
      xAt,
      yAt,
      fStart,
    };
  }, [historical, horizon]);

  const hoveredHorizon =
    hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < horizon.length
      ? horizon[hoveredIndex]
      : null;

  return (
    <div data-testid="forecast-timeseries-chart" className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Biểu đồ Chuỗi thời gian &amp; Fan Chart (P10 – P50 – P90)</h2>
          <p className="text-xs text-slate-500">
            30 ngày thực bán gần nhất và 14 ngày dự báo tương lai kèm dải tin cậy phân vị
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" /> Thực bán
          </span>
          <span className="inline-flex items-center gap-1.5 text-indigo-700">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> AI P50
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Consensus HITL
          </span>
          <span className="inline-flex items-center gap-1.5 text-indigo-500">
            <span className="h-2.5 w-2.5 rounded bg-indigo-100 border border-indigo-300" /> Dải P10–P90
          </span>
        </div>
      </div>

      {chartModel && (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
            className="w-full min-w-[640px] h-auto select-none"
          >
            {chartModel.yTicks.map((tick) => (
              <g key={tick.val.toFixed(2)}>
                <line
                  x1={chartModel.padLeft}
                  x2={chartModel.width - chartModel.padRight}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
                <text
                  x={chartModel.padLeft - 8}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
                >
                  {Math.round(tick.val)}
                </text>
              </g>
            ))}

            <line
              x1={chartModel.cutoffX}
              x2={chartModel.cutoffX}
              y1={chartModel.padTop}
              y2={chartModel.height - chartModel.padBottom}
              stroke="#94a3b8"
              strokeDasharray="4 4"
            />
            <text
              x={chartModel.cutoffX + 6}
              y={chartModel.padTop + 12}
              className="fill-slate-500 text-[10px] font-semibold"
            >
              Mốc cắt dữ liệu
            </text>

            {chartModel.bandPolygon && (
              <polygon points={chartModel.bandPolygon} fill="#6366f1" fillOpacity="0.16" />
            )}

            {chartModel.histPath && (
              <path d={chartModel.histPath} fill="none" stroke="#334155" strokeWidth="2.2" />
            )}

            {chartModel.p50Path && (
              <path d={chartModel.p50Path} fill="none" stroke="#4f46e5" strokeWidth="2.4" />
            )}

            {chartModel.consensusPath && (
              <path
                d={chartModel.consensusPath}
                fill="none"
                stroke="#059669"
                strokeWidth="2.2"
                strokeDasharray="5 3"
              />
            )}

            {horizon.map((pt, idx) => {
              const cx = chartModel.xAt(chartModel.fStart + idx);
              const cy = chartModel.yAt(pt.consensus_forecast);
              const selected = pt.detail_id === selectedDetailId;
              return (
                <g key={pt.detail_id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={selected ? 6 : 4}
                    fill={pt.is_overridden ? "#059669" : "#4f46e5"}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => onSelectDetail(pt)}
                  />
                  {idx % 3 === 0 && (
                    <text
                      x={cx}
                      y={chartModel.height - 12}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {pt.target_date.slice(5)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      {hoveredHorizon && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700 flex flex-wrap gap-4">
          <span className="font-semibold">Ngày: {hoveredHorizon.target_date}</span>
          <span>P10: {formatNumber(hoveredHorizon.ai_bound_p10, 1)}</span>
          <span className="text-indigo-700 font-semibold">AI P50: {formatNumber(hoveredHorizon.ai_forecast_p50, 1)}</span>
          <span className="text-emerald-700 font-semibold">Consensus: {formatNumber(hoveredHorizon.consensus_forecast, 1)}</span>
          <span>P90: {formatNumber(hoveredHorizon.ai_bound_p90, 1)}</span>
        </div>
      )}

      <div className="overflow-x-auto border border-slate-100 rounded-lg">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-3 py-2 font-medium">Ngày dự báo</th>
              <th className="px-3 py-2 font-medium text-right">Tier 1 (MA)</th>
              <th className="px-3 py-2 font-medium text-right">Tier 2 (HW)</th>
              <th className="px-3 py-2 font-medium text-right">AI P50</th>
              <th className="px-3 py-2 font-medium text-right">Khoảng P10–P90</th>
              <th className="px-3 py-2 font-medium text-right">Consensus</th>
              <th className="px-3 py-2 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {horizon.map((pt) => {
              const selected = pt.detail_id === selectedDetailId;
              return (
                <tr key={pt.detail_id} className={selected ? "bg-indigo-50/70" : "hover:bg-slate-50"}>
                  <td className="px-3 py-2 font-medium text-slate-800">{pt.target_date}</td>
                  <td className="px-3 py-2 text-right text-slate-500">{formatNumber(pt.tier1_ma_forecast, 1)}</td>
                  <td className="px-3 py-2 text-right text-slate-500">{formatNumber(pt.tier2_hw_forecast, 1)}</td>
                  <td className="px-3 py-2 text-right font-semibold text-indigo-700">{formatNumber(pt.ai_forecast_p50, 1)}</td>
                  <td className="px-3 py-2 text-right text-slate-500">
                    {formatNumber(pt.ai_bound_p10, 1)} – {formatNumber(pt.ai_bound_p90, 1)}
                  </td>
                  <td className="px-3 py-2 text-right font-bold text-emerald-700">
                    {formatNumber(pt.consensus_forecast, 1)}
                    {pt.is_overridden === 1 && " *"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(pt)}
                      className="rounded px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 cursor-pointer"
                    >
                      {selected ? "Đang chọn" : "Điều chỉnh"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
