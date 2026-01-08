"""Pydantic模式定义"""
from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# Role Schemas
class RoleBase(BaseModel):
    name: str
    avatar_url: Optional[str] = None
    intro: str
    worldview: str
    style: str
    boundaries: str


class RoleCreate(RoleBase):
    pass


class Role(RoleBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# Session Schemas
class SessionCreate(BaseModel):
    role_id: int


class SessionBase(BaseModel):
    id: int
    role_id: int
    title: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class Session(SessionBase):
    role: Optional[Role] = None
    messages: List["Message"] = []


# Message Schemas
class MessageBase(BaseModel):
    sender: str  # 'user', 'assistant', 'system'
    content: str


class MessageCreate(MessageBase):
    session_id: int
    role_id: int


class Message(MessageBase):
    id: int
    session_id: int
    role_id: int
    created_at: datetime

    model_config = {"from_attributes": True}


# Session with messages
class SessionDetail(SessionBase):
    role: Role
    messages: List["Message"] = []


# Chat Schemas
class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000)


# Metrics Schemas
class MetricsResponse(BaseModel):
    request_count: int
    success_count: int
    error_count: int
    success_rate: float
    avg_latency_ms: float
    token_in_total: int
    token_out_total: int


# Debug Schemas
class DebugState(BaseModel):
    current_role_id: Optional[int] = None
    context_turns: int
    truncated: bool = False
    last_latency_ms: Optional[float] = None
    last_status: Optional[str] = None


# Group Chat Schemas
class GroupChatCreate(BaseModel):
    title: str
    description: Optional[str] = None
    session_ids: List[int]  # 要加入群聊的会话ID列表


class GroupChatSessionInfo(BaseModel):
    session_id: int
    role_id: int
    role_name: str
    role_avatar: Optional[str] = None
    join_order: int

    model_config = {"from_attributes": True}


class GroupChatBase(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class GroupChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)


class GroupChatMessageResponse(BaseModel):
    id: int
    group_chat_id: int
    session_id: Optional[int] = None
    role_id: Optional[int] = None
    role_name: Optional[str] = None
    role_avatar: Optional[str] = None
    sender: str  # 'user', 'assistant', 'system'
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class GroupChatDetail(GroupChatBase):
    sessions: List[GroupChatSessionInfo] = []
    messages: List[GroupChatMessageResponse] = []


# 重建模型以解析前向引用（在文件末尾，确保所有类都已定义）
def _rebuild_models():
    """重建所有使用前向引用的模型"""
    Session.model_rebuild()
    SessionDetail.model_rebuild()
    GroupChatDetail.model_rebuild()

_rebuild_models()
