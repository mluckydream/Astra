"""
LLM Service using LiteLLM for unified multi-provider support
Supports: Anthropic, OpenAI, Google Gemini
"""
import asyncio
from typing import List, Dict, Any, Optional, AsyncGenerator
import structlog
from litellm import acompletion, ModelResponse
from litellm.exceptions import APIError, RateLimitError

from config import settings

logger = structlog.get_logger()


class LLMService:
    """
    Unified LLM service supporting multiple providers via LiteLLM
    
    Follows Suna/Kortix pattern for LLM integration
    """
    
    def __init__(self):
        self.default_provider = settings.default_llm_provider
        self.default_model = settings.default_model
        self._setup_api_keys()
    
    def _setup_api_keys(self) -> None:
        """Configure API keys for LiteLLM"""
        import os
        
        if settings.anthropic_api_key:
            os.environ["ANTHROPIC_API_KEY"] = settings.anthropic_api_key
        
        if settings.openai_api_key:
            os.environ["OPENAI_API_KEY"] = settings.openai_api_key
        
        if settings.gemini_api_key:
            os.environ["GEMINI_API_KEY"] = settings.gemini_api_key
        
        if settings.openai_base_url:
            os.environ["OPENAI_BASE_URL"] = settings.openai_base_url
    
    def _format_model_name(self, provider: str, model: Optional[str] = None) -> str:
        """
        Format model name for LiteLLM
        
        Args:
            provider: Provider name (anthropic, openai, gemini)
            model: Model name (optional, uses default if not provided)
        
        Returns:
            Formatted model string for LiteLLM
        """
        if model:
            return model
        
        if provider == "anthropic":
            return settings.default_model
        elif provider == "openai":
            return settings.openai_model
        elif provider == "gemini":
            return f"gemini/{settings.gemini_model}"
        
        return settings.default_model
    
    async def send_message(
        self,
        messages: List[Dict[str, str]],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 4096,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Send message to LLM and get response
        
        Args:
            messages: List of message dictionaries with 'role' and 'content'
            provider: LLM provider (anthropic, openai, gemini)
            model: Model name (optional)
            temperature: Sampling temperature
            max_tokens: Maximum tokens in response
            **kwargs: Additional parameters for LiteLLM
        
        Returns:
            Dictionary with 'content' and metadata
        """
        provider = provider or self.default_provider
        model_name = self._format_model_name(provider, model)
        
        logger.info(
            "Sending message to LLM",
            provider=provider,
            model=model_name,
            message_count=len(messages),
        )
        
        try:
            response: ModelResponse = await acompletion(
                model=model_name,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                **kwargs
            )
            
            content = response.choices[0].message.content
            
            logger.info(
                "LLM response received",
                provider=provider,
                model=model_name,
                tokens_used=response.usage.total_tokens if response.usage else None,
            )
            
            return {
                "content": content,
                "model": model_name,
                "provider": provider,
                "usage": {
                    "prompt_tokens": response.usage.prompt_tokens if response.usage else None,
                    "completion_tokens": response.usage.completion_tokens if response.usage else None,
                    "total_tokens": response.usage.total_tokens if response.usage else None,
                },
                "finish_reason": response.choices[0].finish_reason,
            }
        
        except RateLimitError as e:
            logger.error("LLM rate limit error", provider=provider, error=str(e))
            return {
                "error": "rate_limit",
                "message": "Rate limit exceeded. Please try again later.",
            }
        
        except APIError as e:
            logger.error("LLM API error", provider=provider, error=str(e))
            return {
                "error": "api_error",
                "message": f"API error: {str(e)}",
            }
        
        except Exception as e:
            logger.error("Unexpected LLM error", provider=provider, error=str(e), exc_info=e)
            return {
                "error": "unknown",
                "message": f"Unexpected error: {str(e)}",
            }
    
    async def stream_message(
        self,
        messages: List[Dict[str, str]],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 4096,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """
        Stream message response from LLM
        
        Args:
            messages: List of message dictionaries
            provider: LLM provider
            model: Model name
            temperature: Sampling temperature
            max_tokens: Maximum tokens in response
            **kwargs: Additional parameters
        
        Yields:
            Content chunks as they arrive
        """
        provider = provider or self.default_provider
        model_name = self._format_model_name(provider, model)
        
        logger.info(
            "Starting LLM stream",
            provider=provider,
            model=model_name,
            message_count=len(messages),
        )
        
        try:
            response = await acompletion(
                model=model_name,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                stream=True,
                **kwargs
            )
            
            async for chunk in response:
                if chunk.choices and chunk.choices[0].delta.content:
                    content = chunk.choices[0].delta.content
                    yield content
            
            logger.info("LLM stream completed", provider=provider, model=model_name)
        
        except RateLimitError as e:
            logger.error("LLM rate limit error during stream", provider=provider, error=str(e))
            yield f"Error: Rate limit exceeded - {str(e)}"
        
        except APIError as e:
            logger.error("LLM API error during stream", provider=provider, error=str(e))
            yield f"Error: API error - {str(e)}"
        
        except Exception as e:
            logger.error("Unexpected error during stream", provider=provider, error=str(e), exc_info=e)
            yield f"Error: {str(e)}"
    
    async def send_message_with_tools(
        self,
        messages: List[Dict[str, str]],
        tools: List[Dict[str, Any]],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Send message with tool definitions (function calling)
        
        Args:
            messages: Message history
            tools: List of tool definitions
            provider: LLM provider
            model: Model name
            **kwargs: Additional parameters
        
        Returns:
            Response with tool calls if any
        """
        provider = provider or self.default_provider
        model_name = self._format_model_name(provider, model)
        
        logger.info(
            "Sending message with tools",
            provider=provider,
            model=model_name,
            tool_count=len(tools),
        )
        
        try:
            response: ModelResponse = await acompletion(
                model=model_name,
                messages=messages,
                tools=tools,
                tool_choice="auto",
                **kwargs
            )
            
            message = response.choices[0].message
            
            result = {
                "content": message.content,
                "model": model_name,
                "provider": provider,
                "tool_calls": [],
            }
            
            # Extract tool calls if any
            if hasattr(message, 'tool_calls') and message.tool_calls:
                result["tool_calls"] = [
                    {
                        "id": tool_call.id,
                        "name": tool_call.function.name,
                        "arguments": tool_call.function.arguments,
                    }
                    for tool_call in message.tool_calls
                ]
                
                logger.info(
                    "Tool calls detected",
                    tool_count=len(result["tool_calls"]),
                    tools=[tc["name"] for tc in result["tool_calls"]],
                )
            
            return result
        
        except Exception as e:
            logger.error("Error in tool calling", provider=provider, error=str(e), exc_info=e)
            return {
                "error": "tool_call_error",
                "message": f"Error: {str(e)}",
            }


# Global LLM service instance
llm_service = LLMService()

