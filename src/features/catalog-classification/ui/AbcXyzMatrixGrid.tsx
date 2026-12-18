"use client";

import React from "react";

interface AbcXyzMatrixGridProps {
  matrixCounts: Record<string, number>;
  selectedAbc: string;
  selectedXyz: string;
  onSelectCell: (abc: string, xyz: string) => void;
}

const ABC_ROWS: ReadonlyArray<{ code: string; title: string; slBadge: string }> = [
  { code: "A", title: "Nhóm A (80% doanh thu)", slBadge: "SL 99% · Z=2.33" },
  { code: "B", title: "Nhóm B (15% doanh thu)", slBadge: "SL 95% · Z=1.65" },
  { code: "C", title: "Nhóm C (5% doanh thu)", slBadge: "SL 90% · Z=1.28" },
];

const XYZ_COLS: ReadonlyArray<{ code: string; title: string; desc: string }> = [
  { code: "X", title: "X (Ổn định)", desc: "CV <= 0.50" },
  { code: "Y", title: "Y (Biến động vừa)", desc: "0.50 < CV <= 1.00" },
  { code: "Z", title: "Z (Thất thường)", desc: "CV > 1.00" },
];

const CELL_STYLES: Record<string, string> = {
  AX: "bg-gradient-to-br from-emerald-50 to-teal-50/60 border-emerald-200 hover:border-emerald-400 text-emerald-950",
  AY: "bg-gradient-to-br from-sky-50 to-indigo-50/60 border-sky-200 hover:border-sky-400 text-sky-950",
  AZ: "bg-gradient-to-br from-amber-50 to-orange-50/60 border-amber-200 hover:border-amber-400 text-amber-950",
  BX: "bg-emerald-50/60 border-emerald-200/80 hover:border-emerald-400 text-emerald-950",
  BY: "bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-900",
  BZ: "bg-orange-50/80 border-orange-200 hover:border-orange-400 text-orange-950",
  CX: "bg-slate-50/80 border-slate-200 hover:border-slate-400 text-slate-800",
  CY: "bg-slate-50/60 border-slate-200 hover:border-slate-400 text-slate-800",
  CZ: "bg-rose-50/80 border-rose-200 hover:border-rose-400 text-rose-950",
};

export function AbcXyzMatrixGrid({
  matrixCounts,
  selectedAbc,
  selectedXyz,
  onSelectCell,
}: AbcXyzMatrixGridProps) {
  return (
    <div data-testid="abc-xyz-matrix-grid" className="surface-card p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Ma trận Phân loại 9 ô ABC-XYZ</h2>
          <p className="text-xs text-slate-500">Nhấp vào từng ô để lọc danh mục theo Doanh thu (ABC) &amp; Độ biến thiên cầu (XYZ)</p>
        </div>
        {(selectedAbc || selectedXyz) && (
          <button
            type="button"
            onClick={() => onSelectCell("", "")}
            className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            Bỏ lọc ({selectedAbc || "*"}{selectedXyz || "*"})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="hidden md:block" />
        {XYZ_COLS.map((col) => (
          <div key={col.code} className="text-center rounded-xl bg-slate-50 py-2.5 px-3 border border-slate-200/80">
            <div className="text-xs font-bold text-slate-800">{col.title}</div>
            <div className="text-[11px] font-mono text-slate-500 mt-0.5">{col.desc}</div>
          </div>
        ))}

        {ABC_ROWS.map((row) => (
          <React.Fragment key={row.code}>
            <div className="flex flex-col justify-center rounded-xl bg-slate-50 px-3.5 py-3 border border-slate-200/80">
              <span className="text-xs font-bold text-slate-800">{row.title}</span>
              <span className="text-[11px] font-mono text-indigo-600 mt-0.5">{row.slBadge}</span>
            </div>
            {XYZ_COLS.map((col) => {
              const cellKey = `${row.code}${col.code}`;
              const count = matrixCounts[cellKey] ?? 0;
              const isSelected = selectedAbc === row.code && selectedXyz === col.code;
              const style = CELL_STYLES[cellKey] ?? "bg-slate-50 border-slate-200";
              return (
                <button
                  key={cellKey}
                  type="button"
                  onClick={() =>
                    isSelected ? onSelectCell("", "") : onSelectCell(row.code, col.code)
                  }
                  className={`rounded-xl border p-4 text-left transition-all duration-150 cursor-pointer ${style} ${
                    isSelected ? "ring-2 ring-indigo-600 shadow-md -translate-y-0.5" : "hover:shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/70">
                      {cellKey}
                    </span>
                    <span className="text-2xl font-extrabold tabular-nums">{count}</span>
                  </div>
                  <div className="mt-2 text-[11px] opacity-75">cặp SKU-Kho</div>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
