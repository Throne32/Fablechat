"""数据库模型定义"""
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.db import Base


class Role(Base):
    """角色模型"""
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True, index=True)
    avatar_url = Column(String(500), nullable=True)
    intro = Column(Text, nullable=False)  # 角色简介
    worldview = Column(Text, nullable=False)  # 世界观设定
    style = Column(Text, nullable=False)  # 对话风格
    boundaries = Column(Text, nullable=False)  # 角色边界/限制
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    # 关系
    sessions = relationship("Session", back_populates="role", cascade="all, delete-orphan")


class Session(Base):
    """会话模型"""
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False, index=True)
    title = Column(String(200), nullable=True)  # 会话标题（可从首条消息生成）
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), index=True)

    # 关系
    role = relationship("Role", back_populates="sessions")
    messages = relationship("Message", back_populates="session", cascade="all, delete-orphan", order_by="Message.created_at")


class Message(Base):
    """消息模型"""
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False, index=True)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)  # 冗余字段，便于查询
    sender = Column(String(20), nullable=False, index=True)  # 'user', 'assistant', 'system'
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # 关系
    session = relationship("Session", back_populates="messages")
    role = relationship("Role")


class GroupChat(Base):
    """群聊模型"""
    __tablename__ = "group_chats"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), index=True)

    # 关系
    group_sessions = relationship("GroupChatSession", back_populates="group_chat", cascade="all, delete-orphan")
    messages = relationship("GroupChatMessage", back_populates="group_chat", cascade="all, delete-orphan", order_by="GroupChatMessage.created_at")


class GroupChatSession(Base):
    """群聊-会话关联表（多对多）"""
    __tablename__ = "group_chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    group_chat_id = Column(Integer, ForeignKey("group_chats.id"), nullable=False, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=False, index=True)
    join_order = Column(Integer, nullable=False, default=0)  # 加入顺序，用于轮流发言
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 关系
    group_chat = relationship("GroupChat", back_populates="group_sessions")
    session = relationship("Session")


class GroupChatMessage(Base):
    """群聊消息模型"""
    __tablename__ = "group_chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    group_chat_id = Column(Integer, ForeignKey("group_chats.id"), nullable=False, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id"), nullable=True, index=True)  # None表示用户或系统消息
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=True)  # None表示用户或系统消息
    sender = Column(String(20), nullable=False, index=True)  # 'user', 'assistant', 'system'
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True)

    # 关系
    group_chat = relationship("GroupChat", back_populates="messages")
    session = relationship("Session")
    role = relationship("Role")
