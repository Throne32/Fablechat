# 贡献指南

感谢您考虑为 CharacterChat 做出贡献！

## 🌟 如何贡献

### 报告Bug

如果您发现了Bug，请通过 [GitHub Issues](https://github.com/yourusername/CharacterChat/issues) 报告：

1. **搜索已有Issue** - 确保问题尚未被报告
2. **创建新Issue** - 提供以下信息：
   - 清晰的标题和描述
   - 重现步骤
   - 预期行为 vs 实际行为
   - 截图（如适用）
   - 环境信息（OS、Python版本、Node版本）
   - 错误日志

### 提出新功能

1. 先在Issue中讨论您的想法
2. 等待社区和维护者的反馈
3. 获得批准后再开始实现

### 提交代码

#### 1. Fork 项目

点击 GitHub 页面右上角的 "Fork" 按钮

#### 2. 克隆您的Fork

```bash
git clone https://github.com/your-username/CharacterChat.git
cd CharacterChat
```

#### 3. 创建分支

```bash
git checkout -b feature/your-feature-name
# 或
git checkout -b fix/your-bug-fix
```

#### 4. 配置开发环境

```bash
# 后端
pip install -r requirements.txt
cp .env.example .env
# 编辑 .env 添加您的API密钥

# 前端
cd personachat
npm install
```

#### 5. 进行更改

- 编写清晰、可维护的代码
- 遵循项目的代码风格
- 添加必要的测试
- 更新相关文档

#### 6. 测试您的更改

```bash
# 后端测试
python -m pytest

# 前端测试
cd personachat
npm run test

# 手动测试
./start.sh
cd personachat && npm run dev
```

#### 7. 提交更改

```bash
git add .
git commit -m "feat: add amazing feature"
```

**提交信息规范**:

```
<type>: <subject>

<body>

<footer>
```

**类型 (type)**:
- `feat`: 新功能
- `fix`: Bug修复
- `docs`: 文档更新
- `style`: 代码格式（不影响代码运行）
- `refactor`: 重构
- `test`: 测试相关
- `chore`: 构建过程或辅助工具的变动

**示例**:
```
feat: add auto chat mode to group chats

- Implement random speaker selection
- Add auto chat streaming endpoint
- Create UI controls for starting/stopping

Closes #123
```

#### 8. 推送到您的Fork

```bash
git push origin feature/your-feature-name
```

#### 9. 创建Pull Request

1. 访问您的Fork页面
2. 点击 "Pull Request"
3. 选择您的分支
4. 填写PR描述：
   - 更改的内容和原因
   - 相关Issue号
   - 测试方法
   - 截图（如适用）

## 📝 代码规范

### Python代码

遵循 [PEP 8](https://pep8.org/)：

```python
# 好的例子
def create_group_chat(title: str, session_ids: List[int]) -> GroupChat:
    """
    创建群聊
    
    Args:
        title: 群聊标题
        session_ids: 会话ID列表
        
    Returns:
        创建的群聊对象
        
    Raises:
        ValueError: 如果参数无效
    """
    if not title:
        raise ValueError("标题不能为空")
    
    # 实现...
    return group_chat
```

**要点**:
- 使用类型提示
- 编写清晰的docstrings
- 函数和变量使用snake_case
- 类使用PascalCase
- 常量使用UPPER_SNAKE_CASE
- 每行不超过100字符

### TypeScript/React代码

遵循项目的ESLint配置：

```typescript
// 好的例子
interface GroupChatProps {
  groupChatId: number;
  onClose: () => void;
}

export const GroupChatPage: React.FC<GroupChatProps> = ({ 
  groupChatId, 
  onClose 
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  
  const handleSend = async () => {
    // 实现...
  };
  
  return (
    <div className="flex flex-col">
      {/* JSX */}
    </div>
  );
};
```

**要点**:
- 使用函数组件和Hooks
- 明确的TypeScript类型
- 组件使用PascalCase
- 函数和变量使用camelCase
- Props接口命名为`<Component>Props`
- 适当的解构

### Git提交

**好的提交**:
```
feat: implement group chat auto-chat mode

- Add backend streaming endpoint
- Implement random speaker selection
- Create frontend UI controls
- Add interrupt functionality

Closes #45
```

**不好的提交**:
```
update files
```

## 🧪 测试

### 编写测试

#### 后端测试

```python
# tests/test_group_chats.py
def test_create_group_chat():
    """测试创建群聊"""
    data = {
        "title": "测试群聊",
        "session_ids": [1, 2]
    }
    response = client.post("/api/group-chats", json=data)
    assert response.status_code == 200
    assert response.json()["title"] == "测试群聊"
```

#### 前端测试

```typescript
// GroupChat.test.tsx
import { render, screen } from '@testing-library/react';
import { GroupChatPage } from './GroupChatPage';

test('renders group chat page', () => {
  render(<GroupChatPage groupChatId={1} />);
  const element = screen.getByText(/群聊/i);
  expect(element).toBeInTheDocument();
});
```

### 运行测试

```bash
# 后端
pytest

# 前端
cd personachat
npm test
```

## 📚 文档

### 更新文档

如果您的更改影响了：
- API行为
- 用户界面
- 配置选项
- 使用方式

请更新相应的文档：
- `README.md` - 主要文档
- `CHANGELOG.md` - 更新日志
- `docs/` - 详细文档
- 代码注释

### 文档风格

- 使用清晰、简洁的语言
- 提供示例
- 包含截图（如适用）
- 保持格式一致

## 🔍 代码审查

Pull Request将经过以下审查：

1. **代码质量**
   - 遵循代码规范
   - 没有明显的bug
   - 适当的错误处理

2. **测试**
   - 包含相关测试
   - 测试覆盖率良好
   - 所有测试通过

3. **文档**
   - 代码有注释
   - 更新了相关文档
   - API变更有说明

4. **性能**
   - 没有明显的性能问题
   - 合理的资源使用

5. **安全**
   - 没有安全漏洞
   - 输入验证完善

## 🎯 优先级

我们特别欢迎以下贡献：

### 高优先级
- 🐛 Bug修复
- 📚 文档改进
- ♿ 可访问性改进
- 🌐 国际化支持

### 中优先级
- ✨ 新功能
- ⚡ 性能优化
- 🎨 UI/UX改进

### 低优先级
- 🔧 重构
- 🧹 代码清理

## 💡 开发提示

### 调试技巧

```bash
# 后端日志
tail -f nohup.out

# 查看数据库
sqlite3 character_chat.db
.tables
SELECT * FROM group_chats;

# 前端调试
# 使用浏览器DevTools
# React DevTools扩展
```

### 常用命令

```bash
# 重启后端
./start.sh

# 清空数据库
rm character_chat.db
./start.sh

# 前端开发
cd personachat
npm run dev

# 类型检查
npm run type-check

# 构建
npm run build
```

## 🤝 社区准则

### 行为准则

- 友善和尊重
- 包容不同观点
- 建设性的批评
- 关注对项目最有利的事情

### 沟通

- Issue讨论 - 功能建议、bug报告
- Pull Request - 代码审查、实现讨论
- Discussions - 一般性讨论、问答

## 📞 获取帮助

如果您需要帮助：

1. 查看现有文档
2. 搜索已关闭的Issue
3. 在Discussions中提问
4. 创建新Issue

## 🎉 致谢

感谢所有贡献者！您的贡献让CharacterChat变得更好。

---

再次感谢您的贡献！ 🙏
