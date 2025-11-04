# 🌟 Astra AI - 智能阅读与对话助手

## ✨ 核心功能

### 📚 智能阅读辅助

#### 📊 页面分析
- **自动页面分析** - 识别论文/新闻/文章类型
- **AI 驱动分析**
  - 📝 智能摘要 - 提取核心要点
  - 💡 Ideas 提取 - 识别创新观点
  - ❗ Problems 分析 - 发现研究挑战
  - ✍️ Essay Tasks - 理解论证结构
  
  
#### 📖 Link Library（链接库）
- **预设学术和新闻站点**
  - Neurology Journal, ScienceDaily, Nature等
- **自定义站点管理**
  - 添加当前页面到库
  - 配置分析策略
  - 推荐任务设置
- **智能站点匹配**
  - 自动识别当前网站
  - 显示站点特定功能

### 💬 多 LLM 对话系统
- **支持多提供商** - Anthropic Claude, OpenAI GPT, Google Gemini
- **实时流式传输** - SSE 即时响应
- **工具调用能力**
  - 新闻获取和搜索
  - 网页抓取和分析
  - 浏览器自动化（Playwright MCP）

### 🔧 强大的工具系统
- **12+ 内置工具**
  - `fetch_news` - 获取分类新闻
  - `search_news` - 智能新闻搜索
  - `browser_scrape_news` - 抓取网页新闻
  - `analyze_news_article` - 深度文章分析
  - 更多浏览器自动化工具...

## 🚀 快速开始

### 前置要求
- Python 3.11+
- Node.js 18+
- Redis 7+
- Chrome 浏览器

### 1. 安装依赖

**后端：**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
```

**前端：**
```bash
pnpm install
```

### 2. 配置环境变量

```bash
# 复制配置模板
cp env.template .env

# 编辑 .env 文件，至少配置一个 LLM 提供商
nano .env
```

必需配置：
```env
# LLM 提供商（至少一个）
ANTHROPIC_API_KEY=sk-ant-xxx
OPENAI_API_KEY=sk-xxx
GEMINI_API_KEY=xxx

# Redis（必需）
REDIS_HOST=localhost
REDIS_PORT=6379

# Playwright MCP
PLAYWRIGHT_MCP_ENABLED=true
```

### 3. 启动服务

**使用快速启动脚本：**
```bash
chmod +x start_backend.sh
./start_backend.sh
```

**或手动启动：**
```bash
# 启动 Redis
docker-compose up -d redis

# 启动后端
cd backend
python main.py
```

后端运行于：`http://localhost:8000`

### 4. 构建扩展

```bash
# 开发模式
pnpm dev

# 生产构建
pnpm build
```

### 5. 加载到 Chrome

1. 打开 `chrome://extensions/`
2. 启用"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `build/chrome-mv3-dev` 目录

## 📖 使用示例

### 场景 1：互动式阅读论文（新功能）

访问 Neurology Journal：https://www.neurology.org/doi/10.1212/WNL.0000000000214184

1. **打开侧边栏** - 点击 Astra AI 图标
2. **自动分析** - 页面信息自动提取，识别为 Neurology Journal
3. **打开PDF** - 点击 "📄 打开PDF" 或输入 "打开PDF"
   - ✅ 自动查找并在新标签页打开PDF
4. **AI智能高亮** - 点击 "✨ 自动高亮关键内容"
   - AI自动识别最重要的3-5个句子
   - 在页面上用金色高亮标记
5. **查看图表** - 在对话框输入 "显示图表1"
   - ✅ 页面自动滚动到第一个图表
   - 图表被临时高亮显示
6. **深度分析** - 点击 "📝 智能摘要"、"💡 Ideas 提取"
7. **导出记录** - 保存高亮和分析结果


### 场景 2：分析科学新闻

访问：https://www.sciencedaily.com/releases/2012/06/120604142615.htm

1. **打开侧边栏** - 点击 Astra AI 图标
2. **自动分析** - 页面信息自动提取，自动匹配 ScienceDaily 站点
3. **AI智能高亮** - 点击 "✨ 自动高亮关键内容"
   - 关键发现被金色高亮
4. **智能摘要** - 点击 "📝 智能摘要" 获取要点
5. **提取 Ideas** - 点击 "💡 Ideas 提取" 发现创新点
6. **手动高亮** - 选中感兴趣的文本，标注为 💡 Idea 或 ⭐ Important
7. **导出记录** - 保存分析结果和所有高亮

### 场景 3：使用 Link Library 快速访问

1. **打开链接库** - 切换到 "📖 链接库" 标签
2. **查看预设站点** - 浏览 8+ 预设学术和新闻站点
3. **添加当前页** - 点击 "➕ 添加当前页面" 保存当前网站
4. **自动匹配** - 访问已保存的站点时自动识别
5. **推荐任务** - 显示站点特定的推荐分析任务

### 场景 4：多新闻源对话

```
用户: "搜索最新的 AI 新闻，总结前 3 条"

AI: [调用 search_news 工具]
    → 找到 10 条相关新闻
    → 分析前 3 条
    → 生成总结
```

## 🛠️ 技术栈

### 后端
- **FastAPI** - 高性能 Web 框架
- **LiteLLM** - 统一多 LLM 接口
- **Redis** - 消息队列和缓存
- **Playwright** - 浏览器自动化
- **Structlog** - 结构化日志

### 前端
- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Plasmo** - Chrome 扩展框架
- **Tailwind CSS** - 样式系统
- **Lucide Icons** - 图标库

### 工具集成
- **NewsAPI** - 新闻获取
- **Tavily Search** - 智能搜索
- **newspaper3k** - 文章提取
- **BeautifulSoup** - 网页解析

## 🎯 使用场景

### 学术研究
- 快速阅读论文
- 提取关键观点
- 分析研究方法
- 管理文献高亮

### 新闻跟踪
- 多源新闻聚合
- 智能摘要生成
- 相关新闻推荐
- 趋势分析

### 内容创作
- 资料收集
- 灵感提取
- 结构分析
- 引用管理

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
## 📞 支持

- 🐛 提交 [Issue](https://github.com/your-repo/issues)
- 💬 加入讨论

---

**让 Astra AI 成为你的智能阅读和研究伙伴！** 🌟📚✨
