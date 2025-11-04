"""
Tool Executor - Execute tools called by LLM
Supports MCP protocol and custom tools
Following Suna/Kortix pattern
"""
import json
from typing import List, Dict, Any, Optional
import structlog

from .news_tools import NewsFetcher
from .web_tools import WebScraper
from .browser_tools import BrowserAutomation

logger = structlog.get_logger()


class ToolExecutor:
    """
    Manages and executes tools for LLM
    
    Integrates:
    - News fetching tools
    - Web scraping tools
    - Browser automation tools (Playwright-style)
    """
    
    def __init__(self):
        self.news_fetcher = NewsFetcher()
        self.web_scraper = WebScraper()
        self.browser_automation = BrowserAutomation()
        
        # Register all tools
        self.tools = {
            # News tools
            "fetch_news": self.news_fetcher.fetch_news,
            "search_news": self.news_fetcher.search_news,
            "analyze_news_article": self.news_fetcher.analyze_article,
            
            # Web scraping tools
            "scrape_webpage": self.web_scraper.scrape_webpage,
            "extract_article": self.web_scraper.extract_article_content,
            
            # Browser automation tools
            "browser_navigate": self.browser_automation.navigate,
            "browser_screenshot": self.browser_automation.screenshot,
            "browser_get_text": self.browser_automation.get_text,
            "browser_click": self.browser_automation.click,
            "browser_fill": self.browser_automation.fill,
            "browser_scrape_news": self.browser_automation.scrape_news_article,
            "browser_search": self.browser_automation.search_and_extract,
            "browser_wait": self.browser_automation.wait_for_selector,
        }
        
        logger.info("ToolExecutor initialized", tool_count=len(self.tools))
    
    def get_tool_definitions(self) -> List[Dict[str, Any]]:
        """
        Get OpenAI-compatible tool definitions
        
        Returns:
            List of tool definitions for function calling
        """
        return [
            {
                "type": "function",
                "function": {
                    "name": "fetch_news",
                    "description": "Fetch latest news articles from various sources",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "category": {
                                "type": "string",
                                "enum": ["general", "technology", "business", "science", "health"],
                                "description": "News category"
                            },
                            "country": {
                                "type": "string",
                                "description": "Country code (e.g., 'us', 'cn')",
                                "default": "us"
                            },
                            "limit": {
                                "type": "integer",
                                "description": "Number of articles to fetch",
                                "default": 10
                            }
                        },
                        "required": ["category"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "search_news",
                    "description": "Search for news articles by keyword or topic",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "query": {
                                "type": "string",
                                "description": "Search query"
                            },
                            "from_date": {
                                "type": "string",
                                "description": "Start date (YYYY-MM-DD format)",
                                "default": None
                            },
                            "limit": {
                                "type": "integer",
                                "description": "Number of results",
                                "default": 10
                            }
                        },
                        "required": ["query"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "analyze_news_article",
                    "description": "Analyze a news article and extract key information (summary, entities, sentiment)",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "URL of the news article"
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "scrape_webpage",
                    "description": "Scrape content from a webpage",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "URL to scrape"
                            },
                            "selector": {
                                "type": "string",
                                "description": "CSS selector to target specific elements",
                                "default": None
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "extract_article",
                    "description": "Extract main article content from a webpage using newspaper3k",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "URL of the article"
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_navigate",
                    "description": "Navigate to a URL using automated browser",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "URL to navigate to"
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_screenshot",
                    "description": "Take a screenshot of the current page",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "full_page": {
                                "type": "boolean",
                                "description": "Capture full page or just viewport",
                                "default": False
                            }
                        }
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_get_text",
                    "description": "Extract text from elements matching a selector",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "selector": {
                                "type": "string",
                                "description": "CSS selector"
                            }
                        },
                        "required": ["selector"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_scrape_news",
                    "description": "Scrape a news article with smart content extraction",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "News article URL"
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_search",
                    "description": "Search for content and extract results",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "query": {
                                "type": "string",
                                "description": "Search query"
                            },
                            "site": {
                                "type": "string",
                                "description": "Optional site to search within",
                                "default": None
                            }
                        },
                        "required": ["query"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_click",
                    "description": "Click an element on the page",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "selector": {
                                "type": "string",
                                "description": "CSS selector"
                            }
                        },
                        "required": ["selector"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "browser_fill",
                    "description": "Fill an input field",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "selector": {
                                "type": "string",
                                "description": "CSS selector"
                            },
                            "value": {
                                "type": "string",
                                "description": "Value to fill"
                            }
                        },
                        "required": ["selector", "value"]
                    }
                }
            },
        ]
    
    async def execute_tool(
        self,
        tool_name: str,
        arguments: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Execute a tool by name with given arguments
        
        Args:
            tool_name: Name of the tool to execute
            arguments: Tool arguments
        
        Returns:
            Tool execution result
        """
        logger.info("Executing tool", tool=tool_name, arguments=arguments)
        
        if tool_name not in self.tools:
            logger.error("Tool not found", tool=tool_name)
            return {
                "success": False,
                "error": f"Tool '{tool_name}' not found",
            }
        
        try:
            tool_func = self.tools[tool_name]
            result = await tool_func(**arguments)
            
            logger.info("Tool executed successfully", tool=tool_name)
            return {
                "success": True,
                "tool": tool_name,
                "result": result,
            }
        
        except Exception as e:
            logger.error(
                "Tool execution failed",
                tool=tool_name,
                error=str(e),
                exc_info=e,
            )
            return {
                "success": False,
                "tool": tool_name,
                "error": str(e),
            }
    
    async def execute_multiple_tools(
        self,
        tool_calls: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:
        """
        Execute multiple tool calls in sequence
        
        Args:
            tool_calls: List of tool calls with 'name' and 'arguments'
        
        Returns:
            List of results
        """
        results = []
        
        for tool_call in tool_calls:
            result = await self.execute_tool(
                tool_name=tool_call["name"],
                arguments=tool_call.get("arguments", {})
            )
            results.append(result)
        
        return results


# Global tool executor instance
tool_executor = ToolExecutor()

