#!/bin/bash

# CharacterChat 启动脚本

set -e  # Exit on error

echo "=== CharacterChat 启动脚本 ==="
echo ""

# 检查Python环境
if ! command -v python3 &> /dev/null; then
    echo "❌ 错误: 未找到 Python3"
    exit 1
fi

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "⚠️  警告: 未找到 .env 文件"
    if [ -f ".env.example" ]; then
        echo "   建议复制 .env.example 为 .env 并配置 API Key"
        read -p "   是否现在创建? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            cp .env.example .env
            echo "✅ 已创建 .env 文件，请编辑并填写 API Key"
            exit 0
        fi
    fi
    echo "   继续启动服务..."
fi

# 加载环境变量
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
fi

# 启动后端服务
echo "🚀 启动后端服务 (端口 8000)..."
echo ""
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
