#!/usr/bin/env python3
"""更新数据库中的角色头像URL"""

from app.db import SessionLocal
from app.models import Role
from app.llm.prompts import PREDEFINED_ROLES

def update_avatars():
    """更新数据库中的头像URL"""
    db = SessionLocal()
    try:
        # 获取所有角色
        roles = db.query(Role).all()
        
        # 创建名称到新头像URL的映射
        avatar_map = {role_data["name"]: role_data["avatar_url"] for role_data in PREDEFINED_ROLES}
        
        # 更新每个角色的头像
        updated_count = 0
        for role in roles:
            if role.name in avatar_map:
                old_url = role.avatar_url
                new_url = avatar_map[role.name]
                if old_url != new_url:
                    role.avatar_url = new_url
                    print(f"✅ 更新 {role.name} 的头像")
                    print(f"   旧: {old_url[:50]}...")
                    print(f"   新: {new_url[:50]}...")
                    updated_count += 1
                else:
                    print(f"⏭️  {role.name} 的头像已是最新")
        
        db.commit()
        print(f"\n✅ 完成！共更新 {updated_count} 个角色的头像")
        
    except Exception as e:
        print(f"❌ 错误: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    print("=== 更新角色头像 ===\n")
    update_avatars()
