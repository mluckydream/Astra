# Astra AI 快速入门指南

## 🚀 5分钟快速开始

### 1. 安装扩展

您的扩展已经在开发模式下运行！现在只需在Chrome中加载它：

```bash
# 开发服务器已启动在 pnpm dev
# 构建输出在: build/chrome-mv3-dev
```

**在Chrome中安装：**
1. 打开 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择: `/Users/edy/Desktop/Learn/astra/build/chrome-mv3-dev`

### 2. 配置已完成 ✅

您的配置已自动从 `.env` 文件加载：

- ✅ **Provider**: Gemini
- ✅ **API Key**: sk-jsiE3...C0h1ha
- ✅ **Base URL**: https://apihk.unifyllm.top/v1
- ✅ **Model**: gemini-2.5-pro

**无需额外配置，直接使用！**

### 3. 开始使用

#### 打开侧边栏
- 点击浏览器工具栏的 **Astra图标** 🚀
- 或右键页面 → "Open Astra Sidepanel"

#### 基础对话
```
你: 你好，请介绍一下你自己
AI: [实时流式回复]
```

#### 分析文章 📊
1. 打开任意文章网页（如Medium、博客等）
2. 点击侧边栏的 **文档图标** 📄
3. 点击 "Analyze Current Page"
4. 查看：
   - 🎯 **蓝色高亮**: Essay Tasks
   - 💡 **绿色高亮**: Key Ideas
   - ⚠️ **橙色高亮**: Problems
   - 📝 **紫色框**: Summary

#### 浏览器自动化 🤖
在对话中直接命令：
```
你: 帮我打开 https://google.com
你: 截取当前页面的屏幕
你: 点击页面上的搜索按钮
```

## 📋 功能清单

### ✅ 已实现的功能

- [x] **双AI模型支持**
  - [x] Gemini (通过OpenAI兼容API)
  - [x] OpenAI
  - [x] 一键切换模型

- [x] **智能对话**
  - [x] 流式输出
  - [x] 消息历史
  - [x] 上下文理解

- [x] **文章分析**
  - [x] 自动提取内容
  - [x] Essay Task识别
  - [x] Ideas提取
  - [x] Problems分析
  - [x] 智能摘要
  - [x] 页面高亮

- [x] **浏览器自动化**
  - [x] 页面导航
  - [x] 元素点击
  - [x] 表单填充
  - [x] 文本提取
  - [x] 屏幕截图
  - [x] JS执行

- [x] **UI/UX**
  - [x] Chrome侧边栏
  - [x] 深色模式
  - [x] 响应式设计
  - [x] 设置面板

## ⚙️ 修改配置

如果需要更改API密钥或切换模型：

### 方法1: 通过UI（推荐）
1. 点击侧边栏右上角 **⚙️ 设置图标**
2. 选择 Provider (Gemini 或 OpenAI)
3. 填入配置
4. 点击 "Save Settings"

### 方法2: 编辑 .env 文件
```env
# 修改 .env 文件
GEMINI_API_KEY=your_new_key
GEMINI_BASE_URL=https://apihk.unifyllm.top/v1
GEMINI_MODEL=gemini-2.5-pro

# 重新加载扩展
# chrome://extensions → 点击刷新按钮
```

## 🐛 常见问题

### Q: 侧边栏打不开？
**A**: 检查Chrome版本，需要 114+ 支持Side Panel API

### Q: AI没有响应？
**A**:
1. 打开设置面板检查API密钥
2. 查看浏览器控制台(F12)的错误信息
3. 确认API端点可访问

### Q: 文章分析没结果？
**A**:
1. 确保页面有明显的文章内容
2. 尝试刷新页面后重新分析
3. 某些网站可能有反爬虫保护

### Q: 高亮不显示？
**A**: 点击 "Clear" 按钮清除旧高亮，然后重新分析

## 📚 使用示例

### 示例1: 学术文章分析
```
1. 打开论文网页
2. 点击 📄 分析文章
3. 查看高亮的研究问题、方法、结论
4. 阅读AI生成的摘要
```

### 示例2: 网页自动化
```
对话：
你: 帮我搜索"AI技术"
AI: 好的，请问您想在哪个网站搜索？
你: 在Google搜索
AI: [自动打开Google并执行搜索]
```

### 示例3: 多轮对话
```
你: 什么是大语言模型？
AI: [详细解释]
你: 请用更简单的语言解释
AI: [通俗解释，保留上下文]
```

## 🎯 高级功能

### Playwright API使用
在代码中调用浏览器自动化：

```typescript
import { BrowserAutomation } from './services/browser-automation'

// 导航到页面
await BrowserAutomation.navigate('https://example.com')

// 点击元素
await BrowserAutomation.click('#login-btn')

// 填充表单
await BrowserAutomation.fill('#email', 'user@example.com')

// 获取文本
const title = await BrowserAutomation.getText('h1')

// 截图
const screenshot = await BrowserAutomation.screenshot()
```

## 📊 性能优化

- ✅ 流式输出减少等待时间
- ✅ 智能缓存API配置
- ✅ 异步加载优化
- ✅ Tailwind CSS按需加载

## 🔐 隐私与安全

- ✅ API密钥本地存储（Chrome Storage）
- ✅ 不上传用户数据
- ✅ HTTPS加密通信
- ✅ 仅访问用户授权的页面

## 📖 更多资源

- [完整README](./README.md)
- [Plasmo文档](https://docs.plasmo.com/)
- [Gemini API](https://ai.google.dev/)
- [OpenAI API](https://platform.openai.com/docs)

---

**现在开始体验Astra AI吧！** 🚀

有问题？查看完整README或在GitHub提Issue。