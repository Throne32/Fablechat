"""数据库迁移脚本 - 添加群聊功能所需的表"""
import sys
import os

# 添加项目路径
sys.path.insert(0, os.path.dirname(__file__))

from app.db import engine, Base
from app.models import GroupChat, GroupChatSession, GroupChatMessage

def migrate():
    """创建新表"""
    print("开始数据库迁移...")
    
    # 只创建新表，不影响现有表
    try:
        # 创建所有表（如果已存在则跳过）
        Base.metadata.create_all(bind=engine)
        print("✅ 数据库迁移完成！")
        print("新增表：")
        print("  - group_chats (群聊)")
        print("  - group_chat_sessions (群聊-会话关联)")
        print("  - group_chat_messages (群聊消息)")
    except Exception as e:
        print(f"❌ 迁移失败: {e}")
        return False
    
    return True

if __name__ == "__main__":
    success = migrate()
    sys.exit(0 if success else 1)
