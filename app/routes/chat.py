"""聊天路由（流式输出）"""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.db import get_db
from app.services.chat_service import get_chat_service
from app.observability.logger import get_logger, log_request
from app.observability.metrics import get_metrics_collector
import time
import json

router = APIRouter(prefix="/api/sessions", tags=["chat"])
logger = get_logger()
metrics = get_metrics_collector()


@router.get("/{session_id}/stream")
async def stream_chat(
    session_id: int,
    message: str = Query(..., min_length=1, max_length=5000),
    db: Session = Depends(get_db)
):
    """
    流式聊天（SSE）
    
    GET /api/sessions/{session_id}/stream?message=...
    """
    start_time = time.time()
    chat_service = get_chat_service()
    
    async def generate():
        try:
            # 获取会话信息（用于日志和指标）
            from app.models import Session as SessionModel
            session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
            if not session:
                yield f"event: error\ndata: {json.dumps({'detail': f'会话 {session_id} 不存在'})}\n\n"
                return
            
            role_id = session.role_id
            
            # 流式生成
            full_text = ""
            final_stats = None
            
            async for text_chunk, stats in chat_service.chat_stream(db, session_id, message):
                if stats is None:
                    # 文本块
                    if text_chunk:
                        full_text += text_chunk
                        yield f"event: token\ndata: {json.dumps({'text': text_chunk}, ensure_ascii=False)}\n\n"
                else:
                    # 最终统计
                    final_stats = stats
                    latency_ms = (time.time() - start_time) * 1000
                    
                    # 更新指标
                    metrics.update_request(
                        role_id=role_id,
                        truncated=stats.get("truncated", False),
                        latency_ms=latency_ms,
                        status=stats.get("status", "success")
                    )
                    
                    # 记录日志
                    log_request(
                        logger,
                        role_id=role_id,
                        session_id=session_id,
                        latency_ms=latency_ms,
                        status=stats.get("status", "success")
                    )
                    
                    # 发送完成事件
                    yield f"event: done\ndata: {json.dumps({'message_id': 'stream_complete', 'stats': final_stats}, ensure_ascii=False)}\n\n"
            
        except Exception as e:
            latency_ms = (time.time() - start_time) * 1000
            error_msg = str(e)
            
            logger.error(f"流式聊天失败: {error_msg}", exc_info=True, extra={
                "session_id": session_id,
                "latency_ms": latency_ms
            })
            
            metrics.update_request(
                latency_ms=latency_ms,
                status="error"
            )
            
            yield f"event: error\ndata: {json.dumps({'detail': error_msg})}\n\n"
    
    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"  # 禁用Nginx缓冲
        }
    )
