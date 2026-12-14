"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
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
          <h1 className="text-xl font-bold text-slate-900">Danh mục &amp; Ma trận ABC-XYZ</h1>
          <p className="text-sm text-slate-500">
            Phân nhóm tự động theo Pareto doanh thu (ABC) và hệ số biến thiên cầu CV (XYZ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Lọc theo cửa hàng"
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="">Tất cả 10 cửa hàng</option>
            {STORE_OPTIONS.map((store) => (
              <option key={store.id} value={store.id}>
                {store.label}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm mã hoặc tên SKU (Ctrl+F)"
              className="rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-800 w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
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

      <div data-testid="sku-catalog-table" className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-900">
            Danh sách phân hạng ({loading ? "Đang tải..." : `${items.length} kết quả`})
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-4 py-3 font-medium">SKU / Sản phẩm</th>
                <th className="px-3 py-3 font-medium">Cửa hàng</th>
                <th className="px-3 py-3 font-medium">Nhóm ngành</th>
                <th className="px-3 py-3 font-medium text-center">Ma trận</th>
                <th className="px-3 py-3 font-medium text-right">Doanh thu</th>
                <th className="px-3 py-3 font-medium text-right">Cầu TB/ngày</th>
                <th className="px-3 py-3 font-medium text-right">CV</th>
                <th className="px-4 py-3 font-medium text-right">Service Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.slice(0, 100).map((item) => (
                <tr key={`${item.location_id}-${item.sku_id}`} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/forecasting?locationId=${item.location_id}&skuId=${item.sku_id}`}
                      className="font-medium text-slate-800 hover:text-indigo-600 block"
                    >
                      {item.product_name}
                    </Link>
                    <span className="text-xs text-slate-500">{item.sku_id}</span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{item.location_id}</td>
                  <td className="px-3 py-2.5 text-slate-600">{item.category_name}</td>
                  <td className="px-3 py-2.5 text-center">
                    <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700">
                      {item.matrix_class}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium text-slate-800">
                    {formatCompactVnd(item.total_revenue_vnd)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600">
                    {formatNumber(item.mean_daily_demand, 2)}
                  </td>
                  <td className="px-3 py-2.5 text-right text-slate-600">{item.cv_value.toFixed(3)}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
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
