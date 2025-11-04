set -e

echo "🚀 启动 Astra AI Backend..."
echo ""

# 检查 .env 文件
if [ ! -f ".env" ]; then
    echo "❌ 错误：未找到 .env 文件"
    echo "请复制 env.template 为 .env 并填写配置："
    echo "  cp env.template .env"
    echo "  nano .env"
    exit 1
fi

echo "✅ 找到 .env 配置文件"

# 检查 Redis
echo "🔍 检查 Redis 连接..."
if ! redis-cli ping > /dev/null 2>&1; then
    echo "⚠️  Redis 未运行，尝试启动..."
    if command -v docker-compose > /dev/null 2>&1; then
        echo "使用 Docker Compose 启动 Redis..."
        docker-compose up -d redis
        sleep 2
    else
        echo "❌ 错误：Redis 未运行且无法自动启动"
        echo "请手动启动 Redis："
        echo "  docker-compose up -d redis"
        echo "  或"
        echo "  redis-server"
        exit 1
    fi
fi

echo "✅ Redis 连接正常"

# 进入后端目录
cd backend

# 检查虚拟环境
if [ ! -d "venv" ]; then
    echo "📦 创建 Python 虚拟环境..."
    python3 -m venv venv
fi

echo "🔄 激活虚拟环境..."
source venv/bin/activate

# 检查依赖
if [ ! -f "venv/.deps_installed" ]; then
    echo "📦 安装 Python 依赖..."
    pip install -r requirements.txt
    touch venv/.deps_installed
else
    echo "✅ Python 依赖已安装"
fi

# 检查 Playwright
if grep -q "PLAYWRIGHT_MCP_ENABLED=true" ../.env; then
    echo "🎭 检查 Playwright..."
    if ! python -c "from playwright.sync_api import sync_playwright" 2>/dev/null; then
        echo "📦 安装 Playwright 浏览器..."
        playwright install chromium
    else
        echo "✅ Playwright 已安装"
    fi
fi

echo ""
echo "✅ 所有依赖检查完成！"
echo ""
echo "🌐 启动后端服务..."
echo "   地址: http://localhost:8000"
echo "   文档: http://localhost:8000/docs"
echo ""
echo "按 Ctrl+C 停止服务"
echo ""

# 启动服务
python main.py


