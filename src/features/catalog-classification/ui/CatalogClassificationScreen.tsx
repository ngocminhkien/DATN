"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Layers, Search } from "lucide-react";
import { AbcXyzItem } from "@/shared/types/supplyChain";
import { fetchApi } from "@/shared/utils/apiClient";
import { STORE_OPTIONS, formatCompactVnd, formatNumber } from "@/shared/utils/formatters";
import { AbcXyzMatrixGrid } from "./AbcXyzMatrixGrid";

interface CatalogResponse {
  matrixCounts: Record<string, number>;
  items: AbcXyzItem[];
}

export function CatalogClassificationScreen() {
  const [locationId, setLocationId] = useState<string>("");
  const [abcClass, setAbcClass] = useState<string>("");
  const [xyzClass, setXyzClass] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [matrixCounts, setMatrixCounts] = useState<Record<string, number>>({});
  const [items, setItems] = useState<AbcXyzItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const categoryBreakdown = useMemo(() => {
    const grouped: Record<string, { name: string; count: number; revenue: number }> = {};
    let totalRevenue = 0;
    items.forEach((item) => {
      totalRevenue += item.total_revenue_vnd;
      if (!grouped[item.category_id]) {
        grouped[item.category_id] = { name: item.category_name, count: 0, revenue: 0 };
      }
      grouped[item.category_id].count += 1;
      grouped[item.category_id].revenue += item.total_revenue_vnd;
    });
    return Object.entries(grouped).map(([id, stats]) => ({
      id,
      name: stats.name,
      count: stats.count,
      revenue: stats.revenue,
      sharePct: totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0,
    }));
  }, [items]);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (locationId) params.set("locationId", locationId);
      if (abcClass) params.set("abcClass", abcClass);
      if (xyzClass) params.set("xyzClass", xyzClass);
      if (searchTerm.trim()) params.set("search", searchTerm.trim());

      const data = await fetchApi<CatalogResponse>(`/api/v1/catalog/abc-xyz?${params.toString()}`);
      setMatrixCounts(data.matrixCounts);
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải dữ liệu phân loại ABC-XYZ.");
    } finally {
      setLoading(false);
    }
  }, [locationId, abcClass, xyzClass, searchTerm]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div data-testid="screen-catalog-classification" className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Danh mục &amp; Ma trận ABC-XYZ</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Phân nhóm tự động theo Pareto doanh thu (ABC) và hệ số biến thiên cầu CV (XYZ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Lọc theo cửa hàng"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Tất cả 10 cửa hàng</option>
            {STORE_OPTIONS.map((store) => (
              <option key={store.id} value={store.id}>
                {store.label}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã hoặc tên SKU (Ctrl+F)"
              className="rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-800 w-64 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 ring-1 ring-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {categoryBreakdown.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categoryBreakdown.map((cat) => (
            <div key={cat.id} className="surface-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <Layers className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{cat.name}</span>
                </span>
                <span className="text-slate-500 font-mono">{cat.id}</span>
              </div>
              <div className="flex items-baseline justify-between tabular-nums">
                <span className="text-xl font-extrabold text-indigo-700">{formatCompactVnd(cat.revenue)}</span>
                <span className="text-xs font-semibold text-slate-600">{cat.count} chuỗi ({cat.sharePct.toFixed(1)}%)</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-gradient-to-r from-indigo-600 to-violet-500 rounded-full" style={{ width: `${cat.sharePct}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <AbcXyzMatrixGrid
        matrixCounts={matrixCounts}
        selectedAbc={abcClass}
        selectedXyz={xyzClass}
        onSelectCell={(abc, xyz) => {
          setAbcClass(abc);
          setXyzClass(xyz);
        }}
      />

      <div data-testid="sku-catalog-table" className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="text-sm font-bold text-slate-900">
            Danh sách phân hạng ({loading ? "Đang tải..." : `${items.length} kết quả`})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3 font-semibold">SKU / Sản phẩm</th>
                <th className="px-3 py-3 font-semibold">Cửa hàng</th>
                <th className="px-3 py-3 font-semibold">Nhóm ngành</th>
                <th className="px-3 py-3 font-semibold text-center">Ma trận</th>
                <th className="px-3 py-3 font-semibold text-right">Doanh thu</th>
                <th className="px-3 py-3 font-semibold text-right">Cầu TB/ngày</th>
                <th className="px-3 py-3 font-semibold text-right">CV</th>
                <th className="px-5 py-3 font-semibold text-right">Service Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {items.slice(0, 100).map((item) => (
                <tr key={`${item.location_id}-${item.sku_id}`} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3">
                    <Link
                      href={`/forecasting?locationId=${item.location_id}&skuId=${item.sku_id}`}
                      className="font-semibold text-slate-800 hover:text-indigo-600 block"
                    >
                      {item.product_name}
                    </Link>
                    <span className="text-xs font-mono text-slate-500">{item.sku_id}</span>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-slate-600">{item.location_id}</td>
                  <td className="px-3 py-3 text-slate-600">{item.category_name}</td>
                  <td className="px-3 py-3 text-center">
                    <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 ring-1 ring-indigo-600/15">
                      {item.matrix_class}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-semibold text-slate-800">
                    {formatCompactVnd(item.total_revenue_vnd)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-600">
                    {formatNumber(item.mean_daily_demand, 2)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-600">{item.cv_value.toFixed(3)}</td>
                  <td className="px-5 py-3 text-right font-semibold text-emerald-700">
                    {(item.target_service_level * 100).toFixed(0)}% (Z={item.z_score.toFixed(2)})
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
