# 🎨 AI智能高亮测试指南

## ✅ 问题已修复

之前的问题：Content script 无法直接访问 `backendClient` 服务。

**解决方案：**
1. Sidepanel 调用后端 AI 获取关键句子
2. 通过消息传递把句子列表发送给 Content Script
3. Content Script 在页面上执行高亮操作

---

## 🚀 测试步骤

### 步骤 1：刷新扩展

```bash
# 访问 Chrome 扩展页面
chrome://extensions/

# 找到 Astra AI
# 点击刷新按钮 🔄
```

### 步骤 2：确保后端运行

```bash
# 进入后端目录
cd backend

# 启动后端（如果还没启动）
./start_conda.sh
# 或
python main.py
```

后端应该运行在 `http://localhost:8000`

### 步骤 3：测试页面

访问测试页面（建议顺序）：

#### 测试 1：Neurology Journal
```
URL: https://www.neurology.org/doi/10.1212/WNL.0000000000214184
```

#### 测试 2：ScienceDaily
```
URL: https://www.sciencedaily.com/releases/2012/06/120604142615.htm
```

#### 测试 3：Nature 文章
```
URL: https://www.nature.com/articles/
（选择任意最新文章）
```

---

## 🎯 测试方法

### 方法 A：使用对话框命令

1. 打开 Astra AI 扩展
2. 在对话框输入：
   ```
   高亮关键句子
   ```
   或
   ```
   highlight key sentences
   ```

**预期结果：**
- ⏳ 后台 AI 分析中...
- ✅ 显示消息："已高亮 X 个关键句子"
- 📄 页面上出现金色高亮（背景色：`#FFD700`）
- 📝 对话框显示识别出的句子列表

### 方法 B：使用快捷按钮

1. 打开 Astra AI 扩展
2. 点击 "📚 智能分析" 标签（如果不在此标签）
3. 点击 **"✨ 自动高亮关键内容"** 按钮

**预期结果：**
- 弹出提示："已高亮 X 个关键句子"
- 页面上出现金色高亮

---

## 🔍 验证高亮

### 1. 视觉检查

在页面上应该能看到：
- 🟡 **金色背景** 的文本
- 文本通常是完整的句子
- 高亮会有轻微的圆角和内边距

### 2. 开发者工具检查

按 `F12` 打开开发者工具，然后：

```javascript
// 查找高亮元素
document.querySelectorAll('.astra-auto-highlight')

// 应该返回 Array，长度为高亮的句子数量
```

### 3. 样式检查

高亮的 span 元素应该有以下样式：
```css
background-color: #FFD700 (金色)
padding: 2px 4px
border-radius: 3px
font-weight: bold
```

---

## 🐛 故障排除

### 问题 1：没有出现高亮

**可能原因：**
- 后端未运行
- Content script 未加载
- AI 识别失败

**解决步骤：**

1. **检查后端是否运行：**
   ```bash
   curl http://localhost:8000/api/health
   # 应该返回 {"status":"ok"}
   ```

2. **检查 Content Script 是否加载：**
   打开页面的开发者工具（F12），在 Console 中应该看到：
   ```
   [Astra AI] Interaction Handler loaded
   ```

3. **检查 API Key 配置：**
   ```bash
   # 确保 .env 中配置了 Gemini API Key
   cat .env | grep GEMINI_API_KEY
   ```

4. **查看后端日志：**
   ```bash
   # 后端终端中应该有 AI 请求日志
   # 检查是否有错误
   ```

5. **查看浏览器控制台错误：**
   - 打开扩展的 Service Worker 日志
   - 打开页面的 Console 日志
   - 查找红色错误信息

### 问题 2：高亮的句子不准确

**可能原因：**
- AI 模型选择不当
- 页面内容提取不完整

**解决方案：**

1. **检查使用的模型：**
   代码中使用的是 `gemini-2.5-pro`，这是最强大的模型。

2. **查看提取的内容：**
   在 Console 中检查 `getPageContent` 返回的内容是否完整。

