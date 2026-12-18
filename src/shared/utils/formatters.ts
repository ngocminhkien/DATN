export const STORE_OPTIONS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "STORE-HCM-01", label: "Cửa hàng HCM 01 (Quận 1)" },
  { id: "STORE-HCM-02", label: "Cửa hàng HCM 02 (Quận 7)" },
  { id: "STORE-HCM-03", label: "Cửa hàng HCM 03 (Thủ Đức)" },
  { id: "STORE-HCM-04", label: "Cửa hàng HCM 04 (Bình Thạnh)" },
  { id: "STORE-HCM-05", label: "Cửa hàng HCM 05 (Gò Vấp)" },
  { id: "STORE-HCM-06", label: "Cửa hàng HCM 06 (Tân Bình)" },
  { id: "STORE-HCM-07", label: "Cửa hàng HCM 07 (Quận 3)" },
  { id: "STORE-HCM-08", label: "Cửa hàng HCM 08 (Phú Nhuận)" },
  { id: "STORE-HCM-09", label: "Cửa hàng HCM 09 (Quận 10)" },
  { id: "STORE-HCM-10", label: "Cửa hàng HCM 10 (Tân Phú)" },
];

export const OVERRIDE_REASON_LABELS: Record<string, string> = {
  LOCAL_MARKETING_EVENT: "Sự kiện kích cầu tại điểm bán (Roadshow / Livestream)",
  COMPETITOR_DISRUPTION: "Đối thủ cạnh tranh lân cận đóng cửa / hết hàng",
  WEATHER_ANOMALY: "Thời tiết bất thường (Nắng nóng / Mưa bão)",
  SUPPLIER_PROMO_DEAL: "Nhà cung cấp tung gói khuyến mãi giờ chót",
  STOCKOUT_RECOVERY_FIX: "Bù đắp nhu cầu sau giai đoạn đứt hàng",
  EXECUTIVE_SALES_TARGET: "Điều chỉnh theo chỉ tiêu doanh số Ban giám đốc",
  RESET_TO_AI_BASELINE: "Khôi phục về mức dự báo AI Baseline P50",
};

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactVnd(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)} tỷ đ`;
  }
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)} tr đ`;
  }
  return formatVnd(amount);
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function getZScoreForServiceLevel(serviceLevelPct: number): number {
  if (serviceLevelPct >= 99) return 2.326;
  if (serviceLevelPct >= 98) return 2.054;
  if (serviceLevelPct >= 96) return 1.751;
  if (serviceLevelPct >= 95) return 1.645;
  if (serviceLevelPct >= 92) return 1.405;
  return 1.282;
}
