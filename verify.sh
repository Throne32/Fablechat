#!/bin/bash
# 快速验证脚本

echo "=== CharacterChat 快速验证 ==="
echo ""

# 1. 文件检查
echo "1. 文件完整性检查..."
FILES=(
  "personachat/index.css"
  "start.sh"
  "start-frontend.sh"
  "start-all.sh"
  "CHANGELOG.md"
  "SETUP_GUIDE.md"
  "QUICKSTART.md"
  "BUGFIX_SUMMARY.md"
)

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "  ✅ $file"
  else
    echo "  ❌ $file 缺失"
  fi
done

echo ""
echo "2. 权限检查..."
SCRIPTS=("start.sh" "start-frontend.sh" "start-all.sh")
for script in "${SCRIPTS[@]}"; do
  if [ -x "$script" ]; then
    echo "  ✅ $script 可执行"
  else
    echo "  ❌ $script 不可执行"
  fi
done

echo ""
echo "3. 后端文件检查..."
BACKEND_FILES=(
  "app/llm/prompts.py"
  "app/main.py"
  "requirements.txt"
)

for file in "${BACKEND_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "  ✅ $file"
  else
    echo "  ❌ $file 缺失"
  fi
done

echo ""
echo "4. 前端文件检查..."
FRONTEND_FILES=(
  "personachat/App.tsx"
  "personachat/index.html"
  "personachat/index.tsx"
  "personachat/lib/api.ts"
  "personachat/constants.ts"
)

for file in "${FRONTEND_FILES[@]}"; do
  if [ -f "$file" ]; then
    echo "  ✅ $file"
  else
    echo "  ❌ $file 缺失"
  fi
done

echo ""
echo "=========================================="
echo "✅ 验证完成！"
echo "=========================================="
echo ""
echo "下一步:"
echo "1. 配置 .env 文件（如未配置）"
echo "2. 运行 ./start-all.sh 启动应用"
echo "3. 访问 http://localhost:3000"
echo ""
