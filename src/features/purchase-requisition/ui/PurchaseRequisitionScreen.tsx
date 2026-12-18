"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, Download, Printer, XCircle } from "lucide-react";
import { StatusBadge } from "@/shared/components/StatusBadge";
import {
  PurchaseRequisitionDetail,
  PurchaseRequisitionHeader,
} from "@/shared/types/supplyChain";
import { fetchApi } from "@/shared/utils/apiClient";
import { formatCompactVnd, formatNumber } from "@/shared/utils/formatters";
import { PrintableRequisitionModal } from "./PrintableRequisitionModal";

function downloadRequisitionCsv(detail: PurchaseRequisitionDetail) {
  const headers = [
    "PR_Code",
    "SKU_ID",
    "Product_Name",
    "Inventory_Position",
    "Safety_Stock",
    "ROP",
    "Recommended_Qty",
    "Ordered_Cases",
    "Unit_Cost_VND",
    "Line_Total_VND",
  ];
  const rows = detail.items.map((item) => [
    detail.pr_code,
    item.sku_id,
    `"${item.product_name.replace(/"/g, '""')}"`,
    item.current_ip,
    item.safety_stock,
    item.reorder_point,
    item.planner_final_qty,
    item.ordered_cases,
    item.unit_cost_vnd,
    item.line_total_vnd,
  ]);
  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${detail.pr_code}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function PurchaseRequisitionScreen() {
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [requisitions, setRequisitions] = useState<PurchaseRequisitionHeader[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<PurchaseRequisitionDetail | null>(null);
  const [approvalNote, setApprovalNote] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [deciding, setDeciding] = useState<boolean>(false);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [draftQtyByItem, setDraftQtyByItem] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async (requisitionId: string) => {
    try {
      const detail = await fetchApi<PurchaseRequisitionDetail>(
        `/api/v1/requisitions/${encodeURIComponent(requisitionId)}`
      );
      setSelectedDetail(detail);
      const nextDrafts: Record<string, string> = {};
      detail.items.forEach((line) => {
        nextDrafts[line.pr_item_id] = String(line.planner_final_qty);
      });
      setDraftQtyByItem(nextDrafts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải chi tiết đơn nhập.");
    }
  }, []);

  const handleUpdateLineQty = async (prItemId: string) => {
    if (!selectedDetail) return;
    const rawVal = Number(draftQtyByItem[prItemId] ?? "");
    if (Number.isNaN(rawVal) || rawVal < 0) return;
    setDeciding(true);
    setError(null);
    try {
      const updated = await fetchApi<PurchaseRequisitionDetail>(
        `/api/v1/requisitions/${encodeURIComponent(selectedDetail.requisition_id)}/items/${encodeURIComponent(prItemId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ plannerFinalQty: Math.round(rawVal) }),
        }
      );
      setSelectedDetail(updated);
      const nextDrafts: Record<string, string> = {};
      updated.items.forEach((line) => {
        nextDrafts[line.pr_item_id] = String(line.planner_final_qty);
      });
      setDraftQtyByItem(nextDrafts);
      const refreshed = await fetchApi<PurchaseRequisitionHeader[]>("/api/v1/requisitions");
      setRequisitions(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật số lượng dòng hàng.");
    } finally {
      setDeciding(false);
    }
  };

  const loadRequisitions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      const list = await fetchApi<PurchaseRequisitionHeader[]>(
        `/api/v1/requisitions?${params.toString()}`
      );
      setRequisitions(list);
      if (list.length > 0) {
        const target =
          selectedDetail && list.some((r) => r.requisition_id === selectedDetail.requisition_id)
            ? selectedDetail.requisition_id
            : list[0].requisition_id;
        await loadDetail(target);
      } else {
        setSelectedDetail(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải danh sách đơn nhập hàng.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, selectedDetail, loadDetail]);

  useEffect(() => {
    void loadRequisitions();
  }, [statusFilter]);

  const handleDecision = useCallback(
    async (action: "APPROVED" | "REJECTED") => {
      if (!selectedDetail) return;
      setDeciding(true);
      setError(null);
      try {
        const updated = await fetchApi<PurchaseRequisitionDetail>(
          `/api/v1/requisitions/${encodeURIComponent(selectedDetail.requisition_id)}/decision`,
          {
            method: "PATCH",
            body: JSON.stringify({
              action,
              approvedBy: "inventory_manager",
              approvalNote: approvalNote || (action === "APPROVED" ? "Đã duyệt theo kế hoạch ROP" : "Từ chối để rà soát thêm"),
            }),
          }
        );
        setSelectedDetail(updated);
        setApprovalNote("");
        const refreshed = await fetchApi<PurchaseRequisitionHeader[]>("/api/v1/requisitions");
        setRequisitions(refreshed);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Cập nhật trạng thái đơn thất bại.");
      } finally {
        setDeciding(false);
      }
    },
    [selectedDetail, approvalNote]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        if (selectedDetail?.status === "PENDING_APPROVAL") {
          void handleDecision("APPROVED");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDecision, selectedDetail]);

  return (
    <div data-testid="screen-purchase-requisition" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Quản lý &amp; Duyệt Đơn Nhập hàng (Purchase Requisitions)</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Kiểm tra chi tiết dòng SKU, điều chỉnh số lượng theo Case Pack, phê duyệt hoặc in/xuất PDF
          </p>
        </div>

        <select
          aria-label="Lọc trạng thái đơn"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-700 shadow-sm"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PENDING_APPROVAL">Chờ duyệt</option>
          <option value="APPROVED">Đã duyệt</option>
          <option value="REJECTED">Từ chối</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div data-testid="requisition-action-bar" className="surface-card p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="text-sm text-slate-700">
          {selectedDetail ? (
            <span>
              Đơn đang chọn: <strong className="text-slate-900">{selectedDetail.pr_code}</strong> · {selectedDetail.supplier_name} ({selectedDetail.location_id})
            </span>
          ) : (
            <span>Chưa chọn đơn đề xuất nào.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="text"
            value={approvalNote}
            onChange={(e) => setApprovalNote(e.target.value)}
            placeholder="Ghi chú phê duyệt / từ chối..."
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-800 w-56"
          />
          <button
            type="button"
            disabled={deciding || !selectedDetail || selectedDetail.status !== "PENDING_APPROVAL"}
            onClick={() => void handleDecision("APPROVED")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
          >
            <Check className="h-4 w-4" />
            <span>Duyệt đơn (Alt+A)</span>
          </button>
          <button
            type="button"
            disabled={deciding || !selectedDetail || selectedDetail.status !== "PENDING_APPROVAL"}
            onClick={() => void handleDecision("REJECTED")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40 cursor-pointer"
          >
            <XCircle className="h-4 w-4" />
            <span>Từ chối</span>
          </button>
          <button
            type="button"
            disabled={!selectedDetail}
            onClick={() => selectedDetail && downloadRequisitionCsv(selectedDetail)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Xuất CSV</span>
          </button>
          <button
            type="button"
            disabled={!selectedDetail}
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>In / Xuất PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div data-testid="purchase-requisition-table" className="xl:col-span-5 surface-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-900 bg-slate-50/50">
            Danh sách Đơn ({loading ? "Đang tải..." : requisitions.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Mã đơn / NCC</th>
                  <th className="px-3 py-2.5 font-medium text-right">Giá trị</th>
                  <th className="px-4 py-2.5 font-medium text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requisitions.map((req) => {
                  const selected = selectedDetail?.requisition_id === req.requisition_id;
                  return (
                    <tr
                      key={req.requisition_id}
                      onClick={() => void loadDetail(req.requisition_id)}
                      className={`cursor-pointer ${selected ? "bg-indigo-50/70" : "hover:bg-slate-50"}`}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{req.pr_code}</div>
                        <div className="text-slate-500">
                          {req.supplier_name} · {req.location_id} ({req.total_skus} SKUs)
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-800">
                        {formatCompactVnd(req.total_order_value_vnd)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <StatusBadge status={req.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-7 surface-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="text-sm font-bold text-slate-900">
              Chi tiết Dòng hàng {selectedDetail ? `(${selectedDetail.pr_code})` : ""}
            </span>
            {selectedDetail && <StatusBadge status={selectedDetail.status} />}
          </div>
          {selectedDetail ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 px-5 py-3.5 bg-slate-50/60 border-b border-slate-100 text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 block">Tổng sản phẩm</span>
                  <span className="font-bold text-slate-900">{formatNumber(selectedDetail.total_units)} sp</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Tổng số thùng</span>
                  <span className="font-bold text-slate-900">{formatNumber(selectedDetail.total_cases)} thùng</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Dự kiến giao</span>
                  <span className="font-bold font-mono text-slate-800">{selectedDetail.expected_delivery_date}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Giá trị đơn hàng</span>
                  <span className="font-extrabold text-indigo-700">{formatCompactVnd(selectedDetail.total_order_value_vnd)}</span>
                </div>
              </div>
              <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">SKU / Sản phẩm</th>
                    <th className="px-3 py-2.5 font-medium text-right">IP / ROP</th>
                    <th className="px-3 py-2.5 font-medium text-right">SL Đặt</th>
                    <th className="px-3 py-2.5 font-medium text-right">Thùng</th>
                    <th className="px-4 py-2.5 font-medium text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedDetail.items.map((line) => (
                    <tr key={line.pr_item_id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-800">{line.product_name}</div>
                        <div className="text-slate-500">{line.sku_id}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-600">
                        {formatNumber(line.current_ip)} / {formatNumber(line.reorder_point)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-indigo-700">
                        {selectedDetail.status === "PENDING_APPROVAL" ? (
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={line.case_pack_size}
                              aria-label={`Số lượng đặt ${line.sku_id}`}
                              value={draftQtyByItem[line.pr_item_id] ?? String(line.planner_final_qty)}
                              onChange={(e) =>
                                setDraftQtyByItem((prev) => ({ ...prev, [line.pr_item_id]: e.target.value }))
                              }
                              className="w-20 rounded border border-slate-300 px-2 py-1 text-right text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              disabled={deciding}
                              onClick={() => void handleUpdateLineQty(line.pr_item_id)}
                              className="rounded bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                            >
                              Lưu
                            </button>
                          </div>
                        ) : (
                          <span>{formatNumber(line.planner_final_qty)} sp</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-600">
                        {line.ordered_cases}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                        {formatCompactVnd(line.line_total_vnd)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">Chọn một đơn để xem chi tiết.</div>
          )}
        </div>
      </div>

      {showPrintModal && selectedDetail && (
        <PrintableRequisitionModal
          detail={selectedDetail}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
}
