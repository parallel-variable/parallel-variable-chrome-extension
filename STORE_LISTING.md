# Edge Add-ons / Chrome Web Store 提审材料（STORE_LISTING）

---

## 一、中文商店信息（简体中文）

### 扩展名称
平行变量 Parallel Variable — 数字居民前测助手

### 一句话简介（≤ 132 字）
划选任意网页商业方案、文案或社会议题，右键一键唤起平行变量数字居民侧边栏，免费预估覆盖人数并实时获取脱敏居民反馈。

### 详细描述
**平行变量（Parallel Variable）— 让世界，回应你的构想。**

在产品上线、门店开业、营销定价或公共议题发布前，快速听见真实城市人群的反馈：
1. **划词右键直达**：在任意网页划选一段文案、产品策划或新闻议题，右键点击「用平行变量数字居民测一下」，自动在右侧边栏打开并填入内容。
2. **AI 一键拆解方案**：免费调用开放平台拆解您的构想，自动推荐观测步进单位（天/周/月）、步数、目标年龄段与核心观测目标。
3. **免费实时覆盖预估**：动态同步平台已开放地区，按样本量、性别、年龄、学历筛选，免费实时查看覆盖的数字居民人数与防窄化提示。
4. **防误扣费透明确认**：清晰展示预计推演点数区间（1 点 = ¥1）与实时账户余额，必须经您勾选确认后才会发起推演。
5. **实时轮询与立体报告**：启动后每 3 秒自动更新进度，直观呈现独立触达/决策/行动指标卡、支持/中立/反对态度分布条、舆情热搜潜质评级与精选脱敏居民真实原话。

官网与开放平台控制台：https://parallelvariable.com/console

---

## 二、English Store Listing

### Extension Name
Parallel Variable — Digital Resident Simulation Assistant

### Short Description
Highlight text on any webpage, right-click to open the Parallel Variable Side Panel, estimate audience reach for free, and run real-time digital resident simulations.

### Detailed Description
**Parallel Variable — Let the real world respond to your ideas.**

Test pricing ideas, product copy, store launches, PR responses, or public initiatives with realistic, anonymized digital residents directly from your browser Side Panel:
- **Highlight & Right-Click**: Select any text on any webpage and choose "Test with Parallel Variable" to populate the Side Panel immediately.
- **AI Scenario Breakdown**: Automatically detects scenario category, recommended step unit (DAY/WEEK/MONTH), and observation goals.
- **Free Real-Time Population Estimation**: Dynamically loads enabled regions and estimates matching digital resident counts as you adjust age, gender, and education filters.
- **Explicit Spend Confirmation**: Displays your live credit balance and estimated cost before launching any simulation.
- **Live Results & Resident Quotes**: Polls progress every 3 seconds and renders deduplicated metrics, stance distribution, public-opinion heat rating, and anonymized resident quotes.

Console & API Key: https://parallelvariable.com/console

---

## 三、权限使用说明（Single Purpose & Permissions Justification）

| 权限 / Permission | 唯一用途说明 / Justification |
|---|---|
| `contextMenus` | 仅用于注册「用平行变量数字居民测一下」划词右键菜单项。 |
| `sidePanel` | 仅用于在浏览器右侧边栏展示平行变量前测交互界面与实时推演结果。 |
| `storage` | 仅用于在用户本地 `chrome.storage.local` 保存用户自行输入的 API Key 及刚划选的待测试文本。 |
| `host_permissions: https://api.parallelvariable.com/*` | 仅用于向平行变量官方公开 API 发送用户主动触发的查询与推演请求。不申请 `<all_urls>`，不注入内容脚本，不读取浏览历史或任意网页数据。 |

---

## 四、隐私政策声明（Privacy Policy）

1. **数据最小化**：本扩展不会在后台自动采集任何网页内容、浏览历史、Cookie 或个人身份信息。仅当用户主动划选文字并点击右键菜单，或在侧边栏主动输入文本并点击操作按钮时，才会将该段待测试文本发送至 `https://api.parallelvariable.com/api/open-platform/v1/*`。
2. **凭据本地存储**：用户配置的 API Key 仅存储在本地浏览器 `chrome.storage.local` 中，仅作为 `Authorization: Bearer` 请求头发送至平行变量官方 API，绝不传输给任何第三方，也绝不打印至控制台日志。
3. **不出售/不共享数据**：本扩展不包含任何广告 SDK、第三方埋点或数据转售行为。
4. **联系方式**：如需隐私支持或账号服务，请访问 [https://parallelvariable.com](https://parallelvariable.com) 或联系 `open-platform@parallelvariable.com`。
