# 📖 Link Library 使用指南

Link Library（链接库）是 Astra AI 的站点管理系统，帮助你快速访问和分析常用的学术网站、新闻站点等。

## 🌟 功能特点

### 1. 预设站点库
内置 8 个常用站点，开箱即用：

#### 学术期刊
- 🧠 **Neurology Journal** - https://www.neurology.org
  - 神经学期刊论文
  - 推荐任务：摘要、Ideas、Problems、Essay Tasks
  
- 🌿 **Nature** - https://www.nature.com
  - Nature 期刊
  - 推荐任务：摘要、Ideas、Problems

- ⚕️ **PubMed** - https://pubmed.ncbi.nlm.nih.gov
  - 医学文献数据库
  - 推荐任务：摘要、Ideas

#### 研究数据库
- 📄 **arXiv** - https://arxiv.org
  - 预印本论文库
  - 推荐任务：摘要、Ideas、Problems

#### 科学新闻
- 🔬 **ScienceDaily** - https://www.sciencedaily.com
  - 科学新闻和研究快讯
  - 推荐任务：摘要、Ideas

#### 技术资讯
- 🔶 **Hacker News** - https://news.ycombinator.com
  - 技术新闻和讨论
  
- 💻 **TechCrunch** - https://techcrunch.com
  - 科技新闻

#### 参考资料
- 📖 **Wikipedia** - https://en.wikipedia.org
  - 百科全书
  - 推荐任务：摘要、Ideas

## 🚀 快速开始

### 访问 Link Library

1. 打开 Astra AI 侧边栏
2. 点击顶部切换到 "📖 链接库" 标签
3. 浏览预设站点或搜索站点

### 添加当前页面

**示例：添加 Neurology Journal 文章**

访问：https://www.neurology.org/doi/10.1212/WNL.0000000000214184

1. 点击 "➕ 添加当前页" 按钮
2. 系统自动提取页面信息
3. 站点添加到链接库

### 使用站点

**方法 1 - 直接访问：**
1. 在链接库找到站点
2. 点击 "🔗 访问" 按钮
3. 在新标签页打开站点

**方法 2 - 智能分析：**
1. 找到站点
2. 点击 "📚 分析" 按钮
3. 自动执行推荐的分析任务

## 📋 站点管理

### 按分类筛选

点击分类标签快速筛选：
- 🎓 **学术期刊** - 同行评审的学术论文
- 📰 **新闻资讯** - 科技和科学新闻
- 🔬 **研究数据库** - 论文和数据库
- 📚 **文档资料** - 参考文献
- ✍️ **技术博客** - 个人或团队博客
- 🔖 **其他** - 未分类站点

### 搜索站点

在搜索框输入：
- 站点名称：`neurology`
- 描述内容：`神经学`
- 标签：`medical`

支持模糊搜索，实时过滤结果。

### 查看访问统计

站点卡片右上角显示访问次数：
- 📈 **访问次数** - 记录你的使用频率
- 🔥 **热门站点** - 自动排序常用站点

## 🎨 自定义站点

### 添加自定义站点

**方法 1 - 从当前页面添加：**
```
1. 访问要添加的页面
2. 打开链接库
3. 点击 "➕ 添加当前页"
4. 自动创建站点条目
```

**方法 2 - 手动创建（即将支持）：**
```
1. 点击 "➕ 新建站点"
2. 填写站点信息：
   - 名称
   - URL
   - 分类
   - 描述
   - 图标 emoji
3. 保存
```

### 配置分析策略

为站点配置自定义分析规则：

```typescript
{
  "analysisStrategy": {
    // 内容选择器（CSS Selector）
    "contentSelectors": [".article-body", "#main-content"],
    
    // 标题选择器
    "titleSelector": "h1.article-title",
    
    // 作者选择器
    "authorSelector": ".author-name",
    
    // 日期选择器
    "dateSelector": "time.published",
    
    // 摘要选择器
    "abstractSelector": ".abstract-content",
    
    // 关键词选择器
    "keywordsSelector": ".keywords"
  }
}
```

### 设置推荐任务

配置访问站点时自动执行的任务：

```typescript
{
  "recommendedTasks": [
    "summary",      // 智能摘要
    "ideas",        // Ideas 提取
    "problems",     // Problems 分析
    "essay_tasks"   // Essay Tasks 识别
  ]
}
```

### 添加标签

为站点添加标签便于搜索和分类：

```typescript
{
  "tags": [
    "neuroscience",
    "medical",
    "journal",
    "peer-reviewed"
  ]
}
```

## 📤 导入导出

### 导出链接库

1. 点击 "💾 导出" 按钮
2. 下载 JSON 文件
3. 保存为备份或分享

