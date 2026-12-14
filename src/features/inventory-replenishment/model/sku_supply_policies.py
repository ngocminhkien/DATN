from typing import Dict, Tuple

SUPPLIER_POLICY_TABLE: Dict[str, Tuple[str, float, float, int, float]] = {
    "SUP-VNM": ("Công ty CP Sữa Việt Nam Vinamilk", 2.0, 0.5, 3, 0.98),
    "SUP-SUNTORY": ("Suntory PepsiCo Việt Nam", 3.5, 0.8, 3, 0.96),
    "SUP-MSN": ("Masan Consumer Goods", 3.0, 0.8, 5, 0.95),
    "SUP-WILMAR": ("Calofic Neptune & Meizan", 5.0, 1.2, 7, 0.93),
    "SUP-UNILEVER": ("Unilever Việt Nam Home & Personal Care", 4.0, 1.0, 7, 0.94),
}

CATEGORY_PACKAGING_POLICY: Dict[str, Tuple[int, int, int]] = {
    "CAT-BEV": (12, 24, 180),
    "CAT-DRY": (10, 20, 365),
    "CAT-HPC": (6, 12, 730),
}

SKU_PACKAGING_OVERRIDES: Dict[str, Tuple[int, int, int]] = {
    "SKU-DRY-001": (30, 30, 270),
    "SKU-DRY-002": (24, 24, 270),
    "SKU-DRY-017": (4, 8, 180),
    "SKU-DRY-018": (4, 8, 180),
    "SKU-BEV-014": (24, 24, 365),
    "SKU-BEV-015": (24, 24, 365),
    "SKU-HPC-001": (4, 8, 730),
    "SKU-HPC-002": (4, 8, 730),
}


def get_supplier_policy(supplier_id: str) -> Dict[str, object]:
    name, lt_mean, lt_std, review_days, reliability = SUPPLIER_POLICY_TABLE.get(
        supplier_id,
        ("Nhà cung cấp chuẩn", 3.5, 0.8, 5, 0.94),
    )
    return {
        "supplier_id": supplier_id,
        "supplier_name": name,
        "lead_time_mean_days": lt_mean,
        "lead_time_std_days": lt_std,
        "review_period_days": review_days,
        "reliability_score": reliability,
    }


def get_sku_packaging_policy(sku_id: str, category_id: str) -> Dict[str, int]:
    if sku_id in SKU_PACKAGING_OVERRIDES:
        pack_size, moq, shelf_life = SKU_PACKAGING_OVERRIDES[sku_id]
    else:
        pack_size, moq, shelf_life = CATEGORY_PACKAGING_POLICY.get(category_id, (6, 12, 365))
    return {
        "case_pack_size": int(pack_size),
        "min_order_qty": int(max(pack_size, moq)),
        "shelf_life_days": int(shelf_life),
    }
