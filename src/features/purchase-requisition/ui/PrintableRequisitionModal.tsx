"use client";

import React from "react";
import { Printer, X } from "lucide-react";
import { PurchaseRequisitionDetail } from "@/shared/types/supplyChain";
import { formatNumber, formatVnd } from "@/shared/utils/formatters";

interface PrintableRequisitionModalProps {
  detail: PurchaseRequisitionDetail;
  onClose: () => void;
}

export function PrintableRequisitionModal({ detail, onClose }: PrintableRequisitionModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:bg-white print:p-0">
      <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 p-6 space-y-5 print:shadow-none print:border-0 print:max-h-none">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
          <h2 className="text-base font-bold text-slate-900">Xem trước Phiếu Đặt hàng ({detail.pr_code})</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>In / Lưu PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bản xem trước"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 text-sm text-slate-800">
          <div className="text-center space-y-1">
            <div className="text-lg font-bold uppercase text-slate-900">PHIẾU ĐỀ XUẤT NHẬP HÀNG (PURCHASE REQUISITION)</div>
            <div className="text-xs text-slate-500">Mã phiếu: {detail.pr_code} · Trạng thái: {detail.status}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-slate-50 p-4 border border-slate-200 text-xs">
            <div><span className="font-semibold">Nhà cung cấp:</span> {detail.supplier_name} ({detail.supplier_id})</div>
            <div><span className="font-semibold">Kho nhận hàng:</span> {detail.location_id}</div>
            <div><span className="font-semibold">Ngày dự kiến giao:</span> {detail.expected_delivery_date}</div>
            <div><span className="font-semibold">Người lập / Phê duyệt:</span> {detail.created_by} / {detail.approved_by || "Đang chờ"}</div>
          </div>

          <table className="w-full text-left text-xs border border-slate-200">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="px-3 py-2 border-b border-slate-200">SKU</th>
                <th className="px-3 py-2 border-b border-slate-200">Tên sản phẩm</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right">SL Đặt</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right">Số thùng</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right">Đơn giá vốn</th>
                <th className="px-3 py-2 border-b border-slate-200 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {detail.items.map((line) => (
                <tr key={line.pr_item_id}>
                  <td className="px-3 py-2 font-mono">{line.sku_id}</td>
                  <td className="px-3 py-2">{line.product_name}</td>
                  <td className="px-3 py-2 text-right font-semibold">{formatNumber(line.planner_final_qty)}</td>
                  <td className="px-3 py-2 text-right">{line.ordered_cases}</td>
                  <td className="px-3 py-2 text-right">{formatVnd(line.unit_cost_vnd)}</td>
                  <td className="px-3 py-2 text-right font-semibold">{formatVnd(line.line_total_vnd)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-bold">
              <tr>
                <td colSpan={2} className="px-3 py-2.5 text-right">TỔNG CỘNG:</td>
                <td className="px-3 py-2.5 text-right">{formatNumber(detail.total_units)}</td>
                <td className="px-3 py-2.5 text-right">{formatNumber(detail.total_cases)}</td>
                <td className="px-3 py-2.5" />
                <td className="px-3 py-2.5 text-right text-indigo-700">{formatVnd(detail.total_order_value_vnd)}</td>
              </tr>
            </tfoot>
          </table>

          <div className="grid grid-cols-2 gap-8 pt-6 text-center text-xs">
            <div>
              <div className="font-semibold">NHÂN VIÊN LẬP KẾ HOẠCH</div>
              <div className="mt-10 text-slate-500">{detail.created_by}</div>
            </div>
            <div>
              <div className="font-semibold">QUẢN LÝ CHUỖI CUNG ỨNG</div>
              <div className="mt-10 text-slate-500">{detail.approved_by || "(Ký duyệt)"}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
