# 平行变量 Parallel Variable — Chrome / Edge 浏览器插件（Manifest V3）

> **平行变量（Parallel Variable）— 让世界，回应你的构想。**

在任意网页（新闻、社媒、企划案、竞品落地页、政策征求意见稿）划选文字，**右键 →「用平行变量数字居民测一下」**，立即在浏览器右侧边栏唤起真实脱敏城市数字居民，免费预估覆盖人数、AI 拆解测试方案、并实时查看居民态度分布、舆情热搜潜质与脱敏原话反馈。

- 官网：[https://parallelvariable.com](https://parallelvariable.com)
- 领取 API Key / 管理推演点数：[https://parallelvariable.com/console](https://parallelvariable.com/console)

---

## 10 秒本地加载教程（零构建、解压即用）

### Chrome / Edge 通用步骤
1. 打开扩展管理页面：
   - Chrome：地址栏输入 `chrome://extensions/`
   - Edge：地址栏输入 `edge://extensions/`
2. 打开右上角（或左侧）的 **「开发者模式」** 开关。
3. 点击 **「加载已解压的扩展程序」**，选择本目录 `integrations/parallel-variable-chrome-extension/`。
4. 点击浏览器工具栏上的「PV」图标，或在任意网页划选文字右键点击 **「用平行变量数字居民测一下」**。
5. 在侧边栏右上角点击 **「设置 API Key」**，粘贴你在 [控制台](https://parallelvariable.com/console) 获取的密钥即可开始使用。

---

## 最小权限与隐私声明

- 本插件严格遵循 **Manifest V3 最小权限原则**：
  - 仅申请 `contextMenus`（右键菜单）、`sidePanel`（右侧边栏）、`storage`（本地保存您的 API Key 与划词内容）；
  - 网络访问仅限 `https://api.parallelvariable.com/*`，**绝不申请 `<all_urls>`，绝不读取您的浏览历史、Cookie 或未划选的网页内容**。
- API Key 仅存储在您的本地浏览器 `chrome.storage.local` 中，仅在调用平行变量公开 API 时作为 Bearer 凭据发送，绝不上传至任何第三方服务。

---

## 打包为商店提审 ZIP

```bash
python3 integrations/parallel-variable-chrome-extension/build_zip.py
```

脚本会自动排除测试与文档文件，仅打包运行所需的 Manifest V3 核心文件，可直接上传至 **Microsoft Edge Add-ons** 或 **Chrome Web Store**。
