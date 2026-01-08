"""指标路由"""
from fastapi import APIRouter
from app.observability.metrics import get_metrics_collector
from app.schemas import MetricsResponse

router = APIRouter(prefix="/api/metrics", tags=["metrics"])
metrics = get_metrics_collector()


@router.get("", response_model=MetricsResponse)
def get_metrics():
    """获取指标"""
    return metrics.get_metrics()
