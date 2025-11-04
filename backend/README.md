# Astra Backend

AI-powered dialogue system with MCP tool integration, following Suna/Kortix architecture.

## Features

- 🤖 **Multi-LLM Support**: Anthropic Claude, OpenAI GPT, Google Gemini via LiteLLM
- 🔄 **SSE Streaming**: Real-time response streaming with Server-Sent Events
- 🛠️ **Tool System**: MCP-compatible tool execution (news, web scraping, browser automation)
- 📰 **News Tools**: Fetch and analyze news from multiple sources
- 🌐 **Web Scraping**: Extract content from any webpage
- 🎭 **Playwright Integration**: Browser automation for complex interactions
- ⚡ **Redis Backend**: Caching, pub/sub, and message queuing
- 📊 **Structured Logging**: Production-ready logging with structlog

## Architecture

```
backend/
├── main.py              # FastAPI application entry point
├── config.py            # Configuration management (Pydantic Settings)
├── requirements.txt     # Python dependencies
├── Dockerfile          # Container image
│
├── api/                # API route handlers
│   ├── chat.py         # Chat endpoints (streaming & non-streaming)
│   ├── health.py       # Health check endpoints
│   └── tools.py        # Tool management endpoints
│
├── core/               # Core services
│   ├── logger.py       # Structured logging setup
│   └── redis_client.py # Redis client wrapper
│
├── services/           # Business logic services
│   └── llm_service.py  # LLM integration via LiteLLM
│
└── tools/              # Tool implementations
    ├── tool_executor.py    # Tool execution coordinator
    ├── news_tools.py       # News fetching & analysis
    ├── web_tools.py        # Web scraping tools
    └── browser_tools.py    # Playwright browser automation
```

## Quick Start

### 1. Prerequisites

- Python 3.11+
- Redis (or use Docker Compose)
- At least one LLM API key

### 2. Install Dependencies

```bash
cd backend
pip install -r requirements.txt

# Install Playwright browsers
playwright install chromium
```

### 3. Configure Environment

Copy `.env.example` to `.env` and configure:

```bash
cp ../.env.example ../.env
```

Required variables:
```env
# At least one LLM API key
ANTHROPIC_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here

# Redis connection
REDIS_HOST=localhost
REDIS_PORT=6379

# Optional: News APIs
NEWS_API_KEY=your_news_api_key
TAVILY_API_KEY=your_tavily_key
```

### 4. Run Development Server

```bash
python main.py
```

Or with uvicorn directly:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 5. Using Docker Compose (Recommended)

```bash
# From project root
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

## API Endpoints

### Health Check
```bash
GET /api/health
```

### Chat (Non-Streaming)
```bash
POST /api/chat/send
Content-Type: application/json

{
  "messages": [
    {"role": "user", "content": "Hello!"}
  ],
  "provider": "anthropic",
  "model": "claude-3-5-sonnet-20241022",
  "temperature": 0.7,
  "stream": false
}
```

### Chat (Streaming with SSE)
```bash
POST /api/chat/stream
Content-Type: application/json

{
  "messages": [
    {"role": "user", "content": "Tell me about AI"}
  ],
  "stream": true
}
```

Response format (SSE):
```
event: start
data: {"session_id": "chat_123", "provider": "anthropic"}

event: chunk
data: {"content": "AI is..."}

event: chunk
data: {"content": " a field..."}

event: done
data: {"content": "AI is a field...", "timestamp": "2025-..."}
```

### List Available Tools
```bash
GET /api/tools/list
```

### Execute Tool
```bash
POST /api/tools/execute
Content-Type: application/json

{
  "tool_name": "fetch_news",
  "arguments": {
    "category": "technology",
    "limit": 5
  }
}
```

## Available Tools

### News Tools
- `fetch_news` - Get latest news by category
- `search_news` - Search news by keyword
- `analyze_news_article` - Analyze article with NLP

### Web Tools
- `scrape_webpage` - Scrape content from URL
- `extract_article` - Extract article using newspaper3k

### Browser Tools
- `browser_navigate` - Navigate to URL
- `browser_screenshot` - Capture screenshot
- `browser_get_text` - Extract text by selector
- `browser_click` - Click element
- `browser_fill` - Fill input field

## Tool Usage Example

Chat with tools enabled:
```bash
POST /api/chat/send

{
  "messages": [
    {"role": "user", "content": "Get me the latest tech news"}
  ],
  "use_tools": true
}
```

The LLM will automatically call the `fetch_news` tool and return results.

## Configuration

### LLM Providers

Configure via environment variables:

```env
# Anthropic Claude (recommended)
ANTHROPIC_API_KEY=sk-ant-...
DEFAULT_LLM_PROVIDER=anthropic
DEFAULT_MODEL=claude-3-5-sonnet-20241022

# OpenAI GPT
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini

# Google Gemini
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.0-flash-exp
```

### Redis Configuration

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=  # optional
REDIS_DB=0
```

### News API Keys

```env
# NewsAPI (https://newsapi.org)
NEWS_API_KEY=your_key

# Tavily Search (https://tavily.com)
TAVILY_API_KEY=your_key
```

## Development

### Run Tests
```bash
pytest
```

### Format Code
```bash
black .
ruff check .
```

### Type Checking
```bash
mypy .
```

## Production Deployment

### Using Docker

```bash
docker build -t astra-backend .
docker run -d \
  -p 8000:8000 \
  --env-file .env \
  astra-backend
```

### Using Gunicorn

```bash
gunicorn main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --timeout 120
```

### Environment Variables for Production

```env
DEBUG=false
LOG_LEVEL=INFO
RELOAD=false

# Security
SECRET_KEY=your_strong_secret_key_here

# CORS
CORS_ORIGINS=https://yourdomain.com,chrome-extension://*

# Rate limiting
RATE_LIMIT_PER_MINUTE=60
```

## Monitoring

Health check endpoints:
- `/api/health` - Overall health status
- `/api/health/ready` - Readiness probe (K8s)
- `/api/health/live` - Liveness probe (K8s)

Structured logs with contextual information:
```json
{
  "event": "Request completed",
  "method": "POST",
  "path": "/api/chat/send",
  "status_code": 200,
  "duration_ms": 1234.56,
  "timestamp": "2025-11-04T12:34:56Z"
}
```

## Troubleshooting

### Redis Connection Error
Ensure Redis is running:
```bash
redis-cli ping  # Should return PONG
```

### LLM API Error
Check API keys in `.env` file and verify quota.

### Playwright Browser Not Found
Install browsers:
```bash
playwright install chromium
playwright install-deps  # Install system dependencies
```

### Port Already in Use
Change port in `.env`:
```env
BACKEND_PORT=8001
```

## License

MIT License

## Contributing

Pull requests welcome! Please:
1. Follow existing code style
2. Add tests for new features
3. Update documentation

