"""指标收集：计数、延迟、成功率、token统计"""
from typing import Dict, Any, Optional
from app.llm.client import get_llm_client
import os


class MetricsCollector:
    """指标收集器"""
    
    def __init__(self):
        self.context_turns = int(os.getenv("CONTEXT_TURNS", "10"))
        self.last_role_id: Optional[int] = None
        self.last_truncated: bool = False
        self.last_latency_ms: Optional[float] = None
        self.last_status: Optional[str] = None
    
    def update_request(
        self,
        role_id: Optional[int] = None,
        truncated: bool = False,
        latency_ms: Optional[float] = None,
        status: Optional[str] = None
    ):
        """更新请求指标"""
        if role_id is not None:
            self.last_role_id = role_id
        self.last_truncated = truncated
        if latency_ms is not None:
            self.last_latency_ms = latency_ms
        if status:
            self.last_status = status
    
    def get_metrics(self) -> Dict[str, Any]:
        """获取所有指标"""
        llm_stats = get_llm_client().get_stats()
        
        return {
            "request_count": llm_stats["request_count"],
            "success_count": llm_stats["success_count"],
            "error_count": llm_stats["error_count"],
            "success_rate": round(llm_stats["success_rate"], 4),
            "avg_latency_ms": round(llm_stats["avg_latency_ms"], 2),
            "token_in_total": llm_stats["token_in_total"],
            "token_out_total": llm_stats["token_out_total"]
        }
    
    def get_debug_state(self) -> Dict[str, Any]:
        """获取调试状态"""
        return {
            "current_role_id": self.last_role_id,
            "context_turns": self.context_turns,
            "truncated": self.last_truncated,
            "last_latency_ms": round(self.last_latency_ms, 2) if self.last_latency_ms else None,
            "last_status": self.last_status
        }


# 全局指标收集器实例
_metrics_collector: Optional[MetricsCollector] = None


def get_metrics_collector() -> MetricsCollector:
    """获取指标收集器单例"""
    global _metrics_collector
    if _metrics_collector is None:
        _metrics_collector = MetricsCollector()
    return _metrics_collector
