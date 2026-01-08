# CharacterChat - 多智能体对话系统

<div align="center">

**🤖 与AI角色深度对话，创建智能体群聊，体验多智能体自主讨论**

[![Python](https://img.shields.io/badge/Python-3.10-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-green.svg)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue.svg)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

[功能特性](#功能特性) • [快速开始](#快速开始) • [使用指南](#使用指南) • [API文档](#api文档) • [开发指南](#开发指南)

</div>

---

## 📖 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [技术栈](#技术栈)
- [系统架构](#系统架构)
- [快速开始](#快速开始)
- [使用指南](#使用指南)
- [API文档](#api文档)
- [开发指南](#开发指南)
- [故障排除](#故障排除)
- [更新日志](#更新日志)
- [贡献指南](#贡献指南)
- [许可证](#许可证)

---

## 项目简介

CharacterChat 是一个创新的多智能体对话平台，让您可以：

- 🎭 **与预设或自定义的AI角色进行一对一深度对话**
- 👥 **创建群聊，让多个AI智能体一起讨论话题**
- 🤖 **启动自动对话模式，观看智能体们自主讨论**
- 💾 **每个智能体都有独立的记忆和个性**
- 🎨 **完全自定义角色属性、性格和对话风格**

### 核心亮点

✨ **智能体记忆系统** - 每个AI角色保持独立的对话记忆  
🎲 **随机发言顺序** - 群聊中智能体不按固定顺序发言  
⚡ **实时流式输出** - 看到AI"打字"的过程  
🎯 **群聊成员管理** - 动态添加/移除智能体成员  
🔄 **自动对话模式** - 智能体们自主讨论直到打断  
🌓 **深色/浅色主题** - 完美的视觉体验  

---

## 功能特性

### 1. 🎭 角色管理

#### 预设角色
- **小智** - 聪明的AI助手，擅长技术和编程
- **小勇** - 活力健身教练，专注健康生活
- **小糖** - 温暖的生活顾问

#### 自定义角色
- ✅ 创建自己的AI角色
- ✅ 设置角色名称、头像（16个emoji可选）
- ✅ 定义角色简介、世界观、对话风格、行为边界
- ✅ 编辑和删除角色

### 2. 💬 一对一对话

- 📝 **深度对话** - 与单个智能体进行专注的一对一交流
- 💾 **对话记忆** - 智能体记住之前的对话内容
- 🎨 **Markdown支持** - 代码高亮、列表、表格等
- 📊 **实时统计** - 查看每个会话的消息数、token使用量
- 🗑️ **会话管理** - 创建、切换、删除对话会话

### 3. 👥 群聊功能

#### 基础群聊
- ✅ 创建群聊，选择多个已有的智能体对话
- ✅ 用户发言后，所有智能体依次回复
- ✅ 每个智能体基于自己的记忆回答
- ✅ 智能体能看到群聊中其他人的发言

#### 成员管理
- ➕ **拉人** - 动态添加新的智能体到群聊
- ➖ **踢人** - 移除不需要的智能体成员
- 📢 **系统通知** - 所有人看到"XXX加入/离开群聊"
- 🔒 **保护机制** - 不能移除最后一个成员

#### 自动对话模式 ⭐
- 🤖 **启动自动对话** - 输入话题，智能体们自动讨论
- 🎲 **随机发言** - 不按固定顺序，更自然的对话流
- ♾️ **持续对话** - 直到用户打断或达到最大轮次
- ⏸️ **随时打断** - 一键停止自动对话
- 🎯 **智能选择** - 避免同一智能体连续发言

### 4. 🎨 界面功能

- 🌓 **主题切换** - 深色/浅色模式，持久化保存
- 📱 **响应式设计** - 完美适配桌面和移动端
- 🎭 **精美动画** - 流畅的过渡效果
- 📊 **调试面板** - 实时查看会话统计数据
- 🔄 **热重载** - 开发时自动刷新

### 5. 🔧 技术特性

- ⚡ **Server-Sent Events (SSE)** - 高效的流式传输
- 💾 **SQLite数据库** - 轻量级本地存储
- 🔐 **类型安全** - TypeScript + Pydantic
- 📝 **结构化日志** - 完整的操作追踪
- 📊 **指标收集** - 请求统计、性能监控

---

## 技术栈

### 后端

| 技术 | 版本 | 用途 |
|------|------|------|
| **Python** | 3.10+ | 主要编程语言 |
| **FastAPI** | 0.104+ | Web框架，API服务 |
| **SQLAlchemy** | 2.0+ | ORM，数据库操作 |
| **Pydantic** | 2.0+ | 数据验证和序列化 |
| **SQLite** | 3.x | 数据库 |
| **httpx** | 0.25+ | 异步HTTP客户端 |
| **uvicorn** | 0.24+ | ASGI服务器 |

### 前端

| 技术 | 版本 | 用途 |
|------|------|------|
| **React** | 18.2+ | UI框架 |
| **TypeScript** | 5.2+ | 类型系统 |
| **Vite** | 5.0+ | 构建工具 |
| **Tailwind CSS** | 3.3+ | CSS框架 |
| **Framer Motion** | 10.16+ | 动画库 |
| **Wouter** | 3.0+ | 路由 |
| **ReactMarkdown** | 9.0+ | Markdown渲染 |
| **Lucide React** | 0.294+ | 图标库 |

### LLM支持

- **SophNet API** (默认)
- **OpenAI API** (兼容)
- **任何OpenAI格式的API**

---

## 系统架构

```
CharacterChat/
├── Frontend (React + TypeScript)
│   ├── 首页 - 角色选择
│   ├── 聊天页 - 一对一对话
│   ├── 群聊列表页
│   └── 群聊对话页
│
├── Backend (FastAPI + Python)
│   ├── RESTful API
│   ├── SSE流式输出
│   └── SQLite数据库
│
└── LLM Integration
    ├── 异步流式调用
    ├── 重试机制
    └── Token统计
```

### 数据流

```
用户输入
  ↓
前端 (React)
  ↓ HTTP/SSE
后端 (FastAPI)
  ↓
LLM API
  ↓ 流式响应
后端处理
  ↓ SSE推送
前端实时显示
  ↓
保存到数据库
```

### 数据库设计

```sql
roles (角色表)
├── id, name, avatar_url
├── intro, worldview, style, boundaries
└── created_at, updated_at

sessions (会话表)
├── id, role_id, title
└── created_at, updated_at

messages (消息表)
├── id, session_id, role_id
├── sender, content
└── created_at

group_chats (群聊表)
├── id, title, description
└── created_at, updated_at

group_chat_sessions (群聊-会话关联表)
├── id, group_chat_id, session_id
└── join_order, created_at

group_chat_messages (群聊消息表)
├── id, group_chat_id
├── session_id, role_id
├── sender, content
└── created_at
```

---

## 快速开始

### 前置要求

- **Python** 3.10+
- **Node.js** 18+
- **npm** 或 **yarn**
- **LLM API Key** (SophNet/OpenAI)

### 安装步骤

#### 1. 克隆项目

```bash
git clone https://github.com/yourusername/CharacterChat.git
cd CharacterChat
```

#### 2. 配置环境变量

创建 `.env` 文件：

```bash
# LLM API配置
API_KEY=your_api_key_here
API_URL=https://www.sophnet.com/api/open-apis/v1/chat/completions
MODEL=DeepSeek-R1

# 可选配置
LLM_TIMEOUT=30
LLM_MAX_RETRIES=3
```

#### 3. 安装后端依赖

```bash
# 使用pip
pip install -r requirements.txt

# 或使用conda
conda env create -f environment.yml
conda activate CharacterChat
```

#### 4. 安装前端依赖

```bash
cd personachat
npm install
```

#### 5. 启动应用

**方式1: 使用启动脚本（推荐）**

```bash
# 返回项目根目录
cd ..

# 启动后端
./start.sh

# 新开终端，启动前端
cd personachat
npm run dev
```

**方式2: 手动启动**

```bash
# 终端1: 启动后端
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 终端2: 启动前端
cd personachat
npm run dev
```

#### 6. 访问应用

- **前端**: http://localhost:3000
- **后端API**: http://localhost:8000
- **API文档**: http://localhost:8000/docs

---

## 使用指南

### 基础使用

#### 1. 与AI角色一对一对话

1. 打开首页 `http://localhost:3000`
2. 选择一个预设角色（小智、小勇等）
3. 开始对话！
4. 查看侧边栏的所有对话历史
5. 点击 ➕ 按钮创建新对话

#### 2. 创建自定义角色

1. 首页点击 **"创建自定义角色"**
2. 选择emoji头像（16个可选）
3. 填写信息：
   - **名称**: 角色的名字
   - **简介**: 角色的简短描述 *（必填）*
   - **世界观**: 角色的背景故事（可选）
   - **对话风格**: 说话方式特点（可选）
   - **角色边界**: 行为限制（可选）
4. 点击 **"创建角色"**
5. 新角色出现在首页

#### 3. 创建群聊

**前置条件**: 先创建至少2个智能体对话

1. 在任意聊天界面，点击侧边栏 **"👥 创建群聊"**
2. 填写群聊信息：
   - **标题**: 群聊名称
   - **描述**: 群聊目的（可选）
3. **选择智能体**: 至少选择2个已有的对话
4. 点击 **"创建群聊"**
5. 进入群聊开始对话

#### 4. 群聊对话

**正常模式**:
1. 输入消息
2. 点击 **"发送"** 或按 **回车**
3. 智能体们依次回复

**自动对话模式** ⭐:
1. 输入话题（例如："讨论AI的未来"）
2. 点击 **"🤖 自动对话"** 或按 **Shift + 回车**
3. 观看智能体们自动讨论
4. 点击 **"打断"** 随时停止

#### 5. 管理群聊成员

1. 点击右上角 **"成员 (N)"**
2. **拉人**: 点击 **"拉人"** → 选择智能体
3. **踢人**: 悬停成员 → 点击 **"踢出"**
4. 系统会显示通知消息

### 高级功能

#### 调试面板

在聊天界面点击 **Terminal** 图标查看：
- 消息统计（用户/AI消息数）
- Token使用量估算
- 字符数统计
- 会话时长

#### 主题切换

点击右上角 **🌓** 图标切换深色/浅色模式。

#### 删除功能

- **删除角色**: 悬停角色卡片 → 点击 🗑️
- **删除对话**: 悬停对话列表项 → 点击 🗑️
- **删除群聊**: 悬停群聊卡片 → 点击 🗑️

---

## API文档

### 基础信息

- **Base URL**: `http://localhost:8000/api`
- **认证**: 无（本地应用）
- **响应格式**: JSON
- **流式输出**: Server-Sent Events (SSE)

### 角色管理

#### 获取所有角色
```http
GET /roles
```

**响应示例**:
```json
[
  {
    "id": 1,
    "name": "小智",
    "avatar_url": "data:image/svg+xml,...",
    "intro": "我是小智...",
    "worldview": "...",
    "style": "...",
    "boundaries": "...",
    "created_at": "2026-01-08T10:00:00Z"
  }
]
```

#### 创建角色
```http
POST /roles
Content-Type: application/json

{
  "name": "新角色",
  "avatar_url": "data:image/svg+xml,...",
  "intro": "角色简介",
  "worldview": "世界观",
  "style": "对话风格",
  "boundaries": "行为边界"
}
```

#### 更新角色
```http
PUT /roles/{role_id}
Content-Type: application/json

{
  "name": "更新后的名称",
  ...
}
```

#### 删除角色
```http
DELETE /roles/{role_id}
```

### 会话管理

#### 创建会话
```http
POST /sessions
Content-Type: application/json

{
  "role_id": 1
}
```

#### 获取会话列表
```http
GET /sessions
```

#### 获取会话详情
```http
GET /sessions/{session_id}
```

#### 删除会话
```http
DELETE /sessions/{session_id}
```

#### 流式对话
```http
GET /sessions/{session_id}/stream?message=你好
Accept: text/event-stream
```

**事件格式**:
```
event: token
data: {"text": "你"}

event: token
data: {"text": "好"}

event: done
data: {"message_id": "123"}
```

### 群聊管理

#### 创建群聊
```http
POST /group-chats
Content-Type: application/json

{
  "title": "技术讨论群",
  "description": "讨论技术话题",
  "session_ids": [1, 2, 3]
}
```

#### 获取群聊列表
```http
GET /group-chats
```

#### 获取群聊详情
```http
GET /group-chats/{group_chat_id}
```

#### 删除群聊
```http
DELETE /group-chats/{group_chat_id}
```

#### 添加成员
```http
POST /group-chats/{group_chat_id}/members?session_id=4
```

#### 移除成员
```http
DELETE /group-chats/{group_chat_id}/members/{session_id}
```

#### 群聊流式对话
```http
GET /group-chats/{group_chat_id}/stream?message=大家好
Accept: text/event-stream
```

#### 自动对话
```http
GET /group-chats/{group_chat_id}/auto-chat?initial_message=讨论AI&max_turns=20
Accept: text/event-stream
```

**事件类型**:
- `user_message` - 用户消息
- `agent_start` - 智能体开始发言
- `agent_chunk` - 智能体回复片段
- `agent_complete` - 智能体完成发言
- `all_complete` - 所有智能体完成

---

## 开发指南

### 项目结构

```
CharacterChat/
├── app/                      # 后端代码
│   ├── main.py              # FastAPI应用入口
│   ├── db.py                # 数据库配置
│   ├── models.py            # SQLAlchemy模型
│   ├── schemas.py           # Pydantic schemas
│   ├── routes/              # API路由
│   │   ├── roles.py         # 角色路由
│   │   ├── sessions.py      # 会话路由
│   │   ├── chat.py          # 对话路由
│   │   ├── group_chats.py   # 群聊路由
│   │   ├── debug.py         # 调试路由
│   │   └── metrics.py       # 指标路由
│   ├── services/            # 业务逻辑
│   │   └── chat_service.py  # 对话服务
│   ├── llm/                 # LLM集成
│   │   ├── client.py        # LLM客户端
│   │   └── prompts.py       # 提示词模板
│   └── observability/       # 可观测性
│       ├── logger.py        # 日志系统
│       └── metrics.py       # 指标收集
│
├── personachat/             # 前端代码
│   ├── src/
│   │   ├── App.tsx          # 主应用组件
│   │   ├── lib/
│   │   │   └── api.ts       # API客户端
│   │   ├── types.ts         # TypeScript类型
│   │   ├── constants.ts     # 常量定义
│   │   └── components/      # React组件
│   │       └── DebugDrawer.tsx
│   ├── index.html           # HTML模板
│   ├── index.css            # 全局样式
│   ├── package.json         # 依赖配置
│   └── vite.config.ts       # Vite配置
│
├── .env                     # 环境变量（需创建）
├── requirements.txt         # Python依赖
├── start.sh                 # 启动脚本
└── README.md               # 本文件
```

### 添加新角色

编辑 `app/llm/prompts.py`:

```python
PREDEFINED_ROLES = [
    {
        "name": "新角色",
        "avatar_url": "data:image/svg+xml,...",
        "intro": "角色简介",
        "worldview": "世界观设定",
        "style": "对话风格",
        "boundaries": "行为边界"
    },
    # ... 其他角色
]
```

### 自定义LLM提供商

修改 `.env` 文件：

```bash
# 使用OpenAI
API_KEY=sk-...
API_URL=https://api.openai.com/v1/chat/completions
MODEL=gpt-4

# 使用其他兼容服务
API_KEY=your_key
API_URL=https://your-endpoint/v1/chat/completions
MODEL=your_model
```

### 数据库迁移

添加新表后运行：

```bash
python migrate_db.py
```

或删除数据库重建：

```bash
rm character_chat.db
./start.sh
```

### 前端开发

```bash
cd personachat

# 开发模式（热重载）
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview

# 类型检查
npm run type-check

# 代码格式化
npm run format
```

---

## 故障排除

### 常见问题

#### 1. 后端启动失败

**问题**: `ModuleNotFoundError: No module named 'fastapi'`

**解决**:
```bash
pip install -r requirements.txt
```

#### 2. 前端编译错误

**问题**: `Cannot find module '@/lib/api'`

**解决**:
```bash
cd personachat
rm -rf node_modules package-lock.json
npm install
```

#### 3. API连接失败

**问题**: 前端显示 "Connection error"

**检查**:
1. 后端是否运行: `curl http://localhost:8000/health`
2. 环境变量是否正确: 检查 `.env` 文件
3. API Key是否有效

#### 4. 群聊消息显示在单聊中

**问题**: 群聊的消息出现在一对一对话中

**解决**: 这是老版本的bug，已修复。请确保使用最新代码并重启后端。

#### 5. 数据库错误

**问题**: `no such table: group_chats`

**解决**:
```bash
# 运行迁移
python migrate_db.py

# 或重建数据库
rm character_chat.db
./start.sh
```

### 调试技巧

#### 查看后端日志

```bash
# 查看实时日志
tail -f nohup.out

# 搜索错误
grep "ERROR" nohup.out
```

#### 查看数据库

```bash
sqlite3 character_chat.db

# SQL查询示例
.tables
SELECT * FROM roles;
SELECT * FROM sessions LIMIT 10;
SELECT * FROM group_chats;
```

#### 前端调试

打开浏览器开发者工具 (F12):
- **Console**: 查看JavaScript错误
- **Network**: 检查API请求
- **Application**: 查看localStorage

---

## 更新日志

### v1.0.0 (2026-01-08)

#### 🎉 初始发布

**核心功能**:
- ✅ 一对一AI对话
- ✅ 自定义角色创建
- ✅ 多智能体群聊
- ✅ 群聊成员管理（拉人/踢人）
- ✅ 自动对话模式
- ✅ 深色/浅色主题
- ✅ 实时流式输出
- ✅ 完整的CRUD操作

**技术实现**:
- ✅ FastAPI后端
- ✅ React + TypeScript前端
- ✅ SQLite数据库
- ✅ SSE流式传输
- ✅ 响应式设计

**已修复的问题**:
- 修复群聊消息泄露到单聊
- 修复ReactMarkdown className错误
- 修复主题切换不持久化
- 修复角色删除逻辑
- 优化暗色模式对比度

---

## 贡献指南

我们欢迎任何形式的贡献！

### 如何贡献

1. **Fork** 项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 **Pull Request**

### 代码规范

**Python**:
- 遵循 PEP 8
- 使用类型提示
- 添加docstrings

**TypeScript**:
- 使用 ESLint
- 严格的类型检查
- 组件使用函数式写法

### 提交信息规范

```
<type>: <subject>

<body>
```

**类型**:
- `feat`: 新功能
- `fix`: Bug修复
- `docs`: 文档更新
- `style`: 代码格式
- `refactor`: 重构
- `test`: 测试
- `chore`: 构建/工具

---

## 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

---

## 致谢

### 技术栈

- [FastAPI](https://fastapi.tiangolo.com/) - 现代Python Web框架
- [React](https://reactjs.org/) - UI库
- [Tailwind CSS](https://tailwindcss.com/) - CSS框架
- [Framer Motion](https://www.framer.com/motion/) - 动画库
- [Lucide](https://lucide.dev/) - 图标库

### 灵感来源

- ChatGPT - 对话式AI的先驱
- Character.AI - 角色扮演对话
- Discord - 群聊和频道设计

---

## 联系方式

- **Issues**: [GitHub Issues](https://github.com/yourusername/CharacterChat/issues)
- **Email**: your.email@example.com
- **Twitter**: [@yourhandle](https://twitter.com/yourhandle)

---

<div align="center">

**⭐ 如果这个项目对您有帮助，请给我们一个星标！**

Made with ❤️ by the CharacterChat Team

</div>
