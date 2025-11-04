"""
Tools API endpoints
Allows direct tool invocation for testing
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Dict, Any, Optional
import structlog

from tools.tool_executor import tool_executor

logger = structlog.get_logger()
router = APIRouter()


class ToolExecutionRequest(BaseModel):
    """Tool execution request"""
    tool_name: str = Field(..., description="Name of the tool to execute")
    arguments: Dict[str, Any] = Field(default_factory=dict, description="Tool arguments")


class ToolExecutionResponse(BaseModel):
    """Tool execution response"""
    success: bool
    tool: str
    result: Optional[Any] = None
    error: Optional[str] = None


@router.get("/list")
async def list_tools():
    """
    List all available tools
    
    Returns tool definitions for function calling
    """
    tools = tool_executor.get_tool_definitions()
    
    return {
        "count": len(tools),
        "tools": tools,
    }


@router.post("/execute", response_model=ToolExecutionResponse)
async def execute_tool(request: ToolExecutionRequest):
    """
    Execute a specific tool
    
    Useful for testing tools directly
    """
    logger.info("Tool execution requested", tool=request.tool_name)
    
    result = await tool_executor.execute_tool(
        tool_name=request.tool_name,
        arguments=request.arguments,
    )
    
    if not result["success"]:
        raise HTTPException(
            status_code=500,
            detail=result.get("error", "Tool execution failed")
        )
    
    return ToolExecutionResponse(**result)


@router.get("/test/news")
async def test_news_tools():
    """Test news fetching tools"""
    result = await tool_executor.execute_tool(
        tool_name="fetch_news",
        arguments={"category": "technology", "limit": 5}
    )
    return result


@router.get("/test/scrape")
async def test_scrape_tool(url: str = "https://news.ycombinator.com"):
    """Test web scraping tool"""
    result = await tool_executor.execute_tool(
        tool_name="scrape_webpage",
        arguments={"url": url}
    )
    return result

