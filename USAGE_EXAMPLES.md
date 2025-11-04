# Astra AI 使用示例

本文档提供常见使用场景的代码示例。

## 📋 目录
- [基础对话](#基础对话)
- [流式对话](#流式对话)
- [工具调用](#工具调用)
- [新闻检索](#新闻检索)
- [网页抓取](#网页抓取)
- [浏览器自动化](#浏览器自动化)
- [前端集成](#前端集成)

## 基础对话

### Python 客户端
```python
import requests

# 发送消息
response = requests.post(
    "http://localhost:8000/api/chat/send",
    json={
        "messages": [
            {"role": "user", "content": "介绍一下 Anthropic Claude"}
        ],
        "provider": "anthropic",
        "model": "claude-3-5-sonnet-20241022",
        "temperature": 0.7
    }
)

result = response.json()
print(result["content"])
```

### JavaScript/TypeScript
```typescript
import { backendClient } from './services/backend-client'

async function chat() {
  const response = await backendClient.sendMessage({
    messages: [
      { role: "user", content: "Hello!" }
    ],
    provider: "anthropic"
  })
  
  console.log(response.content)
}
```

## 流式对话

### Python (SSE Client)
```python
import sseclient
import requests
import json

def stream_chat(message: str):
    response = requests.post(
        "http://localhost:8000/api/chat/stream",
        json={
            "messages": [
                {"role": "user", "content": message}
            ],
            "stream": True
        },
        stream=True
    )
    
    client = sseclient.SSEClient(response)
    
    for event in client.events():
        data = json.loads(event.data)
        
        if event.event == "start":
            print(f"🚀 开始对话: {data['model']}")
        elif event.event == "chunk":
            print(data["content"], end="", flush=True)
        elif event.event == "done":
            print("\n✅ 完成")

# 使用
stream_chat("讲个笑话")
```

### TypeScript (Frontend)
```typescript
async function streamChat(message: string) {
  await backendClient.streamMessage(
    {
      messages: [{ role: "user", content: message }],
      use_tools: false
    },
    {
      onStart: (data) => {
        console.log("开始:", data.model)
      },
      onChunk: (chunk) => {
        // 逐步显示响应
        appendToChat(chunk)
      },
      onDone: () => {
        console.log("完成")
      },
      onError: (error) => {
        console.error("错误:", error)
      }
    }
  )
}
```

## 工具调用

### 启用工具的对话
```python
import requests

response = requests.post(
    "http://localhost:8000/api/chat/send",
    json={
        "messages": [
            {"role": "user", "content": "搜索最新的 AI 新闻"}
        ],
        "use_tools": True,  # 启用工具
        "provider": "anthropic"
    }
)

result = response.json()
print(result["content"])

# 查看调用的工具
if result.get("tool_calls"):
    for tool in result["tool_calls"]:
        print(f"调用工具: {tool['name']}")
        print(f"参数: {tool['arguments']}")
```

### 流式工具调用（实时反馈）
```python
def stream_with_tools(query: str):
    response = requests.post(
        "http://localhost:8000/api/chat/stream",
        json={
            "messages": [
                {"role": "user", "content": query}
            ],
            "use_tools": True,
            "stream": True
        },
        stream=True
    )
    
    client = sseclient.SSEClient(response)
    
    for event in client.events():
        data = json.loads(event.data)
        
        if event.event == "tools_loaded":
            print(f"📦 加载了 {data['tool_count']} 个工具")
        
        elif event.event == "tool_call_start":
            print(f"🔧 执行工具: {data['tool_name']}")
            print(f"   参数: {data['arguments']}")
        
        elif event.event == "tool_call_result":
            print(f"✅ 工具完成: {data['tool_name']}")
            print(f"   结果: {data['result']}")
        
        elif event.event == "chunk":
            print(data["content"], end="", flush=True)

# 使用
stream_with_tools("找一下今天的科技新闻，总结前3条")
```

## 新闻检索

### 获取分类新闻
```python
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "fetch_news",
        "arguments": {
            "category": "technology",  # technology, business, science, health
            "country": "us",
            "limit": 10
        }
    }
)

news = response.json()
for article in news["result"]:
    print(f"📰 {article['title']}")
    print(f"   🔗 {article['url']}")
    print(f"   📅 {article['published_at']}")
    print()
```

### 搜索特定主题新闻
```python
# 使用 Tavily Search（推荐）
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "search_news",
        "arguments": {
            "query": "GPT-4 OpenAI",
            "from_date": "2024-01-01",
            "limit": 5
        }
    }
)

results = response.json()
for article in results["result"]:
    print(f"🔍 {article['title']}")
    print(f"   {article['description']}")
    print(f"   {article['url']}")
    print()
```

### 分析新闻文章
```python
# 使用 newspaper3k 深度分析
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "analyze_news_article",
        "arguments": {
            "url": "https://example.com/article"
        }
    }
)

analysis = response.json()["result"]
print(f"标题: {analysis['title']}")
print(f"作者: {analysis['authors']}")
print(f"发布日期: {analysis['publish_date']}")
print(f"\n摘要:\n{analysis['summary']}")
print(f"\n关键词: {', '.join(analysis['keywords'])}")
```

## 网页抓取

### 抓取网页内容
```python
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "scrape_webpage",
        "arguments": {
            "url": "https://news.ycombinator.com",
            "selector": ".storylink"  # 可选：CSS 选择器
        }
    }
)

content = response.json()["result"]
print(f"标题: {content['title']}")
print(f"内容: {content['content'][:500]}...")
```

### 提取文章正文
```python
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "extract_article",
        "arguments": {
            "url": "https://techcrunch.com/some-article"
        }
    }
)

article = response.json()["result"]
print(f"标题: {article['title']}")
print(f"正文: {article['text']}")
print(f"图片: {article['top_image']}")
```

## 浏览器自动化

### 导航并截图
```python
# 1. 导航到页面
navigate_response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "browser_navigate",
        "arguments": {
            "url": "https://news.ycombinator.com"
        }
    }
)

# 2. 截图
screenshot_response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "browser_screenshot",
        "arguments": {
            "full_page": True
        }
    }
)

# 3. 保存截图
import base64
screenshot_data = screenshot_response.json()["result"]["screenshot"]
with open("screenshot.png", "wb") as f:
    f.write(base64.b64decode(screenshot_data))

print("✅ 截图已保存")
```

### 智能抓取新闻文章
```python
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "browser_scrape_news",
        "arguments": {
            "url": "https://www.bbc.com/news/some-article"
        }
    }
)

article = response.json()["result"]
print(f"标题: {article['title']}")
print(f"内容: {article['content']}")
print(f"描述: {article['meta_description']}")
print(f"图片: {article['image']}")
```

### 搜索并提取结果
```python
response = requests.post(
    "http://localhost:8000/api/tools/execute",
    json={
        "tool_name": "browser_search",
        "arguments": {
            "query": "Python async await tutorial",
            "site": "stackoverflow.com"  # 可选：限定站点
        }
    }
)

results = response.json()["result"]
for item in results:
    print(f"📄 {item['title']}")
    print(f"   {item['url']}")
```

## 前端集成

### React 组件示例
```tsx
import React, { useState } from 'react'
import { backendClient } from '../services/backend-client'
import ToolCallDisplay from './ToolCallDisplay'

interface Message {
  role: 'user' | 'assistant'
  content: string
  toolCalls?: ToolCall[]
}

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSend = async () => {
    if (!input.trim()) return

    // 添加用户消息
    const userMessage: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // 创建助手消息
    let assistantMessage: Message = { role: 'assistant', content: '', toolCalls: [] }
    setMessages(prev => [...prev, assistantMessage])

    try {
      await backendClient.streamMessage(
        {
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content
          })),
          use_tools: true  // 启用工具
        },
        {
          onChunk: (chunk) => {
            // 更新内容
            setMessages(prev => {
              const updated = [...prev]
              updated[updated.length - 1].content += chunk
              return updated
            })
          },
          onToolCallStart: (data) => {
            // 添加工具调用
            setMessages(prev => {
              const updated = [...prev]
              const toolCalls = updated[updated.length - 1].toolCalls || []
              toolCalls.push({
                id: data.tool_id,
                tool_name: data.tool_name,
                arguments: data.arguments,
                status: 'running'
              })
              updated[updated.length - 1].toolCalls = toolCalls
              return updated
            })
          },
          onToolCallResult: (data) => {
            // 更新工具结果
            setMessages(prev => {
              const updated = [...prev]
              const toolCalls = updated[updated.length - 1].toolCalls || []
              const toolCall = toolCalls.find(t => t.id === data.tool_id)
              if (toolCall) {
                toolCall.status = 'success'
                toolCall.result = data.result
              }
              return updated
            })
          },
          onDone: () => {
            setIsLoading(false)
          },
          onError: (error) => {
            console.error(error)
            setIsLoading(false)
          }
        }
      )
    } catch (error) {
      console.error('发送失败:', error)
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[80%] rounded-lg p-3 ${
              msg.role === 'user' 
                ? 'bg-blue-500 text-white' 
                : 'bg-gray-100 text-gray-900'
            }`}>
              {msg.content}
              
              {/* 工具调用显示 */}
              {msg.toolCalls && msg.toolCalls.length > 0 && (
                <ToolCallDisplay toolCalls={msg.toolCalls} />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 输入框 */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="输入消息..."
            disabled={isLoading}
            className="flex-1 px-4 py-2 border rounded-lg"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg disabled:opacity-50"
          >
            {isLoading ? '发送中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

## 🎯 实战场景

### 场景 1：新闻聚合机器人
```python
async def news_aggregator():
    """聚合多个源的新闻"""
    
    # 1. 从 NewsAPI 获取头条
    headlines = await fetch_news(category="technology", limit=5)
    
    # 2. 用 Tavily 搜索特定主题
    ai_news = await search_news(query="AI breakthrough 2024", limit=5)
    
    # 3. 用浏览器抓取 HN 热门
    hn_top = await browser_search(query="top stories", site="news.ycombinator.com")
    
    # 4. 让 LLM 总结
    summary_prompt = f"""
    请总结以下新闻，提取关键信息：
    
    头条: {headlines}
    AI 新闻: {ai_news}
    HN 热门: {hn_top}
    """
    
    summary = await llm_chat(summary_prompt)
    return summary
```

### 场景 2：网页监控
```python
async def monitor_website(url: str, selector: str):
    """监控网页内容变化"""
    
    # 导航到页面
    await browser_navigate(url)
    
    # 提取内容
    content = await browser_get_text(selector)
    
    # 保存快照
    screenshot = await browser_screenshot(full_page=False)
    
    return {
        "url": url,
        "content": content,
        "screenshot": screenshot,
        "timestamp": datetime.now()
    }
```

### 场景 3：智能新闻推荐
```python
async def recommend_news(user_interests: list):
    """基于用户兴趣推荐新闻"""
    
    all_articles = []
    
    # 为每个兴趣搜索新闻
    for interest in user_interests:
        articles = await search_news(query=interest, limit=3)
        all_articles.extend(articles)
    
    # 让 LLM 分析和排序
    prompt = f"""
    用户兴趣: {user_interests}
    
    新闻列表:
    {all_articles}
    
    请从中选出最相关的5篇新闻，并解释推荐理由。
    """
    
    recommendations = await llm_chat(prompt, use_tools=False)
    return recommendations
```

## 🔗 相关文档

- [README_CHAT_SYSTEM.md](./README_CHAT_SYSTEM.md) - 完整系统文档
- [env.template](./env.template) - 环境配置模板
- [ZEUS_ARCHITECTURE.md](./ZEUS_ARCHITECTURE.md) - 前端架构参考

---

更多示例和最佳实践，请查看项目 Wiki 或提交 Issue 讨论！


