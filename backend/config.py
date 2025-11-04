"""
Configuration management using Pydantic Settings
Loads environment variables from .env file
"""
from typing import Optional, List
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    model_config = SettingsConfigDict(
        env_file="../.env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )
    
    # ----- LLM Configuration -----
    # API Keys
    anthropic_api_key: Optional[str] = Field(None, description="Anthropic API Key")
    openai_api_key: Optional[str] = Field(None, description="OpenAI API Key")
    gemini_api_key: Optional[str] = Field(None, description="Google Gemini API Key")
    
    # Base URLs (支持自定义端点/代理)
    anthropic_base_url: Optional[str] = Field(None, description="Anthropic base URL")
    openai_base_url: str = Field("https://api.openai.com/v1", description="OpenAI base URL")
    gemini_base_url: Optional[str] = Field(None, description="Gemini base URL")
    
    # Default Provider & Model (2025年11月推荐)
    default_llm_provider: str = Field("gemini", description="Default LLM provider")
    default_model: str = Field("gemini-2.5-pro", description="Default model")
    
    # Provider-specific Models
    anthropic_model: str = Field("claude-3-5-sonnet-20241022", description="Anthropic model")
    openai_model: str = Field("gpt-4o-2024-11-20", description="OpenAI model")
    gemini_model: str = Field("gemini-2.5-pro", description="Gemini model")
    
    # ----- Redis Configuration -----
    redis_host: str = Field("localhost", description="Redis host")
    redis_port: int = Field(6379, description="Redis port")
    redis_password: Optional[str] = Field(None, description="Redis password")
    redis_db: int = Field(0, description="Redis database number")
    
    # ----- Database Configuration -----
    supabase_url: Optional[str] = Field(None, description="Supabase URL")
    supabase_key: Optional[str] = Field(None, description="Supabase service key")
    
    # ----- MCP Tools Configuration -----
    playwright_mcp_enabled: bool = Field(True, description="Enable Playwright MCP")
    news_api_key: Optional[str] = Field(None, description="News API key")
    tavily_api_key: Optional[str] = Field(None, description="Tavily Search API key")
    brave_api_key: Optional[str] = Field(None, description="Brave Search API key")
    
    # ----- Server Configuration -----
    backend_host: str = Field("0.0.0.0", description="Backend host")
    backend_port: int = Field(8000, description="Backend port")
    frontend_url: str = Field("http://localhost:3000", description="Frontend URL")
    cors_origins: str = Field(
        "chrome-extension://*,http://localhost:*",
        description="CORS allowed origins"
    )
    
    # ----- Security -----
    secret_key: str = Field(
        "your_secret_key_change_in_production",
        description="Secret key for JWT"
    )
    jwt_algorithm: str = Field("HS256", description="JWT algorithm")
    jwt_expire_minutes: int = Field(1440, description="JWT expiration in minutes")
    
    # ----- Logging -----
    log_level: str = Field("INFO", description="Logging level")
    
    # ----- Rate Limiting -----
    rate_limit_per_minute: int = Field(60, description="Rate limit per minute")
    
    # ----- Development -----
    debug: bool = Field(False, description="Debug mode")
    reload: bool = Field(False, description="Auto-reload on code changes")
    
    @property
    def redis_url(self) -> str:
        """Construct Redis URL from components"""
        if self.redis_password:
            return f"redis://:{self.redis_password}@{self.redis_host}:{self.redis_port}/{self.redis_db}"
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins string to list"""
        return [origin.strip() for origin in self.cors_origins.split(",")]
    
    def get_llm_api_key(self, provider: Optional[str] = None) -> Optional[str]:
        """Get API key for specified LLM provider"""
        provider = provider or self.default_llm_provider
        
        if provider == "anthropic":
            return self.anthropic_api_key
        elif provider == "openai":
            return self.openai_api_key
        elif provider == "gemini":
            return self.gemini_api_key
        return None
    
    def validate_llm_config(self) -> bool:
        """Validate that at least one LLM provider is configured"""
        return bool(
            self.anthropic_api_key or 
            self.openai_api_key or 
            self.gemini_api_key
        )


# Global settings instance
settings = Settings()


# Validate on import
if not settings.validate_llm_config():
    import warnings
    warnings.warn(
        "No LLM API keys configured. Please set at least one: "
        "ANTHROPIC_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY",
        RuntimeWarning
    )