**导出格式：**
```json
[
  {
    "id": "custom_1234567890",
    "name": "My Custom Site",
    "url": "https://example.com",
    "category": "academic",
    "description": "Custom research site",
    "tags": ["research", "custom"],
    "addedAt": "2024-01-01T00:00:00.000Z",
    "visitCount": 5
  }
]
```

### 导入链接库

1. 点击 "📥 导入" 按钮
2. 选择 JSON 文件
3. 自动合并到现有库
4. 去重处理

## 🎯 使用场景

### 场景 1：学术研究工作流

**设置研究站点库：**
```
1. 添加常用期刊：
   - Neurology
   - Nature Neuroscience
   - Brain
   - JAMA Neurology

2. 配置分析策略
3. 标记分类和标签

4. 研究时：
   - 在链接库选择期刊
   - 点击"分析"自动执行
   - 提取 Ideas 和 Problems
   - 高亮关键内容
```

### 场景 2：新闻聚合

**设置新闻源：**
```
添加：
- ScienceDaily
- TechCrunch
- Hacker News
- MIT Technology Review

每日工作流：
1. 依次访问各新闻源
2. 自动摘要最新内容
3. 高亮重要信息
4. 保存感兴趣的文章
```

### 场景 3：文献管理

**建立文献库：**
```
按研究主题分类：
- 标签：alzheimer, parkinson, stroke
- 分类：academic
- 配置：提取 abstract + keywords

使用时：
1. 搜索标签找到相关站点
2. 快速浏览和分析
3. 导出高亮和笔记
```

## 🔧 高级技巧

### 1. 站点自动匹配

当前页面匹配链接库中的站点时：
- 自动显示匹配提示
- 显示站点信息和推荐任务
- 一键执行分析

**匹配规则：**
- 精确 URL 匹配
- 域名匹配
- 子域名匹配

### 2. 快速访问

**键盘快捷键（计划中）：**
```
Ctrl/Cmd + K - 打开链接库
Ctrl/Cmd + 1-9 - 快速访问前9个站点
Ctrl/Cmd + F - 搜索站点
```

### 3. 批量操作

**导入预设库：**
```json
// neuroscience-sites.json
[
  {
    "name": "Journal of Neuroscience",
    "url": "https://www.jneurosci.org",
    "category": "academic",
    "tags": ["neuroscience", "journal"]
  },
  {
    "name": "Neuron",
    "url": "https://www.cell.com/neuron",
    "category": "academic",
    "tags": ["neuroscience", "cell-press"]
  }
]
```

导入后即可使用所有站点。

### 4. 团队协作

**分享站点库：**
1. 导出你的链接库
2. 发送 JSON 文件给团队
3. 团队成员导入
4. 统一使用相同站点配置

## 📊 站点统计

### 访问分析

- **总访问次数** - 累计访问统计
- **最后访问** - 记录最近访问时间
- **热门排序** - 按访问次数排序

### 使用趋势（即将支持）

- 每日访问统计
- 分类使用占比
- 站点使用热图

## 🐛 常见问题

### Q1: 添加站点失败
**A**: 确保页面已完全加载，且有有效的 title 和 URL。

### Q2: 站点不匹配
**A**: 站点匹配基于域名，确保 URL 格式正确。可以手动调整站点的 URL。

### Q3: 导入失败
**A**: 检查 JSON 格式是否正确，确保所有必需字段都存在。

### Q4: 分析策略不生效
**A**: 检查 CSS 选择器是否正确，使用浏览器开发者工具验证。

## 💡 最佳实践

### 1. 合理分类

按照你的工作流程分类：
```
研究阶段：
- 文献搜索 → 研究数据库
- 论文阅读 → 学术期刊
- 新闻跟踪 → 新闻资讯
- 文档查阅 → 文档资料
```

### 2. 标签管理

使用多层标签：
```
学科标签：neuroscience, biology, medicine
类型标签：journal, preprint, review
主题标签：alzheimer, fmri, neurotransmitter
```

### 3. 定期维护

- 删除不再使用的站点
- 更新分析策略
- 导出备份
- 整理标签

### 4. 优化工作流

为不同类型站点配置专门的分析任务：
- 学术论文 → 全部任务
- 新闻文章 → 摘要 + Ideas
- 博客文章 → 摘要
- 文档页面 → 仅提取内容

## 🔗 相关文档

- [README.md](./README.md) - 项目概览
- [READING_ASSISTANT_GUIDE.md](./READING_ASSISTANT_GUIDE.md) - 阅读辅助功能
- [USAGE_EXAMPLES.md](./USAGE_EXAMPLES.md) - 使用示例

---

**用 Link Library 打造你的个人知识门户！** 📚✨

