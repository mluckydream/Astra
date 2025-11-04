"""
Browser automation tools using Playwright
Provides Playwright MCP-compatible interface for news and web interaction
Following Suna/Kortix architecture pattern
"""
import asyncio
import base64
from typing import Dict, Any, Optional, List
import structlog
from config import settings

logger = structlog.get_logger()


class BrowserAutomation:
    """
    Browser automation using Playwright
    
    Provides tools for:
    - Navigation with smart waiting
    - Screenshots (full page / viewport)
    - Text extraction with selectors
    - Element interaction (click, fill, hover)
    - News article scraping
    
    Compatible with MCP (Model Context Protocol) for agent integration
    """
    
    def __init__(self):
        self.playwright = None
        self.browser = None
        self.page = None
        self._initialized = False
        self.playwright_enabled = settings.playwright_mcp_enabled
    
    async def _ensure_initialized(self):
        """Lazy initialization of Playwright"""
        if not self.playwright_enabled:
            raise RuntimeError("Playwright MCP is disabled in settings. Set PLAYWRIGHT_MCP_ENABLED=true")
        
        if self._initialized:
            return
        
        try:
            from playwright.async_api import async_playwright
            
            self.playwright = await async_playwright().start()
            self.browser = await self.playwright.chromium.launch(
                headless=True,
                args=[
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-blink-features=AutomationControlled'
                ]
            )
            
            # Create new context with realistic user agent
            context = await self.browser.new_context(
                viewport={'width': 1920, 'height': 1080},
                user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            )
            
            self.page = await context.new_page()
            self._initialized = True
            
            logger.info("Playwright browser initialized successfully")
        
        except ImportError:
            logger.error("Playwright not installed. Run: pip install playwright && playwright install")
            raise
        except Exception as e:
            logger.error("Failed to initialize Playwright", error=str(e))
            raise
    
    async def navigate(self, url: str) -> Dict[str, Any]:
        """
        Navigate to a URL
        
        Args:
            url: Target URL
        
        Returns:
            Navigation result
        """
        try:
            await self._ensure_initialized()
            
            response = await self.page.goto(url, wait_until="networkidle")
            
            result = {
                "url": url,
                "status": response.status if response else None,
                "title": await self.page.title(),
                "success": True,
            }
            
            logger.info("Browser navigated", url=url, title=result["title"])
            return result
        
        except Exception as e:
            logger.error("Navigation failed", url=url, error=str(e))
            return {
                "url": url,
                "error": str(e),
                "success": False,
            }
    
    async def screenshot(self, full_page: bool = False) -> Dict[str, Any]:
        """
        Take a screenshot of the current page
        
        Args:
            full_page: Capture full page or just viewport
        
        Returns:
            Screenshot data (base64 encoded)
        """
        try:
            await self._ensure_initialized()
            
            screenshot_bytes = await self.page.screenshot(full_page=full_page)
            screenshot_base64 = base64.b64encode(screenshot_bytes).decode()
            
            result = {
                "screenshot": screenshot_base64,
                "format": "png",
                "full_page": full_page,
                "url": self.page.url,
                "success": True,
            }
            
            logger.info("Screenshot captured", url=self.page.url, full_page=full_page)
            return result
        
        except Exception as e:
            logger.error("Screenshot failed", error=str(e))
            return {
                "error": str(e),
                "success": False,
            }
    
    async def get_text(self, selector: str) -> Dict[str, Any]:
        """
        Extract text from elements matching a selector
        
        Args:
            selector: CSS selector
        
        Returns:
            Extracted text
        """
        try:
            await self._ensure_initialized()
            
            elements = await self.page.query_selector_all(selector)
            texts = []
            
            for element in elements:
                text = await element.inner_text()
                texts.append(text)
            
            result = {
                "selector": selector,
                "texts": texts,
                "count": len(texts),
                "url": self.page.url,
                "success": True,
            }
            
            logger.info("Text extracted", selector=selector, count=len(texts))
            return result
        
        except Exception as e:
            logger.error("Text extraction failed", selector=selector, error=str(e))
            return {
                "selector": selector,
                "error": str(e),
                "success": False,
            }
    
    async def click(self, selector: str) -> Dict[str, Any]:
        """
        Click an element
        
        Args:
            selector: CSS selector
        
        Returns:
            Click result
        """
        try:
            await self._ensure_initialized()
            
            await self.page.click(selector)
            await self.page.wait_for_load_state("networkidle")
            
            result = {
                "selector": selector,
                "url": self.page.url,
                "success": True,
            }
            
            logger.info("Element clicked", selector=selector)
            return result
        
        except Exception as e:
            logger.error("Click failed", selector=selector, error=str(e))
            return {
                "selector": selector,
                "error": str(e),
                "success": False,
            }
    
    async def fill(self, selector: str, value: str) -> Dict[str, Any]:
        """
        Fill an input field
        
        Args:
            selector: CSS selector
            value: Value to fill
        
        Returns:
            Fill result
        """
        try:
            await self._ensure_initialized()
            
            await self.page.fill(selector, value)
            
            result = {
                "selector": selector,
                "value": value,
                "success": True,
            }
            
            logger.info("Input filled", selector=selector)
            return result
        
        except Exception as e:
            logger.error("Fill failed", selector=selector, error=str(e))
            return {
                "selector": selector,
                "error": str(e),
                "success": False,
            }
    
    async def scrape_news_article(self, url: str) -> Dict[str, Any]:
        """
        Scrape news article with smart content extraction
        
        Args:
            url: News article URL
        
        Returns:
            Article content including title, text, metadata
        """
        try:
            await self._ensure_initialized()
            
            await self.page.goto(url, wait_until="domcontentloaded", timeout=30000)
            
            # Wait for content to load
            await self.page.wait_for_load_state("networkidle", timeout=10000)
            
            # Extract article metadata
            title = await self.page.title()
            
            # Try multiple selectors for article content
            article_selectors = [
                "article",
                "[role='article']",
                ".article-content",
                ".post-content",
                "main article",
                ".entry-content"
            ]
            
            content = ""
            for selector in article_selectors:
                try:
                    element = await self.page.query_selector(selector)
                    if element:
                        content = await element.inner_text()
                        if len(content) > 100:  # Valid content
                            break
                except:
                    continue
            
            # Fallback to body if no article found
            if not content:
                body = await self.page.query_selector("body")
                content = await body.inner_text() if body else ""
            
            # Extract metadata
            meta_description = await self.page.get_attribute('meta[name="description"]', 'content') or ""
            og_image = await self.page.get_attribute('meta[property="og:image"]', 'content') or ""
            
            result = {
                "url": url,
                "title": title,
                "content": content[:5000],  # First 5000 chars
                "meta_description": meta_description,
                "image": og_image,
                "success": True,
            }
            
            logger.info("News article scraped", url=url, title=title, content_length=len(content))
            return result
        
        except Exception as e:
            logger.error("News article scraping failed", url=url, error=str(e))
            return {
                "url": url,
                "error": str(e),
                "success": False,
            }
    
    async def search_and_extract(self, query: str, site: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Search for news and extract results
        
        Args:
            query: Search query
            site: Optional site to search within (e.g., "news.ycombinator.com")
        
        Returns:
            List of search results with titles and URLs
        """
        try:
            await self._ensure_initialized()
            
            # Construct search query
            search_query = f"{query} site:{site}" if site else query
            search_url = f"https://www.google.com/search?q={search_query}"
            
            await self.page.goto(search_url, wait_until="networkidle")
            
            # Extract search results
            results = []
            result_elements = await self.page.query_selector_all("div.g")
            
            for elem in result_elements[:10]:  # Top 10 results
                try:
                    title_elem = await elem.query_selector("h3")
                    link_elem = await elem.query_selector("a")
                    
                    if title_elem and link_elem:
                        title = await title_elem.inner_text()
                        url = await link_elem.get_attribute("href")
                        
                        results.append({
                            "title": title,
                            "url": url,
                        })
                except:
                    continue
            
            logger.info("Search completed", query=query, results_count=len(results))
            return results
        
        except Exception as e:
            logger.error("Search failed", query=query, error=str(e))
            return []
    
    async def wait_for_selector(self, selector: str, timeout: int = 5000) -> Dict[str, Any]:
        """
        Wait for an element to appear
        
        Args:
            selector: CSS selector
            timeout: Timeout in milliseconds
        
        Returns:
            Wait result
        """
        try:
            await self._ensure_initialized()
            
            await self.page.wait_for_selector(selector, timeout=timeout)
            
            result = {
                "selector": selector,
                "found": True,
                "success": True,
            }
            
            logger.info("Element found", selector=selector)
            return result
        
        except Exception as e:
            logger.error("Element not found", selector=selector, error=str(e))
            return {
                "selector": selector,
                "found": False,
                "error": str(e),
                "success": False,
            }
    
    async def close(self):
        """Close browser and cleanup"""
        if self.browser:
            await self.browser.close()
        if self.playwright:
            await self.playwright.stop()
        self._initialized = False
        logger.info("Browser closed and resources cleaned up")