3. **调整 prompt：**
   如果需要，可以修改 `sidepanel.tsx` 中的 system prompt。

### 问题 3：Chrome 消息传递失败

**症状：**
- 点击按钮没有反应
- Console 显示 "Could not establish connection"

**解决方案：**

1. **刷新扩展：**
   ```
   chrome://extensions/ → Astra AI → 刷新
   ```

2. **重新加载页面：**
   刷新测试页面，确保 Content Script 重新注入

3. **检查权限：**
   确保 `manifest.json` 中配置了正确的权限

---

## 📊 测试用例

### 用例 1：基本高亮

**步骤：**
1. 访问 Neurology Journal 文章
2. 输入 "高亮关键句子"

**预期：**
- ✅ 高亮 3-5 个句子
- ✅ 句子是完整的，有意义的
- ✅ 金色背景明显可见

### 用例 2：多次高亮

**步骤：**
1. 高亮一次
2. 清除高亮（对话输入 "清除高亮"）
3. 再次高亮

**预期：**
- ✅ 两次高亮的句子可能不同（AI 有随机性）
- ✅ 清除功能正常工作
- ✅ 不会重复高亮

### 用例 3：不同页面类型

**步骤：**
1. 在 ScienceDaily 新闻页面高亮
2. 在 Nature 学术文章页面高亮
3. 在普通博客页面高亮

**预期：**
- ✅ 所有页面都能正常高亮
- ✅ 识别的句子符合页面类型

---

## 🎨 高亮样式参考

### CSS 样式

```css
.astra-auto-highlight {
  background-color: #FFD700;
  padding: 2px 4px;
  border-radius: 3px;
  font-weight: bold;
  display: inline;
}
```

### HTML 结构示例

```html
<p>
  这是一段普通文本。
  <span class="astra-highlight astra-auto-highlight" style="...">
    这是被AI识别的关键句子，会被高亮显示。
  </span>
  这是后续的普通文本。
</p>
```

---

## 📝 测试日志模板

```
测试日期: 2025-11-XX
测试页面: 
测试方法: [ ] 对话框命令  [ ] 快捷按钮
后端状态: [ ] 运行中  [ ] 未运行

结果:
- [ ] 高亮显示成功
- [ ] 句子数量: __
- [ ] 句子质量: [ ] 优秀  [ ] 良好  [ ] 一般
- [ ] 视觉效果: [ ] 清晰  [ ] 模糊

问题:


建议:

```

---

## ✅ 成功标准

测试通过的标准：

1. **功能性**
   - ✅ 点击按钮或输入命令后，页面出现高亮
   - ✅ 高亮的是完整的句子，不是片段
   - ✅ 通常高亮 3-5 个句子

2. **准确性**
   - ✅ 高亮的句子是文章的关键内容
   - ✅ 包含主要发现、结论或重要数据
   - ✅ 不是标题、作者或元数据

3. **视觉效果**
   - ✅ 金色背景清晰可见
   - ✅ 文本可读性良好
   - ✅ 不影响页面布局

4. **性能**
   - ✅ 响应时间 < 5 秒（取决于 AI 速度）
   - ✅ 不卡顿浏览器
   - ✅ 可以清除并重新高亮

---

## 🚀 开始测试

1. 确保后端运行
2. 刷新 Chrome 扩展
3. 访问测试页面
4. 点击 "✨ 自动高亮关键内容"
5. 观察页面上的金色高亮

**预期看到：页面上关键句子被金色背景高亮！** 🎉

---

## 💡 提示

- 第一次高亮可能需要几秒钟（AI 分析）
- 不同页面的高亮效果可能不同
- 如果页面结构复杂，可能只高亮部分句子
- 学术论文通常效果最好

---

## 📞 需要帮助？

如果测试失败：

1. 查看 Console 错误信息
2. 检查后端日志
3. 确认 API Key 配置正确
4. 尝试不同的测试页面
5. 重启浏览器和后端

**开始测试吧！** 🚀

