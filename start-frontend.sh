#!/bin/bash

# CharacterChat 前端启动脚本

set -e  # Exit on error

echo "=== CharacterChat 前端启动脚本 ==="
echo ""

# 检查 Node.js 环境
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js"
    echo "   请安装 Node.js: https://nodejs.org/"
    exit 1
fi

# 进入前端目录
cd personachat

# 检查依赖
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
fi

# 启动开发服务器
echo "🚀 启动前端服务 (端口 3000)..."
echo ""
npm run dev
