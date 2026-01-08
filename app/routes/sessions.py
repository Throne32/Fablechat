"""会话路由"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db import get_db
from app.models import Session as SessionModel, Role
from app.schemas import SessionCreate, SessionDetail, Session as SessionSchema
from app.observability.logger import get_logger

router = APIRouter(prefix="/api/sessions", tags=["sessions"])
logger = get_logger()


@router.post("", response_model=SessionSchema)
def create_session(session_data: SessionCreate, db: Session = Depends(get_db)):
    """创建新会话"""
    try:
        # 检查角色是否存在
        role = db.query(Role).filter(Role.id == session_data.role_id).first()
        if not role:
            raise HTTPException(status_code=404, detail=f"角色 {session_data.role_id} 不存在")
        
        # 创建会话
        session = SessionModel(role_id=session_data.role_id)
        db.add(session)
        db.commit()
        db.refresh(session)
        
        logger.info(f"创建会话 {session.id}，角色 {session_data.role_id}")
        return session
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"创建会话失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="创建会话失败")


@router.get("", response_model=List[SessionSchema])
def get_sessions(db: Session = Depends(get_db)):
    """获取所有会话"""
    try:
        sessions = db.query(SessionModel).order_by(SessionModel.updated_at.desc()).all()
        logger.info(f"获取会话列表，共 {len(sessions)} 个会话")
        return sessions
    except Exception as e:
        logger.error(f"获取会话列表失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取会话列表失败")


@router.get("/{session_id}", response_model=SessionDetail)
def get_session(session_id: int, db: Session = Depends(get_db)):
    """获取会话详情（包含消息）"""
    try:
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail=f"会话 {session_id} 不存在")
        
        # 加载关联数据
        session.role = db.query(Role).filter(Role.id == session.role_id).first()
        
        logger.info(f"获取会话 {session_id} 详情，共 {len(session.messages)} 条消息")
        return session
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取会话详情失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取会话详情失败")


@router.post("/{session_id}/clear")
def clear_session(session_id: int, db: Session = Depends(get_db)):
    """清空会话消息"""
    try:
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail=f"会话 {session_id} 不存在")
        
        # 删除所有消息
        message_count = len(session.messages)
        for msg in session.messages:
            db.delete(msg)
        
        db.commit()
        
        logger.info(f"清空会话 {session_id}，删除了 {message_count} 条消息")
        return {"message": "会话已清空", "deleted_messages": message_count}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"清空会话失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="清空会话失败")


@router.delete("/{session_id}")
def delete_session(session_id: int, db: Session = Depends(get_db)):
    """删除会话（包含所有消息）"""
    try:
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail=f"会话 {session_id} 不存在")
        
        message_count = len(session.messages)
        
        # 删除会话（会自动级联删除消息）
        db.delete(session)
        db.commit()
        
        logger.info(f"删除会话 {session_id}，同时删除了 {message_count} 条消息")
        return {"message": "会话已删除", "session_id": session_id, "deleted_messages": message_count}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"删除会话失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="删除会话失败")


@router.get("/{session_id}/stats")
def get_session_stats(session_id: int, db: Session = Depends(get_db)):
    """获取会话的统计信息"""
    try:
        from app.models import Message as MessageModel
        
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail=f"会话 {session_id} 不存在")
        
        # 获取所有消息
        messages = session.messages
        
        # 统计信息
        total_messages = len(messages)
        user_messages = len([m for m in messages if m.sender == 'user'])
        assistant_messages = len([m for m in messages if m.sender == 'assistant'])
        
        # 估算token数（简单估算：中文约1.5字符/token，英文约4字符/token）
        total_chars = sum(len(m.content) for m in messages)
        estimated_tokens = int(total_chars / 2)  # 粗略估算
        
        user_chars = sum(len(m.content) for m in messages if m.sender == 'user')
        assistant_chars = sum(len(m.content) for m in messages if m.sender == 'assistant')
        
        estimated_input_tokens = int(user_chars / 2)
        estimated_output_tokens = int(assistant_chars / 2)
        
        # 会话持续时间
        if messages:
            first_message_time = min(m.created_at for m in messages)
            last_message_time = max(m.created_at for m in messages)
            duration_seconds = (last_message_time - first_message_time).total_seconds()
        else:
            duration_seconds = 0
        
        stats = {
            "session_id": session_id,
            "role_id": session.role_id,
            "role_name": session.role.name if session.role else None,
            "total_messages": total_messages,
            "user_messages": user_messages,
            "assistant_messages": assistant_messages,
            "estimated_total_tokens": estimated_tokens,
            "estimated_input_tokens": estimated_input_tokens,
            "estimated_output_tokens": estimated_output_tokens,
            "total_characters": total_chars,
            "duration_seconds": int(duration_seconds),
            "created_at": session.created_at.isoformat(),
            "updated_at": session.updated_at.isoformat() if session.updated_at else None,
        }
        
        logger.info(f"获取会话 {session_id} 统计信息")
        return stats
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取会话统计失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取会话统计失败")
