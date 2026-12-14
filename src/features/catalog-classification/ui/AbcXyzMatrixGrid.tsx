"use client";

import React from "react";

interface AbcXyzMatrixGridProps {
  matrixCounts: Record<string, number>;
  selectedAbc: string;
  selectedXyz: string;
  onSelectCell: (abc: string, xyz: string) => void;
}

const ABC_ROWS: ReadonlyArray<{ code: string; title: string }> = [
  { code: "A", title: "Nhóm A (80% doanh thu)" },
  { code: "B", title: "Nhóm B (15% doanh thu)" },
  { code: "C", title: "Nhóm C (5% doanh thu)" },
];

const XYZ_COLS: ReadonlyArray<{ code: string; title: string; sl: string }> = [
  { code: "X", title: "X (Ổn định CV <= 0.25)", sl: "99% / 95% / 90%" },
  { code: "Y", title: "Y (Biến động vừa)", sl: "Tùy biến mùa vụ" },
  { code: "Z", title: "Z (Thất thường CV > 0.5)", sl: "Cần Buffer cao" },
];

const CELL_STYLES: Record<string, string> = {
  AX: "bg-emerald-50 border-emerald-200 hover:border-emerald-400 text-emerald-900",
  AY: "bg-sky-50 border-sky-200 hover:border-sky-400 text-sky-900",
  AZ: "bg-amber-50 border-amber-200 hover:border-amber-400 text-amber-900",
  BX: "bg-emerald-50/70 border-emerald-200 hover:border-emerald-400 text-emerald-900",
  BY: "bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-900",
  BZ: "bg-orange-50 border-orange-200 hover:border-orange-400 text-orange-900",
  CX: "bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-800",
  CY: "bg-slate-50 border-slate-200 hover:border-slate-400 text-slate-800",
  CZ: "bg-rose-50 border-rose-200 hover:border-rose-400 text-rose-900",
};

export function AbcXyzMatrixGrid({
  matrixCounts,
  selectedAbc,
  selectedXyz,
  onSelectCell,
}: AbcXyzMatrixGridProps) {
  return (
    <div data-testid="abc-xyz-matrix-grid" className="rounded-xl bg-white border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Ma trận Phân loại 9 ô ABC-XYZ</h2>
          <p className="text-xs text-slate-500">Nhấp vào từng ô để lọc danh mục theo Doanh thu (ABC) &amp; Độ biến thiên cầu (XYZ)</p>
        </div>
        {(selectedAbc || selectedXyz) && (
          <button
            type="button"
            onClick={() => onSelectCell("", "")}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
          >
            Bỏ lọc ma trận ({selectedAbc || "*"}{selectedXyz || "*"})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="hidden md:block" />
        {XYZ_COLS.map((col) => (
          <div key={col.code} className="text-center rounded-lg bg-slate-50 py-2 px-3 border border-slate-100">
            <div className="text-xs font-bold text-slate-800">{col.title}</div>
            <div className="text-[11px] text-slate-500">{col.sl}</div>
          </div>
        ))}

        {ABC_ROWS.map((row) => (
          <React.Fragment key={row.code}>
            <div className="flex items-center rounded-lg bg-slate-50 px-3 py-2 border border-slate-100">
              <span className="text-xs font-bold text-slate-800">{row.title}</span>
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
                  className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${style} ${
                    isSelected ? "ring-2 ring-indigo-600 shadow-sm" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">{cellKey}</span>
                    <span className="text-lg font-extrabold">{count}</span>
                  </div>
                  <div className="mt-1 text-[11px] opacity-80">cặp SKU-Kho</div>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
