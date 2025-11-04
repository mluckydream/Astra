"""
News fetching and analysis tools
Integrates with News API, Tavily, and web scraping
"""
import httpx
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import structlog
from newspaper import Article

from config import settings

logger = structlog.get_logger()


class NewsFetcher:
    """
    News fetching and analysis tool
    
    Supports:
    - News API for curated news
    - Tavily Search for real-time news search
    - Article analysis with newspaper3k
    """
    
    def __init__(self):
        self.news_api_key = settings.news_api_key
        self.tavily_api_key = settings.tavily_api_key
        self.http_client = httpx.AsyncClient(timeout=30.0)
    
    async def fetch_news(
        self,
        category: str = "general",
        country: str = "us",
        limit: int = 10,
    ) -> List[Dict[str, Any]]:
        """
        Fetch latest news from News API
        
        Args:
            category: News category (general, technology, business, etc.)
            country: Country code
            limit: Number of articles
        
        Returns:
            List of news articles
        """
        if not self.news_api_key:
            logger.warning("News API key not configured")
            return await self._fetch_news_fallback(category, limit)
        
        try:
            url = "https://newsapi.org/v2/top-headlines"
            params = {
                "apiKey": self.news_api_key,
                "category": category,
                "country": country,
                "pageSize": limit,
            }
            
            response = await self.http_client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            
            articles = []
            for article in data.get("articles", []):
                articles.append({
                    "title": article.get("title"),
                    "description": article.get("description"),
                    "url": article.get("url"),
                    "source": article.get("source", {}).get("name"),
                    "published_at": article.get("publishedAt"),
                    "image_url": article.get("urlToImage"),
                })
            
            logger.info("News fetched successfully", count=len(articles), category=category)
            return articles
        
        except Exception as e:
            logger.error("Failed to fetch news from News API", error=str(e))
            return await self._fetch_news_fallback(category, limit)
    
    async def search_news(
        self,
        query: str,
        from_date: Optional[str] = None,
        limit: int = 10,
    ) -> List[Dict[str, Any]]:
        """
        Search for news articles by keyword
        
        Args:
            query: Search query
            from_date: Start date (YYYY-MM-DD)
            limit: Number of results
        
        Returns:
            List of matching articles
        """
        # Try Tavily first if available
        if self.tavily_api_key:
            return await self._search_tavily(query, limit)
        
        # Fall back to News API
        if self.news_api_key:
            return await self._search_news_api(query, from_date, limit)
        
        # Last resort: return empty with warning
        logger.warning("No search API configured (News API or Tavily)")
        return []
    
    async def _search_tavily(
        self,
        query: str,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """Search using Tavily API"""
        try:
            url = "https://api.tavily.com/search"
            payload = {
                "api_key": self.tavily_api_key,
                "query": query,
                "search_depth": "advanced",
                "max_results": limit,
                "include_domains": ["news.ycombinator.com", "techcrunch.com", "reuters.com"],
                "topic": "news",
            }
            
            response = await self.http_client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            
            results = []
            for result in data.get("results", []):
                results.append({
                    "title": result.get("title"),
                    "description": result.get("content"),
                    "url": result.get("url"),
                    "score": result.get("score"),
                    "published_at": result.get("published_date"),
                })
            
            logger.info("Tavily search completed", query=query, count=len(results))
            return results
        
        except Exception as e:
            logger.error("Tavily search failed", error=str(e))
            return []
    
    async def _search_news_api(
        self,
        query: str,
        from_date: Optional[str],
        limit: int
    ) -> List[Dict[str, Any]]:
        """Search using News API"""
        try:
            url = "https://newsapi.org/v2/everything"
            params = {
                "apiKey": self.news_api_key,
                "q": query,
                "sortBy": "publishedAt",
                "pageSize": limit,
            }
            
            if from_date:
                params["from"] = from_date
            else:
                # Default to last 7 days
                week_ago = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
                params["from"] = week_ago
            
            response = await self.http_client.get(url, params=params)
            response.raise_for_status()
            data = response.json()
            
            articles = []
            for article in data.get("articles", []):
                articles.append({
                    "title": article.get("title"),
                    "description": article.get("description"),
                    "url": article.get("url"),
                    "source": article.get("source", {}).get("name"),
                    "published_at": article.get("publishedAt"),
                })
            
            logger.info("News API search completed", query=query, count=len(articles))
            return articles
        
        except Exception as e:
            logger.error("News API search failed", error=str(e))
            return []
    
    async def _fetch_news_fallback(
        self,
        category: str,
        limit: int
    ) -> List[Dict[str, Any]]:
        """
        Fallback news fetching using web scraping
        Scrapes Hacker News as example
        """
        try:
            url = "https://news.ycombinator.com/"
            response = await self.http_client.get(url)
            response.raise_for_status()
            
            from bs4 import BeautifulSoup
            soup = BeautifulSoup(response.text, "html.parser")
            
            articles = []
            for item in soup.select(".athing")[:limit]:
                title_elem = item.select_one(".titleline > a")
                if title_elem:
                    articles.append({
                        "title": title_elem.text,
                        "url": title_elem.get("href"),
                        "source": "Hacker News",
                        "description": f"Trending on Hacker News - {category}",
                    })
            
            logger.info("Fallback news fetched from HN", count=len(articles))
            return articles
        
        except Exception as e:
            logger.error("Fallback news fetch failed", error=str(e))
            return []
    
    async def analyze_article(self, url: str) -> Dict[str, Any]:
        """
        Analyze a news article using newspaper3k
        
        Args:
            url: Article URL
        
        Returns:
            Article analysis including title, text, summary, keywords
        """
        try:
            article = Article(url)
            article.download()
            article.parse()
            article.nlp()
            
            analysis = {
                "url": url,
                "title": article.title,
                "authors": article.authors,
                "publish_date": article.publish_date.isoformat() if article.publish_date else None,
                "text": article.text[:2000],  # First 2000 chars
                "summary": article.summary,
                "keywords": article.keywords,
                "top_image": article.top_image,
                "movies": article.movies,
            }
            
            logger.info("Article analyzed successfully", url=url, title=article.title)
            return analysis
        
        except Exception as e:
            logger.error("Article analysis failed", url=url, error=str(e))
            return {
                "url": url,
                "error": str(e),
                "success": False,
            }

