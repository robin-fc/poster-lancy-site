# 拾光海报：产品定位与验收

## 定位
面向小商家和运营人员的静态、本地优先海报工作台。活动信息 → 可编辑模板 → 实时版式 → 本地素材或可选模型背景 → PNG/SVG → 保存项目继续编辑。无需帐号、无需 Key 即可产出。

## 实施范围
保持 HTML/CSS/原生 JavaScript，不引入编辑器依赖。采用 SVG 统一排版和高清导出；中文由本地字体渲染。模型仅辅助文案和背景，不承担活动文字渲染。仅实现 OpenAI 兼容 Chat Completions / Images Generations；服务商、Base URL、模型、Key 由使用者提供，浏览器直连。

## 现状检查
- 当前 checkout 无用户未提交改动。
- 旧实现主要为通用生图聊天，缺少模板、可编辑文字、项目恢复与海报排版。
- 旧 `ai-image-config` 把 Key 持久写入 localStorage；迁移时移除旧配置，不恢复旧 Key。
- 纯静态，无 i18n 语言包、扫描或裁剪，无 Next.js 与生产构建步骤。

## 核心验收路径
1. 不填密钥，录入标题、卖点、活动时间地点、行动引导；切换模板和尺寸，调整颜色背景。
2. 长文本自动换行缩小；超出安全版面时阻止导出并解释修正方法。
3. 导出 1×/2× PNG、可编辑文字 SVG；项目 JSON 包含内嵌背景，不包含 Key。
4. 自动恢复本机草稿；保存/打开项目；损坏文件有可恢复错误。
5. 配置检查、无 Key、取消、超时、CORS/网络错误具有真实状态；不调用未配置服务，不伪造生成成功。
6. 手机布局、键盘、可见焦点、标签；私密编辑器 noindex，公开说明与隐私、自托管可抓取。

