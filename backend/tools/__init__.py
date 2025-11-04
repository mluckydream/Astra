"""
Tools for LLM function calling
"""
from .tool_executor import tool_executor
from .news_tools import NewsFetcher
from .web_tools import WebScraper
from .browser_tools import BrowserAutomation

__all__ = ["tool_executor", "NewsFetcher", "WebScraper", "BrowserAutomation"]

