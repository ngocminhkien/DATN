import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable, Dict, Optional

EXECUTOR = ThreadPoolExecutor(max_workers=2)


def submit_async_forecast_job(
    store: Any,
    horizon_days: int,
    cutoff_date: str,
    runtime_parameters: Dict[str, Any],
    triggered_by: str,
    worker_callback: Optional[Callable[[str], Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    active_job = store.get_running_job()
    if active_job is not None:
        raise RuntimeError(active_job["run_id"])

    run_id = str(uuid.uuid4())
    created = store.create_forecast_run(
        run_id=run_id,
        horizon_days=horizon_days,
        cutoff_date=cutoff_date,
        runtime_parameters=runtime_parameters,
        triggered_by=triggered_by,
    )

    def run_background_task() -> None:
        try:
            store.update_forecast_run_progress(run_id, "RUNNING", 20, "LOADING_CLASSIFICATION_AND_FEATURES")
            if worker_callback is not None:
                summary = worker_callback(run_id)
            else:
                active = store.get_active_run()
                summary = active.get("benchmark_summary", {}) if active else {}
            store.update_forecast_run_progress(
                run_id=run_id,
                status="COMPLETED",
                progress_pct=100,
                current_step="COMPLETED",
                benchmark_summary=summary,
                promote_champion=True,
            )
        except Exception as exc:
            store.update_forecast_run_progress(
                run_id=run_id,
                status="FAILED",
                progress_pct=100,
                current_step="FAILED",
                error_message=str(exc),
                promote_champion=False,
            )

    EXECUTOR.submit(run_background_task)
    return created
