# 前后端连接说明

## 已完成的修改

### 1. API配置 (`constants.ts`)
- ✅ 关闭了 `USE_MOCK_DATA`，启用真实API调用
- ✅ API地址设置为 `http://localhost:8000/api`

### 2. 类型定义 (`types.ts`)
- ✅ 更新了类型定义以匹配后端API响应格式
- ✅ `id` 字段从 `string` 改为 `number | string`（兼容处理）
- ✅ 添加了字段映射（`role_id` ↔ `roleId`, `created_at` ↔ `createdAt` 等）

### 3. API调用 (`lib/api.ts`)
- ✅ 添加了数据转换函数，将后端格式转换为前端格式
- ✅ 修复了所有API端点调用
- ✅ 流式API调用已正确配置（使用EventSource）

### 4. 组件更新 (`App.tsx`)
- ✅ 修复了角色ID类型问题
- ✅ 修复了头像显示逻辑
- ✅ 添加了错误处理

## 启动步骤

### 1. 启动后端服务

```bash
cd /Users/tang/GitProj/CharacterChat
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

确保后端服务运行在 `http://localhost:8000`

### 2. 启动前端服务

```bash
cd /Users/tang/GitProj/CharacterChat/personachat
npm install  # 如果还没安装依赖
npm run dev
```

前端服务将运行在 `http://localhost:3000`

### 3. 配置环境变量

确保后端有正确的 `.env` 文件：

```env
API_KEY=your_api_key_here
API_URL=https://www.sophnet.com/api/open-apis/v1/chat/completions
MODEL=DeepSeek-R1
CONTEXT_TURNS=10
LLM_TIMEOUT=30
LLM_MAX_RETRIES=3
LOG_LEVEL=INFO
```

## API端点映射

| 前端调用 | 后端端点 | 说明 |
|---------|---------|------|
| `api.getRoles()` | `GET /api/roles` | 获取所有角色 |
| `api.createSession(roleId)` | `POST /api/sessions` | 创建新会话 |
| `api.getSessions()` | `GET /api/sessions` | 获取所有会话 |
| `api.getSessionDetail(id)` | `GET /api/sessions/{id}` | 获取会话详情 |
| `api.clearSession(id)` | `POST /api/sessions/{id}/clear` | 清空会话 |
| `streamMessage()` | `GET /api/sessions/{id}/stream?message=...` | 流式聊天（SSE） |
| `api.getDebugState()` | `GET /api/debug/state` | 获取调试状态 |
| `api.getMetrics()` | `GET /api/metrics` | 获取指标 |

## 数据格式转换

### Role格式转换
```typescript
// 后端返回
{
  id: number,
  name: string,
  avatar_url: string,
  intro: string,
  ...
}

// 前端使用
{
  id: number,
  name: string,
  avatar: string,  // 从 avatar_url 转换
  intro: string,
  tagline: string,  // 从 intro 生成
  themeColor: string,  // 默认值
  ...
}
```

### Session格式转换
```typescript
// 后端返回
{
  id: number,
  role_id: number,
  updated_at: string,
  ...
}

// 前端使用
{
  id: number,
  roleId: number,  // 从 role_id 转换
  updatedAt: string,  // 从 updated_at 转换
  ...
}
```

### Message格式转换
```typescript
// 后端返回
{
  id: number,
  sender: 'user' | 'assistant' | 'system',
  content: string,
  created_at: string,
  ...
}

// 前端使用
{
  id: number,
  role: 'user' | 'assistant' | 'system',  // 从 sender 转换
  content: string,
  createdAt: string,  // 从 created_at 转换
  ...
}
```

## 流式API说明

前端使用 `EventSource` 接收SSE流式响应：

```typescript
const eventSource = new EventSource(`${API_BASE_URL}/sessions/${sessionId}/stream?message=${encodeURIComponent(message)}`);

eventSource.addEventListener('token', (e) => {
  const data = JSON.parse(e.data);
  onChunk(data.text);  // 接收文本块
});

eventSource.addEventListener('done', (e) => {
  const data = JSON.parse(e.data);
  onDone(data.message_id);  // 完成
  eventSource.close();
});

eventSource.addEventListener('error', (e) => {
  const data = JSON.parse((e as MessageEvent).data || '{}');
  onError(data.detail || 'Connection error');
  eventSource.close();
});
```

## 常见问题

### 1. CORS错误
如果遇到CORS错误，确保后端已启用CORS中间件（已在 `main.py` 中配置）

### 2. 连接失败
- 检查后端服务是否运行在 `http://localhost:8000`
- 检查前端API地址配置是否正确
- 查看浏览器控制台的错误信息

### 3. 数据格式不匹配
- 检查后端返回的数据格式
- 查看浏览器Network标签页的响应内容
- 检查数据转换函数是否正确

### 4. 流式输出不工作
- 确保后端SSE端点正确配置
- 检查EventSource是否正确处理事件
- 查看浏览器控制台是否有错误

## 测试步骤

1. 打开前端页面 `http://localhost:3000`
2. 应该能看到3个角色（小智、小艺、小勇）
3. 点击任意角色，创建会话
4. 发送消息，应该能看到流式回复
5. 检查浏览器控制台，确保没有错误

## 下一步

- [ ] 添加错误提示UI
- [ ] 优化加载状态显示
- [ ] 添加重试机制
- [ ] 优化移动端体验
