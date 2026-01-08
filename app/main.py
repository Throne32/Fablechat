"""FastAPI入口，路由注册"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

# 加载环境变量
load_dotenv()

# 导入数据库和模型
from app.db import init_db, engine, Base
from app.models import Role
from app.llm.prompts import PREDEFINED_ROLES

# 导入路由
from app.routes import roles, sessions, chat, debug, metrics, group_chats

# 导入日志
from app.observability.logger import setup_logger

# 设置日志
logger = setup_logger()

# 创建FastAPI应用
app = FastAPI(
    title="CharacterChat API",
    description="虚拟人物对话 App 后端API",
    version="1.0.0"
)

# CORS中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 生产环境应限制具体域名
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(roles.router)
app.include_router(sessions.router)
app.include_router(chat.router)
app.include_router(debug.router)
app.include_router(metrics.router)
app.include_router(group_chats.router)


def init_seed_data():
    """初始化种子数据（3个预定义角色）"""
    from app.db import SessionLocal
    
    db = SessionLocal()
    try:
        # 检查是否已有角色
        existing_count = db.query(Role).count()
        if existing_count > 0:
            logger.info(f"数据库中已有 {existing_count} 个角色，跳过种子数据初始化")
            return
        
        # 插入预定义角色
        for role_data in PREDEFINED_ROLES:
            # 检查角色名是否已存在
            existing = db.query(Role).filter(Role.name == role_data["name"]).first()
            if not existing:
                role = Role(**role_data)
                db.add(role)
                logger.info(f"创建角色: {role_data['name']}")
        
        db.commit()
        logger.info("种子数据初始化完成")
    except Exception as e:
        logger.error(f"种子数据初始化失败: {e}", exc_info=True)
        db.rollback()
    finally:
        db.close()


@app.on_event("startup")
async def startup_event():
    """应用启动时执行"""
    logger.info("正在初始化数据库...")
    init_db()
    
    logger.info("正在初始化种子数据...")
    init_seed_data()
    
    logger.info("应用启动完成")


@app.get("/")
def root():
    """根路径"""
    return {
        "message": "CharacterChat API",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/health")
def health():
    """健康检查"""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
