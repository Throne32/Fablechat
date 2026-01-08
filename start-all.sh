#!/bin/bash

# CharacterChat 一键启动脚本（前后端）

set -e  # Exit on error

echo "=== CharacterChat 一键启动 ==="
echo ""

# 函数：清理后台进程
cleanup() {
    echo ""
    echo "🛑 正在停止服务..."
    if [ ! -z "$BACKEND_PID" ]; then
        kill $BACKEND_PID 2>/dev/null || true
    fi
    if [ ! -z "$FRONTEND_PID" ]; then
        kill $FRONTEND_PID 2>/dev/null || true
    fi
    exit 0
}

# 捕获退出信号
trap cleanup SIGINT SIGTERM

# 检查环境
echo "📋 检查环境..."

if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到 Python3"
    exit 1
fi

if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js"
    exit 1
fi

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "⚠️  警告: 未找到 .env 文件"
    if [ -f ".env.example" ]; then
        echo "   正在创建 .env 文件..."
        cp .env.example .env
        echo "✅ 已创建 .env 文件，请编辑并填写 API Key，然后重新运行此脚本"
        exit 0
    else
        echo "❌ 错误: 未找到 .env.example 文件"
        exit 1
    fi
fi

# 加载环境变量
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# 启动后端
echo ""
echo "1️⃣  启动后端服务 (端口 8000)..."
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload > backend.log 2>&1 &
BACKEND_PID=$!
echo "   后端 PID: $BACKEND_PID"

# 等待后端启动
sleep 3

# 检查后端是否启动成功
if ps -p $BACKEND_PID > /dev/null; then
    echo "✅ 后端服务已启动"
else
    echo "❌ 后端服务启动失败，查看 backend.log 获取详情"
    exit 1
fi

# 检查前端依赖
if [ ! -d "personachat/node_modules" ]; then
    echo ""
    echo "📦 安装前端依赖..."
    cd personachat
    npm install
    cd ..
fi

# 启动前端
echo ""
echo "2️⃣  启动前端服务 (端口 3000)..."
cd personachat
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
echo "   前端 PID: $FRONTEND_PID"

# 等待前端启动
sleep 3

# 检查前端是否启动成功
if ps -p $FRONTEND_PID > /dev/null; then
    echo "✅ 前端服务已启动"
else
    echo "❌ 前端服务启动失败，查看 frontend.log 获取详情"
    kill $BACKEND_PID 2>/dev/null || true
    exit 1
fi

# 显示访问信息
echo ""
echo "=========================================="
echo "🎉 CharacterChat 已启动！"
echo "=========================================="
echo ""
echo "📱 前端地址: http://localhost:3000"
echo "🔧 后端地址: http://localhost:8000"
echo "📚 API 文档: http://localhost:8000/docs"
echo ""
echo "📝 日志文件:"
echo "   - 后端: backend.log"
echo "   - 前端: frontend.log"
echo ""
echo "按 Ctrl+C 停止服务"
echo "=========================================="

# 等待用户中断
wait
