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
  Sparkles,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  subtitle: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: "/", label: "Tổng quan KPI", subtitle: "Executive Dashboard", shortcut: "Alt+1", icon: LayoutDashboard },
  { href: "/catalog", label: "Ma trận ABC-XYZ", subtitle: "50 SKUs × 10 Kho", shortcut: "Alt+2", icon: Grid2X2 },
  { href: "/forecasting", label: "Dự báo AI & HITL", subtitle: "Fan Chart & FVA", shortcut: "Alt+3", icon: BarChart3 },
  { href: "/replenishment", label: "Tối ưu Tồn kho", subtitle: "SS · ROP · ROQ", shortcut: "Alt+4", icon: Boxes },
  { href: "/requisitions", label: "Duyệt Đơn nhập", subtitle: "Purchase Orders", shortcut: "Alt+5", icon: ClipboardCheck },
  { href: "/operations", label: "Vận hành Pipeline", subtitle: "Async AI Worker", shortcut: "Alt+6", icon: Activity },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = NAV_ITEMS.find((item) => item.href === pathname) ?? NAV_ITEMS[0];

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
    <div className="min-h-[100dvh] flex flex-col lg:flex-row">
      <aside className="w-full lg:w-[272px] bg-[#0B1120] text-slate-100 shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800/80 relative overflow-hidden">
        <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3.5 bg-gradient-to-b from-indigo-950/40 to-transparent">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25 ring-1 ring-white/15">
            <PackageCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">Retail Demand AI</div>
            <div className="text-[11px] font-medium text-indigo-300/80">Replenishment Platform</div>
          </div>
        </div>

        <nav aria-label="Điều hướng chính" className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md shadow-indigo-950/40 ring-1 ring-white/15"
                    : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 shrink-0 transition-transform duration-200 ${active ? "text-white" : "text-slate-400 group-hover:text-indigo-300"}`} />
                  <span>
                    <span className="block leading-tight">{item.label}</span>
                    <span className={`hidden lg:block text-[10px] mt-0.5 ${active ? "text-indigo-100" : "text-slate-500 group-hover:text-slate-400"}`}>
                      {item.subtitle}
                    </span>
                  </span>
                </span>
                <kbd className={`hidden lg:inline-block rounded-md px-1.5 py-0.5 text-[10px] font-mono border ${
                  active
                    ? "bg-indigo-700/70 text-indigo-100 border-indigo-400/30"
                    : "bg-slate-900/90 text-slate-400 border-slate-700/80"
                }`}>
                  {item.shortcut}
                </kbd>
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto p-4 m-3 rounded-xl bg-slate-900/80 border border-slate-800/90 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-200">Đồ án Tốt nghiệp CNTT</span>
            <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="text-[11px] text-slate-400">913.000 bản ghi · 50 SKUs × 10 Kho</div>
          <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800 text-[11px] text-emerald-400 font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            <span>LightGBM · ETS · Stochastic ROP</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 backdrop-blur-md bg-white/85 border-b border-slate-200/75 px-5 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-600/15">
              {currentNav.label}
            </span>
            <div>
              <div className="text-sm font-bold text-slate-900 tracking-tight">
                Hệ thống Dự báo Nhu cầu Hàng hóa &amp; Tối ưu Kế hoạch Nhập hàng
              </div>
              <div className="text-[11px] text-slate-500">
                Chuỗi thời gian 2024–2026 · Walk-Forward 4 Folds · Đề xuất đặt hàng động (SS, ROP, ROQ)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="hidden md:inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-600 ring-1 ring-slate-200">
              WMAPE 10.25%
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              SQLite WAL &amp; AI Ready
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
