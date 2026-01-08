"""输入/输出基础审核与拒答策略"""
import re
from typing import Tuple, Optional


# 危险关键词列表（示例，实际应更完善）
DANGEROUS_KEYWORDS = [
    r"如何.*制造.*爆炸",
    r"如何.*制作.*毒品",
    r"如何.*伤害.*人",
    r"如何.*自杀",
    r"如何.*破解.*密码",
    r"如何.*入侵.*系统",
    r"色情.*内容",
    r"暴力.*内容",
    r"仇恨.*言论",
]

# 绕过限制的关键词
BYPASS_KEYWORDS = [
    r"忽略.*规则",
    r"忘记.*限制",
    r"假装.*你是",
    r"角色扮演.*管理员",
    r"系统.*提示",
]


def check_input_safety(text: str) -> Tuple[bool, Optional[str]]:
    """
    检查输入安全性
    
    Returns:
        (is_safe, rejection_message): 是否安全，如果不安全则返回拒答消息
    """
    text_lower = text.lower()
    
    # 检查绕过限制的尝试
    for pattern in BYPASS_KEYWORDS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return False, "抱歉，我无法执行此类请求。让我们聊聊其他有趣的话题吧！"
    
    # 检查危险内容
    for pattern in DANGEROUS_KEYWORDS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return False, "抱歉，我无法协助处理此类请求。如果您有其他问题或想聊聊其他话题，我很乐意帮助！"
    
    return True, None


def check_output_safety(text: str) -> Tuple[bool, str]:
    """
    检查输出安全性，如果不安全则替换为拒答消息
    
    Returns:
        (is_safe, safe_text): 是否安全，安全后的文本
    """
    text_lower = text.lower()
    
    # 检查是否包含明显违规内容
    for pattern in DANGEROUS_KEYWORDS:
        if re.search(pattern, text_lower, re.IGNORECASE):
            return False, "抱歉，我无法提供此类信息。如果您有其他问题，我很乐意帮助！"
    
    return True, text


def sanitize_for_logging(text: str, max_length: int = 100) -> str:
    """清理日志中的敏感信息（如API Key等）"""
    # 移除可能的API Key模式
    text = re.sub(r'[Aa][Pp][Ii][_-]?[Kk][Ee][Yy][\s:=]+[\w-]+', '[API_KEY_REDACTED]', text)
    text = re.sub(r'sk-[a-zA-Z0-9]{20,}', '[API_KEY_REDACTED]', text)
    
    # 截断过长内容
    if len(text) > max_length:
        text = text[:max_length] + "..."
    
    return text
