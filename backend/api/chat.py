"""
Chat API endpoints with SSE streaming support
Following Suna/Kortix architecture pattern
"""
import json
import asyncio
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
import structlog

from services.llm_service import llm_service
from core.redis_client import redis_client
from tools.tool_executor import tool_executor

logger = structlog.get_logger()
router = APIRouter()


# ----- Request/Response Models -----

class Message(BaseModel):
    """Chat message model"""
    role: str = Field(..., description="Message role: user, assistant, or system")
    content: str = Field(..., description="Message content")
    timestamp: Optional[str] = Field(None, description="Message timestamp")


class ChatRequest(BaseModel):
    """Chat request model"""
    messages: List[Message] = Field(..., description="Conversation history")
    provider: Optional[str] = Field(None, description="LLM provider (anthropic, openai, gemini)")
    model: Optional[str] = Field(None, description="Model name")
    temperature: float = Field(0.7, ge=0.0, le=2.0, description="Sampling temperature")
    max_tokens: int = Field(4096, ge=1, le=100000, description="Maximum tokens")
    stream: bool = Field(True, description="Enable streaming response")
    use_tools: bool = Field(False, description="Enable tool calling")


class ChatResponse(BaseModel):
    """Chat response model (non-streaming)"""
    content: str = Field(..., description="Assistant response")
    model: str = Field(..., description="Model used")
    provider: str = Field(..., description="Provider used")
    usage: dict = Field(default_factory=dict, description="Token usage")
    tool_calls: Optional[List[dict]] = Field(None, description="Tool calls made")
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


# ----- Helper Functions -----

async def format_sse_message(event: str, data: dict) -> str:
    """
    Format Server-Sent Events message
    
    Args:
        event: Event type
        data: Event data
    
    Returns:
        Formatted SSE message
    """
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


async def stream_chat_response(
    messages: List[Message],
    provider: Optional[str],
    model: Optional[str],
    temperature: float,
    max_tokens: int,
    session_id: str,
    use_tools: bool = False,
) -> StreamingResponse:
    """
    Stream chat response via SSE with tool calling support
    
    Args:
        messages: Conversation history
        provider: LLM provider
        model: Model name
        temperature: Sampling temperature
        max_tokens: Maximum tokens
        session_id: Session identifier
        use_tools: Enable tool calling
    """
    
    async def event_generator():
        """Generate SSE events with tool call support"""
        try:
            # Convert messages to LLM format
            llm_messages = [
                {"role": msg.role, "content": msg.content}
                for msg in messages
            ]
            
            # Send start event
            yield await format_sse_message("start", {
                "session_id": session_id,
                "provider": provider or llm_service.default_provider,
                "model": model or llm_service.default_model,
                "use_tools": use_tools,
            })
            
            # If tools enabled, use tool calling mode
            if use_tools:
                # Get tool definitions
                tools = tool_executor.get_tool_definitions()
                
                # Send tools event
                yield await format_sse_message("tools_loaded", {
                    "tool_count": len(tools),
                    "tools": [t["function"]["name"] for t in tools],
                })
                
                # Call LLM with tools
                response = await llm_service.send_message_with_tools(
                    messages=llm_messages,
                    tools=tools,
                    provider=provider,
                    model=model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                )
                
                # Send initial response
                if response.get("content"):
                    yield await format_sse_message("chunk", {
                        "content": response["content"],
                    })
                
                # Handle tool calls
                if response.get("tool_calls"):
                    for tool_call in response["tool_calls"]:
                        # Send tool call start event
                        yield await format_sse_message("tool_call_start", {
                            "tool_name": tool_call["name"],
                            "tool_id": tool_call["id"],
                            "arguments": tool_call["arguments"],
                        })
                        
                        # Execute tool
                        try:
                            result = await tool_executor.execute_tool(
                                tool_name=tool_call["name"],
                                arguments=json.loads(tool_call["arguments"]),
                            )
                            
                            # Send tool result
                            yield await format_sse_message("tool_call_result", {
                                "tool_name": tool_call["name"],
                                "tool_id": tool_call["id"],
                                "result": result,
                                "success": result.get("success", True),
                            })
                            
                            # Add result to conversation
                            llm_messages.append({
                                "role": "assistant",
                                "content": response.get("content", ""),
                                "tool_calls": response.get("tool_calls"),
                            })
                            llm_messages.append({
                                "role": "tool",
                                "tool_call_id": tool_call["id"],
                                "content": json.dumps(result),
                            })
                        
                        except Exception as e:
                            logger.error("Tool execution failed", tool=tool_call["name"], error=str(e))
                            yield await format_sse_message("tool_call_error", {
                                "tool_name": tool_call["name"],
                                "tool_id": tool_call["id"],
                                "error": str(e),
                            })
                    
                    # Get final response after tool execution
                    final_response = await llm_service.send_message(
                        messages=llm_messages,
                        provider=provider,
                        model=model,
                        temperature=temperature,
                        max_tokens=max_tokens,
                    )
                    
                    if final_response.get("content"):
                        yield await format_sse_message("chunk", {
                            "content": "\n\n" + final_response["content"],
                        })
            
            else:
                # Standard streaming without tools
                full_content = ""
                async for chunk in llm_service.stream_message(
                    messages=llm_messages,
                    provider=provider,
                    model=model,
                    temperature=temperature,
                    max_tokens=max_tokens,
                ):
                    full_content += chunk
                    
                    # Send chunk event
                    yield await format_sse_message("chunk", {
                        "content": chunk,
                    })
                    
                    # Store in Redis for recovery
                    await redis_client.rpush(f"chat_stream:{session_id}", chunk)
            
            # Send completion event
            yield await format_sse_message("done", {
                "timestamp": datetime.utcnow().isoformat(),
            })
            
            # Set expiration for Redis data (1 hour)
            await redis_client.client.expire(f"chat_stream:{session_id}", 3600)
        
        except Exception as e:
            logger.error("Streaming error", session_id=session_id, error=str(e), exc_info=e)
            yield await format_sse_message("error", {
                "error": str(e),
                "timestamp": datetime.utcnow().isoformat(),
            })
    
    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",  # Disable nginx buffering
        },
    )


