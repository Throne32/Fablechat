"""聊天服务：组装上下文、截断、调用LLM、落库"""
import os
from typing import List, Dict, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import Session as SessionModel, Message as MessageModel, Role
from app.llm.client import get_llm_client
from app.llm.prompts import build_system_prompt
from app.services.safety import check_input_safety, check_output_safety
import logging

logger = logging.getLogger(__name__)


class ChatService:
    """聊天服务"""

    def __init__(self):
        self.llm_client = get_llm_client()
        self.context_turns = int(os.getenv("CONTEXT_TURNS", "10"))

    def _build_messages(
        self,
        db: Session,
        session_id: int,
        user_message: str,
        context_turns: Optional[int] = None
    ) -> Tuple[List[Dict], bool]:
        """
        构建LLM消息列表（包含上下文截断）
        
        Returns:
            (messages, truncated): 消息列表和是否被截断
        """
        turns = context_turns or self.context_turns
        
        # 获取会话的所有消息（按时间排序）
        all_messages = db.query(MessageModel).filter(
            MessageModel.session_id == session_id
        ).order_by(MessageModel.created_at.asc()).all()
        
        # 如果消息数量超过限制，只保留最近N轮（每轮包含user和assistant）
        truncated = False
        if len(all_messages) > turns * 2:
            # 保留最近N轮（每轮2条消息：user + assistant）
            all_messages = all_messages[-(turns * 2):]
            truncated = True
        
        # 构建消息列表（格式：{"role": "user"/"assistant", "content": "..."}）
        messages = []
        for msg in all_messages:
            if msg.sender == "user":
                messages.append({"role": "user", "content": msg.content})
            elif msg.sender == "assistant":
                messages.append({"role": "assistant", "content": msg.content})
            # 忽略system消息（已包含在system prompt中）
        
        # 添加当前用户消息
        messages.append({"role": "user", "content": user_message})
        
        return messages, truncated

    async def chat(
        self,
        db: Session,
        session_id: int,
        user_message: str
    ) -> Tuple[str, Dict]:
        """
        非流式聊天
        
        Returns:
            (assistant_message, stats): 助手回复和统计信息
        """
        # 安全检查
        is_safe, rejection_msg = check_input_safety(user_message)
        if not is_safe:
            return rejection_msg, {"status": "rejected", "reason": "safety_check"}
        
        # 获取会话和角色
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            raise ValueError(f"会话 {session_id} 不存在")
        
        role = db.query(Role).filter(Role.id == session.role_id).first()
        if not role:
            raise ValueError(f"角色 {session.role_id} 不存在")
        
        # 保存用户消息
        user_msg = MessageModel(
            session_id=session_id,
            role_id=session.role_id,
            sender="user",
            content=user_message
        )
        db.add(user_msg)
        db.commit()
        
        # 构建上下文
        messages, truncated = self._build_messages(db, session_id, user_message)
        
        # 构建system prompt
        system_prompt = build_system_prompt(
            name=role.name,
            intro=role.intro,
            worldview=role.worldview,
            style=role.style,
            boundaries=role.boundaries
        )
        
        # 调用LLM
        try:
            assistant_content, stats = await self.llm_client.chat(
                messages=messages,
                system=system_prompt
            )
            
            # 输出安全检查
            is_safe, safe_content = check_output_safety(assistant_content)
            if not is_safe:
                assistant_content = safe_content
                stats["status"] = "filtered"
            
            # 保存助手回复
            assistant_msg = MessageModel(
                session_id=session_id,
                role_id=session.role_id,
                sender="assistant",
                content=assistant_content
            )
            db.add(assistant_msg)
            
            # 更新会话标题（如果还没有）
            if not session.title and user_message:
                # 使用用户第一条消息的前30个字符作为标题
                session.title = user_message[:30] + ("..." if len(user_message) > 30 else "")
            
            db.commit()
            
            stats["truncated"] = truncated
            return assistant_content, stats
            
        except Exception as e:
            logger.error(f"聊天失败: {e}", exc_info=True)
            db.rollback()
            raise

    async def chat_stream(
        self,
        db: Session,
        session_id: int,
        user_message: str
    ):
        """
        流式聊天（生成器）
        
        Yields:
            (text_chunk, stats_or_none): 文本块和最终统计信息
        """
        # 安全检查
        is_safe, rejection_msg = check_input_safety(user_message)
        if not is_safe:
            yield rejection_msg, {"status": "rejected", "reason": "safety_check"}
            return
        
        # 获取会话和角色
        session = db.query(SessionModel).filter(SessionModel.id == session_id).first()
        if not session:
            yield "", {"status": "error", "error": f"会话 {session_id} 不存在"}
            return
        
        role = db.query(Role).filter(Role.id == session.role_id).first()
        if not role:
            yield "", {"status": "error", "error": f"角色 {session.role_id} 不存在"}
            return
        
        # 保存用户消息
        user_msg = MessageModel(
            session_id=session_id,
            role_id=session.role_id,
            sender="user",
            content=user_message
        )
        db.add(user_msg)
        db.commit()
        
        # 构建上下文
        messages, truncated = self._build_messages(db, session_id, user_message)
        
        # 构建system prompt
        system_prompt = build_system_prompt(
            name=role.name,
            intro=role.intro,
            worldview=role.worldview,
            style=role.style,
            boundaries=role.boundaries
        )
        
        # 流式调用LLM
        full_content = ""
        final_stats = None
        
        try:
            async for text_chunk, stats in self.llm_client.chat_stream(
                messages=messages,
                system=system_prompt
            ):
                if stats is None:
                    # 文本块
                    full_content += text_chunk
                    yield text_chunk, None
                else:
                    # 最终统计
                    final_stats = stats
                    final_stats["truncated"] = truncated
                    
                    # 输出安全检查
                    is_safe, safe_content = check_output_safety(full_content)
                    if not is_safe:
                        # 如果内容不安全，需要替换整个回复
                        full_content = safe_content
                        final_stats["status"] = "filtered"
                    
                    # 保存助手回复
                    assistant_msg = MessageModel(
                        session_id=session_id,
                        role_id=session.role_id,
                        sender="assistant",
                        content=full_content
                    )
                    db.add(assistant_msg)
                    
                    # 更新会话标题
                    if not session.title and user_message:
                        session.title = user_message[:30] + ("..." if len(user_message) > 30 else "")
                    
                    db.commit()
                    
                    yield "", final_stats
                    
        except Exception as e:
            logger.error(f"流式聊天失败: {e}", exc_info=True)
            db.rollback()
            yield "", {"status": "error", "error": str(e)}


# 全局服务实例
_chat_service: Optional[ChatService] = None


def get_chat_service() -> ChatService:
    """获取聊天服务单例"""
    global _chat_service
    if _chat_service is None:
        _chat_service = ChatService()
    return _chat_service
