"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardCheck,
  Grid2X2,
  LayoutDashboard,
  PackageCheck,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: "/", label: "Tổng quan KPI", shortcut: "Alt+1", icon: LayoutDashboard },
  { href: "/catalog", label: "Ma trận ABC-XYZ", shortcut: "Alt+2", icon: Grid2X2 },
  { href: "/forecasting", label: "Dự báo AI & HITL", shortcut: "Alt+3", icon: BarChart3 },
  { href: "/replenishment", label: "Tối ưu Tồn kho", shortcut: "Alt+4", icon: Boxes },
  { href: "/requisitions", label: "Duyệt Đơn nhập", shortcut: "Alt+5", icon: ClipboardCheck },
  { href: "/operations", label: "Vận hành Pipeline", shortcut: "Alt+6", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.metaKey) return;
      const keyMap: Record<string, string> = {
        "1": "/",
        "2": "/catalog",
        "3": "/forecasting",
        "4": "/replenishment",
        "5": "/requisitions",
        "6": "/operations",
      };
      const targetRoute = keyMap[event.key];
      if (targetRoute) {
        event.preventDefault();
        router.push(targetRoute);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 bg-slate-900 text-slate-100 shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
        <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-indigo-500 flex items-center justify-center shadow-sm">
            <PackageCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">Demand Forecasting</div>
            <div className="text-xs text-slate-400">Supply Chain Intelligence</div>
          </div>
        </div>

        <nav aria-label="Điều hướng chính" className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                <kbd className="hidden lg:inline-block rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 border border-slate-700">
                  {item.shortcut}
                </kbd>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300">Đồ án Tốt nghiệp CNTT</div>
          <div>50 SKUs Việt Nam × 10 Kho</div>
          <div className="text-emerald-400 font-medium">LightGBM + Holt-Winters + ROP</div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-base font-semibold text-slate-900">
              Hệ thống Dự báo Nhu cầu Hàng hóa & Tối ưu Kế hoạch Nhập hàng
            </h1>
            <p className="text-xs text-slate-500">
              Dữ liệu bán lẻ 2024–2026 • Kiểm định Walk-Forward 4 Folds • Đề xuất đặt hàng động (SS, ROP, ROQ)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              FastAPI & SQLite WAL Ready
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
