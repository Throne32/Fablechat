"""群聊路由"""
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload
from typing import List, AsyncGenerator
import json
import random
from app.db import get_db
from app.models import GroupChat, GroupChatSession, GroupChatMessage, Session as ChatSession, Role, Message
from app.schemas import GroupChatCreate, GroupChatBase, GroupChatDetail, GroupChatMessageCreate, GroupChatMessageResponse, GroupChatSessionInfo
from app.observability.logger import get_logger
from app.llm.client import get_llm_client

router = APIRouter(prefix="/api/group-chats", tags=["group-chats"])
logger = get_logger()


@router.post("", response_model=GroupChatDetail)
def create_group_chat(data: GroupChatCreate, db: Session = Depends(get_db)):
    """创建群聊"""
    try:
        # 验证所有会话是否存在
        sessions = db.query(ChatSession).filter(ChatSession.id.in_(data.session_ids)).all()
        if len(sessions) != len(data.session_ids):
            raise HTTPException(status_code=404, detail="部分会话不存在")
        
        # 创建群聊
        group_chat = GroupChat(
            title=data.title,
            description=data.description
        )
        db.add(group_chat)
        db.flush()
        
        # 添加会话关联
        for index, session_id in enumerate(data.session_ids):
            group_session = GroupChatSession(
                group_chat_id=group_chat.id,
                session_id=session_id,
                join_order=index
            )
            db.add(group_session)
        
        db.commit()
        db.refresh(group_chat)
        
        logger.info(f"创建群聊: {group_chat.title} (ID: {group_chat.id}), {len(data.session_ids)} 个会话")
        
        # 返回详细信息
        return get_group_chat(group_chat.id, db)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"创建群聊失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="创建群聊失败")


@router.get("", response_model=List[GroupChatBase])
def get_group_chats(db: Session = Depends(get_db)):
    """获取所有群聊列表"""
    try:
        group_chats = db.query(GroupChat).order_by(GroupChat.updated_at.desc()).all()
        logger.info(f"获取群聊列表，共 {len(group_chats)} 个群聊")
        return group_chats
    except Exception as e:
        logger.error(f"获取群聊列表失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取群聊列表失败")