# ----- API Endpoints -----

@router.post("/send", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    """
    Send chat message (non-streaming)
    
    Returns complete response after LLM finishes
    """
    logger.info(
        "Chat request received",
        message_count=len(request.messages),
        provider=request.provider,
        stream=request.stream,
    )
    
    if request.stream:
        raise HTTPException(
            status_code=400,
            detail="Use /chat/stream endpoint for streaming responses"
        )
    
    # Convert messages to LLM format
    llm_messages = [
        {"role": msg.role, "content": msg.content}
        for msg in request.messages
    ]
    
    # Send to LLM
    if request.use_tools:
        # Get available tools
        tools = tool_executor.get_tool_definitions()
        response = await llm_service.send_message_with_tools(
            messages=llm_messages,
            tools=tools,
            provider=request.provider,
            model=request.model,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
        )
        
        # Execute tool calls if any
        if response.get("tool_calls"):
            tool_results = []
            for tool_call in response["tool_calls"]:
                result = await tool_executor.execute_tool(
                    tool_name=tool_call["name"],
                    arguments=json.loads(tool_call["arguments"]),
                )
                tool_results.append(result)
            
            response["tool_results"] = tool_results
    else:
        response = await llm_service.send_message(
            messages=llm_messages,
            provider=request.provider,
            model=request.model,
            temperature=request.temperature,
            max_tokens=request.max_tokens,
        )
    
    # Check for errors
    if "error" in response:
        raise HTTPException(
            status_code=500,
            detail=response.get("message", "LLM request failed")
        )
    
    return ChatResponse(
        content=response["content"],
        model=response["model"],
        provider=response["provider"],
        usage=response.get("usage", {}),
        tool_calls=response.get("tool_calls"),
    )


@router.post("/stream")
async def stream_message(request: ChatRequest):
    """
    Send chat message with streaming response via SSE
    Supports tool calling for news and web interaction
    
    Returns Server-Sent Events stream with events:
    - start: Stream started
    - tools_loaded: Tools available (if use_tools=true)
    - chunk: Content chunk
    - tool_call_start: Tool execution started
    - tool_call_result: Tool execution completed
    - tool_call_error: Tool execution failed
    - done: Stream completed
    - error: Error occurred
    """
    logger.info(
        "Chat stream request received",
        message_count=len(request.messages),
        provider=request.provider,
        use_tools=request.use_tools,
    )
    
    # Generate session ID
    session_id = f"chat_{datetime.utcnow().timestamp()}"
    
    return await stream_chat_response(
        messages=request.messages,
        provider=request.provider,
        model=request.model,
        temperature=request.temperature,
        max_tokens=request.max_tokens,
        session_id=session_id,
        use_tools=request.use_tools,
    )


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str):
    """
    Retrieve chat history from Redis
    
    Args:
        session_id: Session identifier
    
    Returns:
        List of message chunks
    """
    history = await redis_client.lrange(f"chat_stream:{session_id}")
    
    if not history:
        raise HTTPException(
            status_code=404,
            detail="Chat history not found or expired"
        )
    
    return {
        "session_id": session_id,
        "messages": history,
        "full_content": "".join(history),
    }


@router.delete("/history/{session_id}")
async def delete_chat_history(session_id: str):
    """
    Delete chat history from Redis
    
    Args:
        session_id: Session identifier
    """
    deleted = await redis_client.delete(f"chat_stream:{session_id}")
    
    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Chat history not found"
        )
    
    return {"status": "deleted", "session_id": session_id}

