"""LLM Client封装：支持SophNet/OpenAI格式API"""
import os
import time
import asyncio
import json
from typing import Optional, AsyncIterator, Dict, Any, List
import httpx
import logging

logger = logging.getLogger(__name__)


class LLMClient:
    """LLM客户端，支持SophNet/OpenAI格式API调用"""

    def __init__(self):
        # 支持多种API Key环境变量
        api_key = os.getenv("API_KEY") or os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("API_KEY或ANTHROPIC_API_KEY环境变量未设置")
        
        self.api_key = api_key
        self.api_url = os.getenv("API_URL", "https://www.sophnet.com/api/open-apis/v1/chat/completions")
        self.model = os.getenv("MODEL", "DeepSeek-R1")
        self.timeout = int(os.getenv("LLM_TIMEOUT", "30"))
        self.max_retries = int(os.getenv("LLM_MAX_RETRIES", "3"))
        
        # HTTP客户端
        self.client = httpx.AsyncClient(
            timeout=self.timeout,
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
        )
        
        # 统计信息
        self.request_count = 0
        self.success_count = 0
        self.error_count = 0
        self.total_latency_ms = 0.0
        self.total_token_in = 0
        self.total_token_out = 0

    def _build_request_messages(self, messages: list, system: str) -> List[Dict]:
        """构建请求消息列表（将system prompt合并到messages中）"""
        request_messages = []
        # 添加system消息
        if system:
            request_messages.append({
                "role": "system",
                "content": system
            })
        # 添加对话消息
        for msg in messages:
            request_messages.append({
                "role": msg.get("role", "user"),
                "content": msg.get("content", "")
            })
        return request_messages

    async def _call_with_retry(
        self,
        messages: list,
        system: str,
        max_tokens: int = 4096,
        stream: bool = False
    ) -> Any:
        """带重试机制的API调用"""
        last_exception = None
        
        # 构建请求消息
        request_messages = self._build_request_messages(messages, system)
        
        # 构建请求体
        request_data = {
            "model": self.model,
            "messages": request_messages,
            "max_tokens": max_tokens
        }
        
        if stream:
            request_data["stream"] = True
        
        for attempt in range(self.max_retries):
            try:
                start_time = time.time()
                
                response = await asyncio.wait_for(
                    self.client.post(self.api_url, json=request_data),
                    timeout=self.timeout
                )
                
                # 检查HTTP状态码
                response.raise_for_status()
                
                latency_ms = (time.time() - start_time) * 1000
                self.request_count += 1
                self.success_count += 1
                self.total_latency_ms += latency_ms
                
                return response, latency_ms
                
            except asyncio.TimeoutError:
                last_exception = Exception(f"请求超时（{self.timeout}s）")
                logger.warning(f"LLM请求超时，尝试 {attempt + 1}/{self.max_retries}")
                if attempt < self.max_retries - 1:
                    wait_time = (2 ** attempt) * 0.5
                    await asyncio.sleep(wait_time)
                    continue
                
            except httpx.HTTPStatusError as e:
                error_code = e.response.status_code
                # 对429（限流）和5xx错误进行重试
                if error_code in [429, 500, 502, 503, 504] and attempt < self.max_retries - 1:
                    wait_time = (2 ** attempt) * 0.5  # 指数退避：0.5s, 1s, 2s
                    logger.warning(f"LLM请求失败（状态码: {error_code}），{wait_time:.1f}s后重试 ({attempt + 1}/{self.max_retries})")
                    await asyncio.sleep(wait_time)
                    last_exception = e
                    continue  # 继续下一次重试
                else:
                    # 最后一次尝试或非重试错误
                    last_exception = e
                    break  # 退出循环
                
            except Exception as e:
                last_exception = e
                if attempt < self.max_retries - 1:
                    wait_time = (2 ** attempt) * 0.5
                    logger.warning(f"LLM请求失败: {e}，{wait_time:.1f}s后重试 ({attempt + 1}/{self.max_retries})")
                    await asyncio.sleep(wait_time)
                    continue
                else:
                    break
        
        # 所有重试都失败
        self.request_count += 1
        self.error_count += 1
        raise last_exception or Exception("LLM请求失败")

    async def chat(
        self,
        messages: list,
        system: str,
        max_tokens: int = 4096
    ) -> tuple[str, Dict[str, Any]]:
        """
        非流式聊天
        
        Returns:
            (content, stats): 回复内容和统计信息
        """
        response, latency_ms = await self._call_with_retry(
            messages=messages,
            system=system,
            max_tokens=max_tokens,
            stream=False
        )
        
        # 解析响应（OpenAI格式）
        data = response.json()
        content = ""
        
        # 提取回复内容
        if "choices" in data and len(data["choices"]) > 0:
            choice = data["choices"][0]
            if "message" in choice:
                content = choice["message"].get("content", "")
            elif "text" in choice:
                content = choice["text"]
        
        # 提取token统计（如果API返回）
        usage = data.get("usage", {})
        token_in = usage.get("prompt_tokens", 0) or usage.get("input_tokens", 0)
        token_out = usage.get("completion_tokens", 0) or usage.get("output_tokens", 0)
        
        # 如果没有token统计，用字数估算（粗略：中文1字≈1.5 token，英文1词≈1.3 token）
        if token_in == 0:
            token_in = int(len(system) * 1.5 + sum(len(msg.get("content", "")) * 1.5 for msg in messages))
        if token_out == 0:
            token_out = int(len(content) * 1.5)
        
        self.total_token_in += token_in
        self.total_token_out += token_out
        
        stats = {
            "latency_ms": latency_ms,
            "token_in": token_in,
            "token_out": token_out,
            "status": "success"
        }
        
        return content, stats

    async def chat_stream(
        self,
        messages: list,
        system: str,
        max_tokens: int = 4096
    ) -> AsyncIterator[tuple[str, Optional[Dict[str, Any]]]]:
        """
        流式聊天
        
        Yields:
            (text_chunk, stats_or_none): 文本块和最终统计信息（最后一条）
        """
        start_time = time.time()
        full_content = ""
        
        try:
            response, _ = await self._call_with_retry(
                messages=messages,
                system=system,
                max_tokens=max_tokens,
                stream=True
            )
            
            # 解析SSE流式响应
            finished = False
            async for line in response.aiter_lines():
                if not line.strip():
                    continue
                
                # SSE格式：data: {...} 或 event: ... data: {...}
                if line.startswith("data: "):
                    data_str = line[6:].strip()  # 移除 "data: " 前缀
                    
                    # 检查是否是结束标记
                    if data_str == "[DONE]":
                        finished = True
                        break
                    
                    try:
                        data = json.loads(data_str)
                        
                        # 提取文本内容（OpenAI格式）
                        if "choices" in data and len(data["choices"]) > 0:
                            choice = data["choices"][0]
                            delta = choice.get("delta", {})
                            text = delta.get("content", "")
                            
                            if text:
                                full_content += text
                                yield text, None
                            
                            # 检查是否完成
                            finish_reason = choice.get("finish_reason")
                            if finish_reason:
                                finished = True
                                break
                                
                    except json.JSONDecodeError:
                        # 忽略无效的JSON行
                        continue
                
                # 也支持直接JSON格式（非SSE）
                elif line.startswith("{"):
                    try:
                        data = json.loads(line)
                        if "choices" in data and len(data["choices"]) > 0:
                            choice = data["choices"][0]
                            delta = choice.get("delta", {})
                            text = delta.get("content", "")
                            
                            if text:
                                full_content += text
                                yield text, None
                            
                            if choice.get("finish_reason"):
                                finished = True
                                break
                    except json.JSONDecodeError:
                        continue
            
            # 流式响应结束，发送最终统计
            if finished:
                latency_ms = (time.time() - start_time) * 1000
                
                # 估算token（流式API可能不返回usage）
                token_in = int(len(system) * 1.5 + sum(len(msg.get("content", "")) * 1.5 for msg in messages))
                token_out = int(len(full_content) * 1.5)
                
                self.total_token_in += token_in
                self.total_token_out += token_out
                
                stats = {
                    "latency_ms": latency_ms,
                    "token_in": token_in,
                    "token_out": token_out,
                    "status": "success"
                }
                
                yield "", stats
                    
        except Exception as e:
            latency_ms = (time.time() - start_time) * 1000
            logger.error(f"流式聊天失败: {e}", exc_info=True)
            stats = {
                "latency_ms": latency_ms,
                "token_in": 0,
                "token_out": 0,
                "status": "error",
                "error": str(e)
            }
            yield "", stats

    def get_stats(self) -> Dict[str, Any]:
        """获取统计信息"""
        return {
            "request_count": self.request_count,
            "success_count": self.success_count,
            "error_count": self.error_count,
            "success_rate": self.success_count / self.request_count if self.request_count > 0 else 0.0,
            "avg_latency_ms": self.total_latency_ms / self.request_count if self.request_count > 0 else 0.0,
            "token_in_total": self.total_token_in,
            "token_out_total": self.total_token_out
        }


# 全局LLM客户端实例
_llm_client: Optional[LLMClient] = None


def get_llm_client() -> LLMClient:
    """获取LLM客户端单例"""
    global _llm_client
    if _llm_client is None:
        _llm_client = LLMClient()
    return _llm_client
