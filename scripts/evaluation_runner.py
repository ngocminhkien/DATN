import importlib.util
import json
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))


def load_replenishment_module():
    pkg_dir = ROOT_DIR / "src" / "features" / "inventory-replenishment"
    spec = importlib.util.spec_from_file_location(
        "inventory_replenishment",
        pkg_dir / "__init__.py",
        submodule_search_locations=[str(pkg_dir)],
    )
    module = importlib.util.module_from_spec(spec)
    sys.modules["inventory_replenishment"] = module
    spec.loader.exec_module(module)
    return module


def main():
    replenishment_mod = load_replenishment_module()
    report, output_path = replenishment_mod.run_experiment_evaluation(
        processed_dir=str(ROOT_DIR / "data" / "processed"),
        cutoff_date="2026-10-31",
        simulation_days=30,
    )
    print(f"Saved evaluation report to {output_path}")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
