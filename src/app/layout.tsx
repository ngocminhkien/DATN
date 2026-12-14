import type { Metadata } from "next";
import { AppShell } from "@/shared/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hệ thống Dự báo Nhu cầu & Tối ưu Đặt hàng",
  description: "Nền tảng phân tích chuỗi thời gian bán lẻ, phân loại ABC-XYZ, HITL và tối ưu tồn kho ROP/Safety Stock.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
