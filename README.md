# 拾光海报 / Lancy Poster

面向运营与小商家的活动海报工作台。纯静态 HTML/CSS/JavaScript，MIT，无运行时依赖，无账号、运营者 Key 或模型调用后端。

## 已实现

- 活动信息 → 3 种可编辑模板 → 竖版/方形/横版实时预览 → 配色、字体、标题大小、背景遮罩 → PNG/SVG 高清下载。
- 文案本地排版，自动换行缩小；超出版面阻止导出，支持中文与多行。PNG 原尺寸/2×，SVG 保留文字（依赖打开设备的字体）。
- PNG/JPG/WebP 本地背景安全重编码，10 MB / 2400 万像素限制，最长边 2048；内嵌到项目，不依赖远程链接。
- 本机自动草稿、项目 JSON 保存/打开、替换项目后恢复上一份、坏文件保护、清除本机数据。
- 可选用户自配模型：OpenAI 兼容非流式 Chat Completions 文案建议、同步 Images Generations 背景。明确同意后直连，结果预览并手动采用；超时、取消、重试、格式与跨域错误。
- Key 仅页面内存，刷新清除，无记住功能。配置/项目导出不含 Key，配置导入忽略 Key 并清除旧 Key。新版移除旧 `ai-image-config`（含旧持久密钥），不会沿用旧凭证。
- 公开产品说明、隐私/自托管/来源页、canonical/OG/Twitter、真实 1200×630 social PNG、favicon、robots/sitemap。私密编辑器 noindex，不把活动内容写入 URL。

## 本地运行

已有 Node.js 即可，无需 npm install：

```sh
node scripts/serve.cjs
```

访问 http://127.0.0.1:3103 。固定端口，不自动递增；占用时先确认归属，勿关闭其他任务服务。服务器仅公开产品文件白名单，Ctrl+C 关闭。

## 验证

```sh
node --check app.js
node --check poster-core.js
node --check scripts/serve.cjs
node --test tests/core.test.cjs
```

无框架 lint/build 步骤。确定性测试覆盖 9 组模板尺寸、排版/溢出、项目安全与配置地址边界。

真实浏览器测试（需自行安装 Playwright 作为本地测试工具，不是产品依赖，并有 Chrome）：

```sh
# 先在单独终端启动上述本地服务；不要重复启动
# PLAYWRIGHT_MODULE 指向自己的 playwright 包路径，CHROME_PATH 指向 Chrome
node tests/browser.cjs
```

测试使用本机 Playwright 包与已安装 Chrome；包或浏览器位于自定义目录时请配置 `PLAYWRIGHT_MODULE`、`CHROME_PATH`。测试新建独立无头浏览器上下文，输出截图和真实下载文件到 `docs/screenshots/`。取消、HTTP 错误、协议响应和远程图片读取失败使用明确标记的拦截桩，不产生真实外部模型或图片主机请求，不代表真实外部模型联调。

完整记录见 [产品验收](docs/product-acceptance.md)，浏览器结果见 `docs/screenshots/browser-results.json`。

## 模型协议与限制

填写自己的服务商、Base URL（到 `/v1` 等版本前缀）、模型和 Key。公开模式只允许公开 HTTPS 地址；本机模式仅允许 localhost / 127.0.0.1 / [::1]。无服务端代理，无内网中转。浏览器 CORS、本地网络权限或混合内容限制可能阻塞本机连接。

文本发送 `POST /chat/completions`，非流式 JSON 文案建议；图像发送 `POST /images/generations`，`model/prompt/n:1/size:1024x1024`，接收 `data[0].b64_json` 或 `data[0].url`。不支持 Responses、异步轮询、图生图、厂商专有协议。远程图片需要 CORS 可读，不携带 Key，不跟随跳转；失败可自行下载后上传。

未进行真实外部模型调用，服务兼容性、收费和生成质量需要最终用户使用自己的服务验证。取消浏览器请求不保证取消服务端任务或费用。详见可公开访问的 [使用与隐私](guide.html)。

## 静态部署

发布 `index.html`、`editor.html`、`guide.html`、`styles.css`、`app.js`、`poster-core.js`、`assets/`、`robots.txt`、`sitemap.xml`、`LICENSE`。不要发布 Git、验收截图/JSON、脚本或本地项目文件。Vercel 使用 `.vercelignore` 排除内部目录，并为编辑器添加 `X-Robots-Tag`。其他主机请使用同等文件白名单。

正式域名为 `https://poster.lancy.site`；更换域名时同步更新 canonical、OG、Twitter 图片和 sitemap/robots。当前仅修改本地源码，不提交、不推送、不部署。

## 开源来源

保留项目原 [MIT 许可](LICENSE)。模板/SVG 图形为本站实现，无第三方字体素材依赖。参考 Excalidraw（MIT）的本地优先与开放项目/导出流程、Penpot（MPL-2.0）的 SVG 与属性编辑交互；未复制其代码、素材或引入其依赖。仓库与许可证核对链接记录在产品验收和说明页。

静态 HTTP/SEO 验证（需上述验收服务运行）：`node tests/static.cjs`。检查产品资源、编辑器 noindex、私有目录隔离、JSON-LD 和社交图片尺寸。
