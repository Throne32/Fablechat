"""角色路由"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.db import get_db
from app.models import Role
from app.schemas import Role as RoleSchema, RoleCreate
from app.observability.logger import get_logger

router = APIRouter(prefix="/api/roles", tags=["roles"])
logger = get_logger()


@router.get("", response_model=List[RoleSchema])
def get_roles(db: Session = Depends(get_db)):
    """获取所有角色"""
    try:
        roles = db.query(Role).order_by(Role.id.asc()).all()
        logger.info(f"获取角色列表，共 {len(roles)} 个角色")
        return roles
    except Exception as e:
        logger.error(f"获取角色列表失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取角色列表失败")


@router.get("/{role_id}", response_model=RoleSchema)
def get_role(role_id: int, db: Session = Depends(get_db)):
    """获取单个角色"""
    try:
        role = db.query(Role).filter(Role.id == role_id).first()
        if not role:
            raise HTTPException(status_code=404, detail=f"角色 {role_id} 不存在")
        return role
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"获取角色失败: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="获取角色失败")


@router.post("", response_model=RoleSchema)
def create_role(role_data: RoleCreate, db: Session = Depends(get_db)):
    """创建新角色"""
    try:
        # 检查角色名是否已存在
        existing = db.query(Role).filter(Role.name == role_data.name).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"角色名 '{role_data.name}' 已存在")
        
        # 创建角色
        role = Role(**role_data.model_dump())
        db.add(role)
        db.commit()
        db.refresh(role)
        
        logger.info(f"创建角色: {role.name} (ID: {role.id})")
        return role
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"创建角色失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="创建角色失败")


@router.put("/{role_id}", response_model=RoleSchema)
def update_role(role_id: int, role_data: RoleCreate, db: Session = Depends(get_db)):
    """更新角色"""
    try:
        role = db.query(Role).filter(Role.id == role_id).first()
        if not role:
            raise HTTPException(status_code=404, detail=f"角色 {role_id} 不存在")
        
        # 检查新名称是否与其他角色冲突
        if role_data.name != role.name:
            existing = db.query(Role).filter(Role.name == role_data.name).first()
            if existing:
                raise HTTPException(status_code=400, detail=f"角色名 '{role_data.name}' 已存在")
        
        # 更新字段
        for field, value in role_data.model_dump().items():
            setattr(role, field, value)
        
        db.commit()
        db.refresh(role)
        
        logger.info(f"更新角色: {role.name} (ID: {role.id})")
        return role
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"更新角色失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="更新角色失败")


@router.delete("/{role_id}")
def delete_role(role_id: int, db: Session = Depends(get_db)):
    """删除角色"""
    try:
        role = db.query(Role).filter(Role.id == role_id).first()
        if not role:
            raise HTTPException(status_code=404, detail=f"角色 {role_id} 不存在")
        
        # 检查是否有关联的会话
        if role.sessions:
            raise HTTPException(
                status_code=400, 
                detail=f"无法删除角色：存在 {len(role.sessions)} 个关联会话"
            )
        
        role_name = role.name
        db.delete(role)
        db.commit()
        
        logger.info(f"删除角色: {role_name} (ID: {role_id})")
        return {"message": "角色已删除", "role_id": role_id, "name": role_name}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"删除角色失败: {e}", exc_info=True)
        db.rollback()
        raise HTTPException(status_code=500, detail="删除角色失败")
