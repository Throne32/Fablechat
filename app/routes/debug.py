"""调试路由"""
from fastapi import APIRouter
from app.observability.metrics import get_metrics_collector
from app.schemas import DebugState

router = APIRouter(prefix="/api/debug", tags=["debug"])
metrics = get_metrics_collector()


@router.get("/state", response_model=DebugState)
def get_debug_state():
    """获取调试状态"""
    return metrics.get_debug_state()
