"""结构化日志"""
import logging
import sys
import json
from datetime import datetime
from typing import Optional, Dict, Any
import os


class StructuredFormatter(logging.Formatter):
    """结构化日志格式化器（JSON格式）"""
    
    def format(self, record: logging.LogRecord) -> str:
        log_data = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        
        # 添加额外字段
        if hasattr(record, "role_id"):
            log_data["role_id"] = record.role_id
        if hasattr(record, "session_id"):
            log_data["session_id"] = record.session_id
        if hasattr(record, "latency_ms"):
            log_data["latency_ms"] = record.latency_ms
        if hasattr(record, "status_code"):
            log_data["status_code"] = record.status_code
        if hasattr(record, "error"):
            log_data["error"] = record.error
        
        # 异常信息
        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)
        
        return json.dumps(log_data, ensure_ascii=False)


def setup_logger(name: str = "character_chat", level: Optional[str] = None) -> logging.Logger:
    """设置结构化日志"""
    logger = logging.getLogger(name)
    
    if logger.handlers:
        return logger  # 已经配置过
    
    log_level = level or os.getenv("LOG_LEVEL", "INFO")
    logger.setLevel(getattr(logging, log_level.upper(), logging.INFO))
    
    # 控制台处理器
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(StructuredFormatter())
    logger.addHandler(handler)
    
    return logger


def log_request(
    logger: logging.Logger,
    role_id: Optional[int] = None,
    session_id: Optional[int] = None,
    latency_ms: Optional[float] = None,
    status: Optional[str] = None,
    error: Optional[str] = None
):
    """记录请求日志"""
    extra = {}
    if role_id is not None:
        extra["role_id"] = role_id
    if session_id is not None:
        extra["session_id"] = session_id
    if latency_ms is not None:
        extra["latency_ms"] = latency_ms
    if status:
        extra["status_code"] = status
    if error:
        extra["error"] = error
    
    if error:
        logger.error("请求处理失败", extra=extra)
    else:
        logger.info("请求处理成功", extra=extra)


# 全局日志实例
_logger: Optional[logging.Logger] = None


def get_logger() -> logging.Logger:
    """获取日志实例"""
    global _logger
    if _logger is None:
        _logger = setup_logger()
    return _logger
