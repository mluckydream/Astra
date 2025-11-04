#!/bin/bash

# Astra AI 阅读辅助功能测试脚本

echo "🧪 测试 Astra AI 阅读辅助功能"
echo ""

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查后端
echo "1️⃣  检查后端服务..."
if curl -s http://localhost:8000/api/health > /dev/null; then
    echo -e "${GREEN}✓${NC} 后端服务运行正常"
else
    echo -e "${RED}✗${NC} 后端服务未运行"
    echo "   请运行: ./start_backend.sh"
    exit 1
fi

# 检查 Redis
echo ""
echo "2️⃣  检查 Redis..."
if redis-cli ping > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} Redis 连接正常"
else
    echo -e "${RED}✗${NC} Redis 未运行"
    echo "   请运行: docker-compose up -d redis"
    exit 1
fi

# 测试工具列表
echo ""
echo "3️⃣  测试工具 API..."
TOOLS_COUNT=$(curl -s http://localhost:8000/api/tools/list | jq '.tools | length')
if [ "$TOOLS_COUNT" -gt 0 ]; then
    echo -e "${GREEN}✓${NC} 发现 $TOOLS_COUNT 个可用工具"
else
    echo -e "${RED}✗${NC} 工具列表获取失败"
fi

# 测试新闻工具
echo ""
echo "4️⃣  测试新闻工具..."
NEWS_TEST=$(curl -s -X POST http://localhost:8000/api/tools/execute \
    -H "Content-Type: application/json" \
    -d '{"tool_name":"fetch_news","arguments":{"category":"technology","limit":3}}')

if echo "$NEWS_TEST" | jq -e '.success' > /dev/null 2>&1; then
    echo -e "${GREEN}✓${NC} 新闻工具工作正常"
    echo "   获取到 $(echo "$NEWS_TEST" | jq '.result | length') 条新闻"
else
    echo -e "${YELLOW}⚠${NC}  新闻工具可能需要配置 API Key"
    echo "   请在 .env 中设置 NEWS_API_KEY 或 TAVILY_API_KEY"
fi

# 测试流式对话
echo ""
echo "5️⃣  测试流式对话..."
STREAM_TEST=$(timeout 5 curl -s -N -X POST http://localhost:8000/api/chat/stream \
    -H "Content-Type: application/json" \
    -d '{"messages":[{"role":"user","content":"Hello"}],"stream":true}' | head -5)

if [ -n "$STREAM_TEST" ]; then
    echo -e "${GREEN}✓${NC} 流式对话工作正常"
else
    echo -e "${RED}✗${NC} 流式对话测试失败"
fi

# 检查扩展构建
echo ""
echo "6️⃣  检查扩展构建..."
if [ -d "build/chrome-mv3-dev" ]; then
    echo -e "${GREEN}✓${NC} 扩展已构建"
    echo "   位置: build/chrome-mv3-dev"
else
    echo -e "${YELLOW}⚠${NC}  扩展未构建"
    echo "   请运行: pnpm build"
fi

# 检查关键文件
echo ""
echo "7️⃣  检查关键文件..."

FILES=(
    "src/contents/page-analyzer.ts:页面分析器"
    "src/contents/highlighter.ts:高亮系统"
    "src/components/ReadingAssistant.tsx:阅读辅助组件"
    "src/components/ToolCallDisplay.tsx:工具调用显示"
    "backend/tools/news_tools.py:新闻工具"
    "backend/tools/browser_tools.py:浏览器工具"
    "backend/core/mcp_integration.py:MCP集成"
)

for file_info in "${FILES[@]}"; do
    IFS=':' read -r file desc <<< "$file_info"
    if [ -f "$file" ]; then
        echo -e "${GREEN}✓${NC} $desc"
    else
        echo -e "${RED}✗${NC} $desc 缺失"
    fi
done

# 总结
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📋 测试完成！"
echo ""
echo "🚀 下一步："
echo "   1. 确保所有服务运行正常"
echo "   2. 访问测试页面: https://www.sciencedaily.com/releases/2012/06/120604142615.htm"
echo "   3. 打开 Chrome 扩展"
echo "   4. 测试以下功能："
echo "      • 📄 页面自动分析"
echo "      • 📝 智能摘要"
echo "      • 💡 Ideas 提取"
echo "      • ❗ Problems 分析"
echo "      • ✍️ Essay Tasks 识别"
echo "      • ✨ 智能高亮"
echo ""
echo "📖 查看详细文档："
echo "   • README.md - 项目概览"
echo "   • READING_ASSISTANT_GUIDE.md - 使用指南"
echo "   • USAGE_EXAMPLES.md - 代码示例"
echo ""