@router.get("/{group_chat_id}", response_model=GroupChatDetail)
def get_group_chat(group_chat_id: int, db: Session = Depends(get_db)):
    """获取群聊详情"""
    try:
        group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
        if not group_chat:
            raise HTTPException(status_code=404, detail=f"群聊 {group_chat_id} 不存在")
        
        # 获取会话信息
        group_sessions = db.query(GroupChatSession).filter(
            GroupChatSession.group_chat_id == group_chat_id
        ).order_by(GroupChatSession.join_order).all()
        
        sessions_info = []
        for gs in group_sessions:
            session = db.query(ChatSession).filter(ChatSession.id == gs.session_id).first()
            if session and session.role:
                sessions_info.append(GroupChatSessionInfo(
                    session_id=session.id,
                    role_id=session.role.id,
                    role_name=session.role.name,
                    role_avatar=session.role.avatar_url,
                    join_order=gs.join_order
                ))
        
        # 获取消息
        messages = db.query(GroupChatMessage).filter(
            GroupChatMessage.group_chat_id == group_chat_id
        ).order_by(GroupChatMessage.created_at).all()
        
        messages_response = []
        for msg in messages:
            role_name = None
            role_avatar = None
            if msg.role_id:
                role = db.query(Role).filter(Role.id == msg.role_id).first()
                if role:
                    role_name = role.name
                    role_avatar = role.avatar_url
            
            messages_response.append(GroupChatMessageResponse(
                id=msg.id,
                group_chat_id=msg.group_chat_id,
                session_id=msg.session_id,
                role_id=msg.role_id,
                role_name=role_name,
                role_avatar=role_avatar,
                sender=msg.sender,
                content=msg.content,
                created_at=msg.created_at
            ))
        
        logger.info(f"获取群聊 {group_chat_id} 详情，{len(sessions_info)} 个智能体，{len(messages_response)} 条消息")
        
        return GroupChatDetail(
            id=group_chat.id,
            title=group_chat.title,
            description=group_chat.description,
            created_at=group_chat.created_at,
            updated_at=group_chat.updated_at,
            sessions=sessions_info,
            messages=messages_response
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取群聊详情失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取群聊详情失败")


@router.delete("/{group_chat_id}")
def delete_group_chat(group_chat_id: int, db: Session = Depends(get_db)):
    """删除群聊"""
    try:
        group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
        if not group_chat:
            raise HTTPException(status_code=404, detail=f"群聊 {group_chat_id} 不存在")
        
        title = group_chat.title
        db.delete(group_chat)
        db.commit()
        
        logger.info(f"删除群聊: {title} (ID: {group_chat_id})")
        return {"message": "群聊已删除", "group_chat_id": group_chat_id, "title": title}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"删除群聊失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="删除群聊失败")


@router.post("/{group_chat_id}/members")
def add_member(group_chat_id: int, session_id: int, db: Session = Depends(get_db)):
    """添加成员到群聊（拉人）"""
    try:
        # 验证群聊是否存在
        group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
        if not group_chat:
            raise HTTPException(status_code=404, detail=f"群聊 {group_chat_id} 不存在")
        
        # 验证会话是否存在
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        if not session:
            raise HTTPException(status_code=404, detail=f"会话 {session_id} 不存在")
        
        # 检查是否已经在群聊中
        existing = db.query(GroupChatSession).filter(
            GroupChatSession.group_chat_id == group_chat_id,
            GroupChatSession.session_id == session_id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="该智能体已在群聊中")
        
        # 获取当前最大的join_order
        max_order = db.query(GroupChatSession).filter(
            GroupChatSession.group_chat_id == group_chat_id
        ).count()
        
        # 添加成员
        new_member = GroupChatSession(
            group_chat_id=group_chat_id,
            session_id=session_id,
            join_order=max_order
        )
        db.add(new_member)
        
        # 添加系统消息
        role = session.role
        system_msg = GroupChatMessage(
            group_chat_id=group_chat_id,
            session_id=None,
            role_id=None,
            sender="system",
            content=f"📥 {role.name} 加入了群聊"
        )
        db.add(system_msg)
        db.commit()
        
        logger.info(f"添加成员: {role.name} 到群聊 {group_chat_id}")
        return {"message": "成员已添加", "role_name": role.name}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"添加成员失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="添加成员失败")


@router.delete("/{group_chat_id}/members/{session_id}")
def remove_member(group_chat_id: int, session_id: int, db: Session = Depends(get_db)):
    """从群聊移除成员（踢人）"""
    try:
        # 验证群聊是否存在
        group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
        if not group_chat:
            raise HTTPException(status_code=404, detail=f"群聊 {group_chat_id} 不存在")
        
        # 查找成员
        member = db.query(GroupChatSession).filter(
            GroupChatSession.group_chat_id == group_chat_id,
            GroupChatSession.session_id == session_id
        ).first()
        if not member:
            raise HTTPException(status_code=404, detail="该成员不在群聊中")
        
        # 检查是否是最后一个成员
        member_count = db.query(GroupChatSession).filter(
            GroupChatSession.group_chat_id == group_chat_id
        ).count()
        if member_count <= 1:
            raise HTTPException(status_code=400, detail="不能移除最后一个成员，请删除群聊")
        
        # 获取会话信息
        session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
        role_name = session.role.name if session and session.role else "未知"
        
        # 移除成员
        db.delete(member)
        
        # 添加系统消息
        system_msg = GroupChatMessage(
            group_chat_id=group_chat_id,
            session_id=None,
            role_id=None,
            sender="system",
            content=f"📤 {role_name} 离开了群聊"
        )
        db.add(system_msg)
        db.commit()
        
        logger.info(f"移除成员: {role_name} 从群聊 {group_chat_id}")
        return {"message": "成员已移除", "role_name": role_name}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"移除成员失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="移除成员失败")


@router.get("/{group_chat_id}/stream")
async def stream_group_chat(
    group_chat_id: int,
    message: str,
    db: Session = Depends(get_db)
):
    """群聊流式对话 - 用户发言后，智能体们依次发言"""
    
    async def generate_responses() -> AsyncGenerator[str, None]:
        try:
            # 验证群聊是否存在
            group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
            if not group_chat:
                yield f"data: {json.dumps({'error': '群聊不存在'}, ensure_ascii=False)}\n\n"
                return
            
            # 获取所有参与的会话（按加入顺序）
            group_sessions = db.query(GroupChatSession).filter(
                GroupChatSession.group_chat_id == group_chat_id
            ).order_by(GroupChatSession.join_order).all()
            
            if not group_sessions:
                yield f"data: {json.dumps({'error': '群聊中没有智能体'}, ensure_ascii=False)}\n\n"
                return
            
            # 1. 保存用户消息
            user_msg = GroupChatMessage(
                group_chat_id=group_chat_id,
                session_id=None,
                role_id=None,
                sender="user",
                content=message
            )
            db.add(user_msg)
            db.commit()
            
            # 发送用户消息确认
            yield f"data: {json.dumps({'type': 'user_message', 'content': message}, ensure_ascii=False)}\n\n"
            
            # 2. 每个智能体依次发言
            llm_client = get_llm_client()
            
            for gs in group_sessions:
                # 获取会话和角色信息
                session = db.query(ChatSession).filter(ChatSession.id == gs.session_id).first()
                if not session or not session.role:
                    continue
                
                role = session.role
                
                # 发送智能体开始发言的信号
                yield f"data: {json.dumps({'type': 'agent_start', 'role_id': role.id, 'role_name': role.name}, ensure_ascii=False)}\n\n"
                
                # 获取该会话的历史消息（智能体的记忆）
                session_messages = db.query(Message).filter(
                    Message.session_id == session.id
                ).order_by(Message.created_at).all()
                
                # 获取群聊的最近消息（包括其他智能体的发言）
                recent_group_messages = db.query(GroupChatMessage).filter(
                    GroupChatMessage.group_chat_id == group_chat_id
                ).order_by(GroupChatMessage.created_at.desc()).limit(10).all()
                recent_group_messages.reverse()
                
                # 构建消息上下文
                messages = []
                
                # 系统提示词
                system_prompt = f"""你是{role.name}。

{role.intro}

世界观：{role.worldview}

对话风格：{role.style}

边界：{role.boundaries}

当前情况：你正在参与一个群聊，其中有多个智能体。请根据之前的对话内容，以你的角色身份自然地回应。"""
                
                messages.append({"role": "system", "content": system_prompt})
                
                # 添加会话历史（智能体自己的记忆）
                for msg in session_messages[-5:]:  # 最近5条
                    role_key = "assistant" if msg.sender == "assistant" else "user"
                    messages.append({"role": role_key, "content": msg.content})
                
                # 添加群聊上下文（其他人的发言）
                for gmsg in recent_group_messages[-5:]:
                    if gmsg.role_id:
                        msg_role = db.query(Role).filter(Role.id == gmsg.role_id).first()
                        prefix = f"[{msg_role.name}说]" if msg_role else "[智能体]"
                    else:
                        prefix = "[用户说]"
                    messages.append({"role": "user", "content": f"{prefix} {gmsg.content}"})
                
                # 添加当前用户消息
                messages.append({"role": "user", "content": f"[用户说] {message}"})
                
                # 调用LLM流式生成
                full_response = ""
                
                # 提取system消息和其他消息
                system_prompt = ""
                chat_messages = []
                for msg in messages:
                    if msg["role"] == "system":
                        system_prompt = msg["content"]
                    else:
                        chat_messages.append(msg)
                
                async for chunk, stats in llm_client.chat_stream(chat_messages, system_prompt):
                    if chunk:
                        full_response += chunk
                        # 实时发送智能体的回复片段
                        yield f"data: {json.dumps({'type': 'agent_chunk', 'role_id': role.id, 'role_name': role.name, 'chunk': chunk}, ensure_ascii=False)}\n\n"
                
                # 只保存智能体的回复到群聊消息（不保存到单个会话）
                agent_msg = GroupChatMessage(
                    group_chat_id=group_chat_id,
                    session_id=session.id,
                    role_id=role.id,
                    sender="assistant",
                    content=full_response
                )
                db.add(agent_msg)
                db.commit()
                
                # 发送智能体完成发言的信号
                yield f"data: {json.dumps({'type': 'agent_complete', 'role_id': role.id, 'role_name': role.name, 'content': full_response}, ensure_ascii=False)}\n\n"
            
            # 所有智能体发言完成
            yield f"data: {json.dumps({'type': 'all_complete'}, ensure_ascii=False)}\n\n"
            
        except Exception as e:
            logger.error(f"群聊流式对话失败: {e}", exc_info=True)
            yield f"data: {json.dumps({'error': str(e)}, ensure_ascii=False)}\n\n"
    
    return StreamingResponse(generate_responses(), media_type="text/event-stream")


@router.get("/{group_chat_id}/auto-chat")
async def auto_chat_stream(
    group_chat_id: int,
    initial_message: str = Query(..., description="初始话题"),
    max_turns: int = Query(default=10, description="最大轮次"),
    db: Session = Depends(get_db)
):
    """智能体自动对话 - 持续对话直到被打断或达到最大轮次"""
    
    async def generate_auto_responses() -> AsyncGenerator[str, None]:
        try:
            # 验证群聊是否存在
            group_chat = db.query(GroupChat).filter(GroupChat.id == group_chat_id).first()
            if not group_chat:
                yield f"data: {json.dumps({'error': '群聊不存在'}, ensure_ascii=False)}\n\n"
                return
            
            # 获取所有参与的会话
            group_sessions = db.query(GroupChatSession).filter(
                GroupChatSession.group_chat_id == group_chat_id
            ).all()
            
            if len(group_sessions) < 2:
                yield f"data: {json.dumps({'error': '至少需要2个智能体才能自动对话'}, ensure_ascii=False)}\n\n"
                return
            
            # 保存初始用户消息
            user_msg = GroupChatMessage(
                group_chat_id=group_chat_id,
                session_id=None,
                role_id=None,
                sender="user",
                content=initial_message
            )
            db.add(user_msg)
            db.commit()
            
            yield f"data: {json.dumps({'type': 'user_message', 'content': initial_message}, ensure_ascii=False)}\n\n"
            
            llm_client = get_llm_client()
            turn_count = 0
            last_speaker_id = None
            
            # 开始自动对话循环
            while turn_count < max_turns:
                # 随机选择下一个发言者（避免连续重复）
                available_sessions = [gs for gs in group_sessions if gs.session_id != last_speaker_id]
                if not available_sessions:
                    available_sessions = group_sessions
                
                selected_gs = random.choice(available_sessions)
                session = db.query(ChatSession).filter(ChatSession.id == selected_gs.session_id).first()
                
                if not session or not session.role:
                    continue
                
                role = session.role
                last_speaker_id = session.id
                
                yield f"data: {json.dumps({'type': 'agent_start', 'role_id': role.id, 'role_name': role.name}, ensure_ascii=False)}\n\n"
                
                # 获取该会话的历史消息
                session_messages = db.query(Message).filter(
                    Message.session_id == session.id
                ).order_by(Message.created_at).all()
                
                # 获取群聊的最近消息
                recent_group_messages = db.query(GroupChatMessage).filter(
                    GroupChatMessage.group_chat_id == group_chat_id
                ).order_by(GroupChatMessage.created_at.desc()).limit(15).all()
                recent_group_messages.reverse()
                
                # 构建提示词，让智能体自主决定是否发言和说什么
                system_prompt = f"""你是{role.name}。

{role.intro}

世界观：{role.worldview}

对话风格：{role.style}

边界：{role.boundaries}

当前情况：你正在参与一个多人群聊讨论。请根据对话内容，自然地发表你的观点。
- 如果对话题有想法，就积极参与
- 可以回应其他人的观点
- 可以提出新的问题或观点
- 保持你的角色特点和说话风格
- 如果觉得没什么要补充的，可以简短回应或表示同意

请自然地参与对话，不要过于正式。"""
                
                messages = []
                
                # 添加会话历史（最近5条）
                for msg in session_messages[-5:]:
                    role_key = "assistant" if msg.sender == "assistant" else "user"
                    messages.append({"role": role_key, "content": msg.content})
                
                # 添加群聊上下文
                for gmsg in recent_group_messages[-10:]:
                    if gmsg.sender == "system":
                        continue
                    if gmsg.role_id:
                        msg_role = db.query(Role).filter(Role.id == gmsg.role_id).first()
                        prefix = f"[{msg_role.name}]" if msg_role else "[智能体]"
                    else:
                        prefix = "[用户]"
                    messages.append({"role": "user", "content": f"{prefix} {gmsg.content}"})
                
                # 生成回复
                full_response = ""
                async for chunk, stats in llm_client.chat_stream(messages, system_prompt):
                    if chunk:
                        full_response += chunk
                        yield f"data: {json.dumps({'type': 'agent_chunk', 'role_id': role.id, 'role_name': role.name, 'chunk': chunk}, ensure_ascii=False)}\n\n"
                
                # 保存消息
                agent_msg = GroupChatMessage(
                    group_chat_id=group_chat_id,
                    session_id=session.id,
                    role_id=role.id,
                    sender="assistant",
                    content=full_response
                )
                db.add(agent_msg)
                db.commit()
                
                yield f"data: {json.dumps({'type': 'agent_complete', 'role_id': role.id, 'role_name': role.name, 'content': full_response}, ensure_ascii=False)}\n\n"
                
                turn_count += 1
                
                # 短暂延迟，让前端有时间显示
                import asyncio
                await asyncio.sleep(0.5)
            
            # 达到最大轮次
            yield f"data: {json.dumps({'type': 'all_complete', 'reason': 'max_turns_reached'}, ensure_ascii=False)}\n\n"
            
        except Exception as e:
            logger.error(f"自动对话失败: {e}", exc_info=True)
            yield f"data: {json.dumps({'error': str(e)}, ensure_ascii=False)}\n\n"
    
    return StreamingResponse(generate_auto_responses(), media_type="text/event-stream")
