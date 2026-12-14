export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
  };
  error?: {
    code: string;
    message: string;
    activeRunId?: string;
  };
}

export interface InventorySummaryKpis {
  totalSkusEvaluated: number;
  criticalStockoutRiskCount: number;
  warningReorderNowCount: number;
  healthyStockCount: number;
  overstockCount: number;
  totalRecommendedPurchaseValueVnd: number;
  totalAnnualRevenueVnd?: number;
}

export interface TierBenchmarkStats {
  wmapePct: number;
  portfolioWmapePct: number;
  mae: number;
  rmse: number;
  biasPct: number;
  championWinCount: number;
}

export interface BenchmarkSummary {
  totalSeriesEvaluated: number;
  totalValidationRows: number;
  tierMetrics: {
    tier1SeasonalMovingAverage: TierBenchmarkStats;
    tier2HoltWinters: TierBenchmarkStats;
    tier3LightGbmGlobal: TierBenchmarkStats;
  };
}

export interface AbcXyzItem {
  location_id: string;
  sku_id: string;
  category_id: string;
  category_name: string;
  product_name: string;
  supplier_id: string;
  total_revenue_vnd: number;
  revenue_share_pct: number;
  cumulative_revenue_pct: number;
  abc_class: "A" | "B" | "C";
  mean_daily_demand: number;
  std_daily_demand: number;
  cv_value: number;
  xyz_class: "X" | "Y" | "Z";
  matrix_class: string;
  target_service_level: number;
  z_score: number;
  cutoff_date: string;
}

export interface InventoryPolicyItem {
  location_id: string;
  sku_id: string;
  active_run_id: string;
  category_id: string;
  category_name: string;
  product_name: string;
  supplier_id: string;
  supplier_name: string;
  abc_class: string;
  xyz_class: string;
  matrix_class: string;
  target_service_level: number;
  z_score: number;
  champion_model: string;
  forecast_rmse_error: number;
  lead_time_mean_days: number;
  lead_time_std_days: number;
  review_period_days: number;
  case_pack_size: number;
  min_order_qty: number;
  shelf_life_days: number;
  unit_cost_vnd: number;
  selling_price_vnd: number;
  on_hand_qty: number;
  on_order_qty: number;
  reserved_qty: number;
  inventory_position: number;
  mean_daily_lead_demand: number;
  lead_time_demand_forecast: number;
  sigma_ddlt: number;
  safety_stock: number;
  reorder_point: number;
  order_up_to_level: number;
  raw_shortfall_qty: number;
  recommended_order_qty: number;
  recommended_cases: number;
  estimated_order_value_vnd: number;
  days_of_supply: number;
  stock_alert_status: "CRITICAL" | "WARNING" | "HEALTHY" | "OVERSTOCK";
  is_cold_start: number;
  calculated_at: string;
}

export interface HistoricalSalesPoint {
  date: string;
  actualSales: number;
}

export interface ForecastHorizonPoint {
  detail_id: number;
  run_id: string;
  location_id: string;
  sku_id: string;
  target_date: string;
  champion_model: string;
  tier1_ma_forecast: number;
  tier2_hw_forecast: number;
  ai_forecast_p50: number;
  ai_bound_p10: number;
  ai_bound_p90: number;
  consensus_forecast: number;
  is_overridden: number;
  updated_at: string;
}

export interface SkuBenchmarkMetrics {
  store_id: string;
  sku_id: string;
  tier1_wmape: number;
  tier1_mae: number;
  tier1_rmse: number;
  tier1_bias: number;
  tier2_wmape: number;
  tier2_mae: number;
  tier2_rmse: number;
  tier2_bias: number;
  tier3_wmape: number;
  tier3_mae: number;
  tier3_rmse: number;
  tier3_bias: number;
  champion_model: string;
  champion_wmape: number;
  champion_mae: number;
  champion_rmse: number;
  champion_bias: number;
}

export interface ForecastOverrideLog {
  override_id: string;
  detail_id: number;
  location_id: string;
  sku_id: string;
  target_date: string;
  previous_forecast: number;
  overridden_forecast: number;
  reason_code: string;
  planner_note: string;
  planner_username: string;
  created_at: string;
}

export interface ForecastSeriesPayload {
  locationId: string;
  skuId: string;
  overrideReasonCodes: string[];
  policySnapshot: InventoryPolicyItem;
  skuBenchmark: SkuBenchmarkMetrics | null;
  historicalSeries: HistoricalSalesPoint[];
  forecastHorizon: ForecastHorizonPoint[];
  overrideLogs: ForecastOverrideLog[];
}

export interface PurchaseRequisitionHeader {
  requisition_id: string;
  pr_code: string;
  location_id: string;
  supplier_id: string;
  supplier_name: string;
  run_id: string;
  status: "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  total_skus: number;
  total_units: number;
  total_cases: number;
  total_order_value_vnd: number;
  expected_delivery_date: string;
  created_by: string;
  approved_by: string;
  approval_note: string;
  created_at: string;
  updated_at: string;
}

export interface PurchaseRequisitionLineItem {
  pr_item_id: string;
  requisition_id: string;
  pr_code: string;
  sku_id: string;
  product_name: string;
  current_ip: number;
  safety_stock: number;
  reorder_point: number;
  order_up_to_level: number;
  system_recommended_qty: number;
  planner_final_qty: number;
  case_pack_size: number;
  ordered_cases: number;
  unit_cost_vnd: number;
  line_total_vnd: number;
}

export interface PurchaseRequisitionDetail extends PurchaseRequisitionHeader {
  items: PurchaseRequisitionLineItem[];
}

export interface ForecastRunRecord {
  run_id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  horizon_days: number;
  cutoff_date: string;
  progress_pct: number;
  current_step: string;
  is_active_champion: number;
  benchmark_summary: BenchmarkSummary | null;
  error_message: string | null;
  triggered_by: string;
  started_at: string;
  completed_at: string | null;
}

export interface OverviewKpisPayload {
  inventorySummary: InventorySummaryKpis;
  pendingRequisitionsCount: number;
  benchmarkSummary: BenchmarkSummary;
  topSellingSkus: AbcXyzItem[];
}

export interface PolicyPolicyMetrics {
  stockoutDaysCount: number;
  stockoutEventRatePct: number;
  unitFillRatePct: number;
  lostSalesUnits: number;
  averageDaysOfSupply: number;
  averageDailyInventoryValueVnd: number;
  moqAndCasePackCompliancePct: number;
}

export interface ExperimentEvaluationPayload {
  inventoryPolicyEvaluation: {
    evaluationWindow: {
      startDate: string;
      endDate: string;
      simulationDays: number;
      seriesEvaluated: number;
      totalSkuDays: number;
    };
    naiveRuleOfThumb: PolicyPolicyMetrics;
    stochasticAiRop: PolicyPolicyMetrics;
    comparativeImpact: {
      stockoutRateReductionPct: number;
      lostSalesReductionPct: number;
      fillRateGainPctPts: number;
    };
  };
  fvaEvaluation: {
    validationRows: number;
    aiBaselineWmapePct: number;
    informedHitlOverride: {
      wmapeConsensusPct: number;
      fvaAbsPct: number;
      eventAdjustedPoints: number;
      status: string;
    };
    uncalibratedBiasOverride: {
      wmapeConsensusPct: number;
      fvaAbsPct: number;
      status: string;
    };
  };
}
