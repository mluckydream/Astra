"""
Web scraping tools using BeautifulSoup and newspaper3k
"""
import httpx
from typing import Dict, Any, Optional, List
from bs4 import BeautifulSoup
import structlog
from newspaper import Article

logger = structlog.get_logger()


class WebScraper:
    """Web scraping tool for extracting content from web pages"""
    
    def __init__(self):
        self.http_client = httpx.AsyncClient(
            timeout=30.0,
            follow_redirects=True,
            headers={
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
            }
        )
    
    async def scrape_webpage(
        self,
        url: str,
        selector: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Scrape content from a webpage
        
        Args:
            url: URL to scrape
            selector: CSS selector to target specific elements
        
        Returns:
            Scraped content
        """
        try:
            response = await self.http_client.get(url)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, "html.parser")
            
            if selector:
                # Target specific elements
                elements = soup.select(selector)
                content = [elem.get_text(strip=True) for elem in elements]
            else:
                # Get main content
                # Remove script and style elements
                for script in soup(["script", "style"]):
                    script.decompose()
                
                content = soup.get_text(strip=True)
            
            result = {
                "url": url,
                "title": soup.title.string if soup.title else None,
                "content": content,
                "success": True,
            }
            
            logger.info("Webpage scraped successfully", url=url, selector=selector)
            return result
        
        except Exception as e:
            logger.error("Web scraping failed", url=url, error=str(e))
            return {
                "url": url,
                "error": str(e),
                "success": False,
            }
    
    async def extract_article_content(self, url: str) -> Dict[str, Any]:
        """
        Extract main article content using newspaper3k
        
        Args:
            url: URL of the article
        
        Returns:
            Extracted article content
        """
        try:
            article = Article(url)
            article.download()
            article.parse()
            
            result = {
                "url": url,
                "title": article.title,
                "authors": article.authors,
                "publish_date": article.publish_date.isoformat() if article.publish_date else None,
                "text": article.text,
                "top_image": article.top_image,
                "images": list(article.images)[:5],  # Top 5 images
                "success": True,
            }
            
            logger.info("Article extracted successfully", url=url, title=article.title)
            return result
        
        except Exception as e:
            logger.error("Article extraction failed", url=url, error=str(e))
            return {
                "url": url,
                "error": str(e),
                "success": False,
            }
    
    async def extract_links(
        self,
        url: str,
        filter_domain: Optional[str] = None
    ) -> List[str]:
        """
        Extract all links from a webpage
        
        Args:
            url: URL to scrape
            filter_domain: Only include links from this domain
        
        Returns:
            List of URLs
        """
        try:
            response = await self.http_client.get(url)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, "html.parser")
            links = []
            
            for link in soup.find_all("a", href=True):
                href = link["href"]
                
                # Make absolute URL
                if href.startswith("/"):
                    from urllib.parse import urljoin
                    href = urljoin(url, href)
                
                # Filter by domain if specified
                if filter_domain:
                    if filter_domain in href:
                        links.append(href)
                else:
                    if href.startswith("http"):
                        links.append(href)
            
            logger.info("Links extracted", url=url, count=len(links))
            return links
        
        except Exception as e:
            logger.error("Link extraction failed", url=url, error=str(e))
            return []