## 参考与许可
2026-12-14 联网核对 [Excalidraw 仓库](https://github.com/excalidraw/excalidraw) 与 [MIT 许可](https://github.com/excalidraw/excalidraw/blob/master/LICENSE)：参考本地优先、开放 JSON 项目文件、PNG/SVG 导出模式。核对 [Penpot 仓库](https://github.com/penpot/penpot) 为 MPL-2.0，参考工作区/属性面板和 SVG 设计思路。未复制这两个项目代码、素材或引入依赖，本站原 MIT 许可保留。所有模板和图形为本项目实现。

## 验收记录
完整实现、实际验证、截图和边界记录见下文。外部模型联调须用户自行提供服务与凭证，本任务不调用付费模型。

## 完成结果（2026-12-14）

- 实现公开说明首页 `index.html`、私密编辑器 `editor.html` 和可抓取 `guide.html`。保留原生静态架构，无运行时包、无 npm 安装或框架构建。
- 工作台打通活动字段 → 3 种模板/3 种尺寸 → 本地 SVG 实时排版 → 配色/字体/标题大小/背景遮罩 → 原尺寸/2× PNG 和文字可编辑 SVG → JSON 项目保存打开/自动草稿/上一份项目恢复。
- SVG 与 PNG 使用相同排版；中文不交给图像模型。长文自动换行缩小；标题空白、内容溢出、卖点超过三条均明确提示并阻止导出。配色对比与低遮罩有警告。
- 本地图片仅接受真实 PNG/JPG/WebP 签名，10 MB/2400 万像素上限，重新编码为最长边 2048 像素素材；导出仅使用内嵌图。伪装 SVG 被拒绝；远程模型图先 CORS 读取、限制体积、重编码，不把远程 URL 直接画进海报。
- 独立的用户文本/图像服务配置，真实实现 OpenAI 兼容协议；支持本机 loopback 直连，公开 HTTPS 与本机模式明确区分，无服务器代理。拒绝私有字面地址、凭证 URL、查询参数、错误端点；不跟随重定向。
- Key 始终仅当前页面内存；删除旧版 `ai-image-config`，不迁移旧 Key。无密钥配置导入导出采用字段白名单，导入清空旧 Key。错误不回显服务响应体，文案回显会隐藏当前 Key，图片地址若包含当前 Key 则拒绝下载。
- 生成前要求用户同意外发与费用，格式先校验；生成有等待、取消、60/180 秒超时、手动重试与错误引导。文案/背景先预览后采用，绝不假装未配置模型已成功。
- 桌面工作区独立滚动，手机提供固定区域导航、无横向溢出；标签、键盘焦点、原生对话框 Escape 均已验收。修复防抖保存最后 400ms 在立即刷新时丢失的问题，离开页面/后台切换会补写待保存草稿。
- 补齐 canonical、OG/Twitter、WebApplication JSON-LD、robots/sitemap、原创 favicon 与真实 1200×630 `assets/social.png`。编辑器 meta/noindex 与 HTTP X-Robots-Tag；不提供包含项目内容的 URL。
- 新增 `.vercelignore`，不发布 docs/tests/scripts/上传目录/私有环境文件；本地验收服务器只服务产品文件白名单。README 和公开说明覆盖隐私、外发、自托管、字体、投放核对、许可证和兼容范围。

## 实际验证

全部在本子项目当前 checkout 完成，未提交、推送或部署，未编辑其他子站或根目录。未引入第三方编辑器代码或依赖。

| 命令/检查 | 结果 |
| --- | --- |
| `node --check app.js` | 通过 |
| `node --check poster-core.js` | 通过 |
| `node --check scripts/serve.cjs` | 通过 |
| `node --check tests/browser.cjs` | 通过 |
| `node --test tests/core.test.cjs` | 4 组通过；覆盖 9 种模板尺寸、排版与溢出、项目安全、地址/配置边界 |
| `node tests/browser.cjs` | 48 项通过，浏览器 JS 错误 0；详见 `docs/screenshots/browser-results.json` |
| `node tests/static.cjs` | 7 个产品路径 HTTP 200；3 个内部路径 HTTP 404；编辑器 X-Robots-Tag、JSON-LD、social PNG 1200×630 通过 |
| `git diff --check` | 通过（仅 Git 现有 CRLF 提示） |

浏览器插件 CUA 库存未提供 Chrome 或 IAB 连接，尝试明确返回 unavailable；随后使用本机已有 Chrome + 已预装 Playwright 的独立无头上下文进行真实页面与下载测试，未操作其他任务标签。浏览器测试的 `PLAYWRIGHT_MODULE` 指向现有工具运行时的 Playwright 包，不是产品依赖，不下载新浏览器。

视口：桌面 1440×1000、手机 390×844。验证内容包括：9 种模板尺寸能导出；填写与配色更新；真正下载并解析 PNG 签名和 2160×2880 尺寸；SVG 含可编辑 `<tspan>`；项目/背景文件往返；自动草稿与立即刷新；新建与恢复；损坏 JSON 保留工作；空标题/长文/XSS 文本；伪装 SVG 拒绝；无配置错误；私有地址拒绝；Key 不落盘、不出现在配置导出、刷新清空、旧版配置清除；等待/取消/503 重试；文案与背景先审核采用；远程图片读取失败提示手动上传；移动无溢出与 PNG 下载；键盘可见焦点与 Escape。

本地协议桩明确标注为“非真实模型”，采用 Playwright 请求拦截验证响应形状、取消/HTTP 错误、base64 处理和远程图片读取失败，不向服务商或外部图片主机发请求，不宣称外部生成成功。

## 截图与真实产物

- `docs/screenshots/01-home-desktop.png`：公开首页。
- `docs/screenshots/02-editor-desktop.png`：桌面模板工作台。
- `docs/screenshots/03-overflow-error.png`：长文溢出错误。
- `docs/screenshots/04-model-error.png`：本地协议桩 HTTP 错误。
- `docs/screenshots/05-home-mobile.png`：手机公开页。
- `docs/screenshots/06-editor-mobile.png`：手机全页。
- `docs/screenshots/06-editor-mobile-preview.png`：手机画布与导出操作。
- `docs/screenshots/07-settings-mobile.png`：手机配置对话框。
- `docs/screenshots/poster-output-2x.png`：真实 2160×2880 海报下载。
- `docs/screenshots/poster-output.svg`：真实可编辑文字 SVG 下载。
- `docs/screenshots/poster-project.json` / `poster-project-background.json`：项目往返样本。
- `docs/screenshots/poster-with-background.png` / `poster-mobile.png`：本地背景与手机下载样本。
- `docs/screenshots/config-no-key.json`：不含 Key 的配置下载。

## 边界与未验证项

- 未提供真实模型服务凭证，不进行付费外部调用。真实服务 CORS、模型权限、费用、图像质量和生成时长须用户用自己的服务验证；不构成模板制作与导出的阻塞。
- 远程图片失败由受控请求拦截触发，验证错误保护流程；未声称某个真实外部 CDN 的 CORS 已通过。
- 仅支持同步 OpenAI 兼容接口，旧 grsai/Agnes 专有协议、图生图、异步轮询不在当前支持范围，界面/README/帮助均已准确说明。
- 字体使用系统字体。SVG 在其他设备可能替换字体；固定视觉效果请用 PNG。无 CMYK、出血或专业印前验证。
- Vercel 部署未执行，`.vercelignore` 与 headers 仅本地配置/语法检查；线上缓存、搜索收录、社交平台抓图须部署后验证。
- 本次固定 3103 的专用服务关闭结果见下面清理记录。


## 清理记录

本任务自行启动的服务为 `node scripts/serve.cjs`，exec 会话 16264，PID 24728。通过该会话发送 Ctrl+C 后退出；随后验证 PID 不存在，HTTP fetch 3103 连接已关闭。未停止其他任务服务，所有独立浏览器上下文均在测试 finally 中关闭。CIM 进程详情读取受本机权限限制，未据此操作任何未知进程。
