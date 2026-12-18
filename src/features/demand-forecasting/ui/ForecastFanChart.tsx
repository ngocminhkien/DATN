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

    const width = 940;
    const height = 300;
    const padLeft = 52;
    const padRight = 24;
    const padTop = 26;
    const padBottom = 36;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const allValues: number[] = [
      ...histTail.map((h) => h.actualSales),
      ...horizon.flatMap((f) => [f.ai_bound_p10, f.ai_bound_p90, f.ai_forecast_p50, f.consensus_forecast]),
    ];
    const maxVal = Math.max(...allValues, 10) * 1.15;
    const minVal = 0;

    const xAt = (idx: number) =>
      padLeft + (totalPoints <= 1 ? 0 : (idx / (totalPoints - 1)) * plotW);
    const yAt = (val: number) =>
      padTop + plotH - ((val - minVal) / (maxVal - minVal || 1)) * plotH;

    const histPath = histTail
      .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${xAt(idx).toFixed(1)} ${yAt(pt.actualSales).toFixed(1)}`)
      .join(" ");
    const baseY = yAt(minVal).toFixed(1);
    const histAreaPath =
      histTail.length > 0
        ? `${histPath} L ${xAt(histTail.length - 1).toFixed(1)} ${baseY} L ${xAt(0).toFixed(1)} ${baseY} Z`
        : "";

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
      histPath,
      histAreaPath,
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
    <div data-testid="forecast-timeseries-chart" className="surface-card p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Biểu đồ Chuỗi thời gian &amp; Fan Chart (P10 – P50 – P90)</h2>
          <p className="text-xs text-slate-500">
            30 ngày thực bán gần nhất và 14 ngày dự báo tương lai kèm dải tin cậy phân vị 80%
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3.5 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-700" /> Thực bán
          </span>
          <span className="inline-flex items-center gap-1.5 text-indigo-700">
            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> AI P50
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Consensus HITL
          </span>
          <span className="inline-flex items-center gap-1.5 text-indigo-600">
            <span className="h-2.5 w-2.5 rounded bg-indigo-100 ring-1 ring-indigo-300" /> Dải P10–P90
          </span>
        </div>
      </div>

      {chartModel && (
        <div className="w-full overflow-x-auto rounded-xl bg-slate-50/40 border border-slate-100 p-2">
          <svg
            viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
            className="w-full min-w-[640px] h-auto select-none"
          >
            <defs>
              <linearGradient id="histAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#334155" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#334155" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="fanBandGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#818cf8" stopOpacity="0.08" />
              </linearGradient>
            </defs>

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
                  x={chartModel.padLeft - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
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
              stroke="#6366f1"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
            <rect
              x={chartModel.cutoffX + 6}
              y={chartModel.padTop - 2}
              width="74"
              height="18"
              rx="6"
              fill="#eef2ff"
            />
            <text
              x={chartModel.cutoffX + 12}
              y={chartModel.padTop + 10}
              className="fill-indigo-700 text-[10px] font-bold"
            >
              Mốc cắt t₀
            </text>

            {chartModel.histAreaPath && (
              <path d={chartModel.histAreaPath} fill="url(#histAreaGrad)" />
            )}

            {chartModel.bandPolygon && (
              <polygon points={chartModel.bandPolygon} fill="url(#fanBandGrad)" />
            )}

            {hoveredIndex !== null && (
              <line
                x1={chartModel.xAt(chartModel.fStart + hoveredIndex)}
                x2={chartModel.xAt(chartModel.fStart + hoveredIndex)}
                y1={chartModel.padTop}
                y2={chartModel.height - chartModel.padBottom}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
            )}

            {chartModel.histPath && (
              <path d={chartModel.histPath} fill="none" stroke="#334155" strokeWidth="2.3" strokeLinejoin="round" />
            )}

            {chartModel.p50Path && (
              <path d={chartModel.p50Path} fill="none" stroke="#4f46e5" strokeWidth="2.5" strokeLinejoin="round" />
            )}

            {chartModel.consensusPath && (
              <path
                d={chartModel.consensusPath}
                fill="none"
                stroke="#059669"
                strokeWidth="2.4"
                strokeDasharray="5 3"
              />
            )}

            {horizon.map((pt, idx) => {
              const cx = chartModel.xAt(chartModel.fStart + idx);
              const cy = chartModel.yAt(pt.consensus_forecast);
              const selected = pt.detail_id === selectedDetailId;
              return (
                <g key={pt.detail_id}>
                  {selected && (
                    <circle cx={cx} cy={cy} r={10} fill="#4f46e5" fillOpacity="0.18" />
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={selected ? 5.5 : 4}
                    fill={pt.is_overridden ? "#059669" : "#4f46e5"}
                    stroke="#ffffff"
                    strokeWidth="1.8"
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => onSelectDetail(pt)}
                  />
                  {idx % 3 === 0 && (
                    <text
                      x={cx}
                      y={chartModel.height - 12}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px] font-mono"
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
        <div className="rounded-xl bg-slate-900 text-slate-100 px-4 py-2.5 text-xs flex flex-wrap gap-5 shadow-md tabular-nums">
          <span className="font-bold text-indigo-300 font-mono">Ngày: {hoveredHorizon.target_date}</span>
          <span>P10: {formatNumber(hoveredHorizon.ai_bound_p10, 1)}</span>
          <span className="text-indigo-300 font-bold">AI P50: {formatNumber(hoveredHorizon.ai_forecast_p50, 1)}</span>
          <span className="text-emerald-300 font-bold">Consensus: {formatNumber(hoveredHorizon.consensus_forecast, 1)}</span>
          <span>P90: {formatNumber(hoveredHorizon.ai_bound_p90, 1)}</span>
        </div>
      )}

      <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Ngày dự báo</th>
              <th className="px-3 py-2.5 font-semibold text-right">Tier 1 (MA)</th>
              <th className="px-3 py-2.5 font-semibold text-right">Tier 2 (HW)</th>
              <th className="px-3 py-2.5 font-semibold text-right">AI P50</th>
              <th className="px-3 py-2.5 font-semibold text-right">Khoảng P10–P90</th>
              <th className="px-3 py-2.5 font-semibold text-right">Consensus</th>
              <th className="px-4 py-2.5 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {horizon.map((pt) => {
              const selected = pt.detail_id === selectedDetailId;
              return (
                <tr key={pt.detail_id} className={selected ? "bg-indigo-50/75" : "hover:bg-slate-50/80"}>
                  <td className="px-4 py-2 font-mono font-semibold text-slate-800">{pt.target_date}</td>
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
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectDetail(pt)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                        selected
                          ? "bg-indigo-600 text-white"
                          : "text-indigo-600 hover:bg-indigo-100"
                      }`}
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
