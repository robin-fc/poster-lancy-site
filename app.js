"use strict";
(() => {
  const C = window.PosterCore;
  const $ = id => document.getElementById(id);
  const DRAFT = "lancy-poster-draft-v1", CONFIG = "lancy-poster-config-v1";
  let project = { ...C.EXAMPLE }, config = C.publicConfig({}), result, previousProject, active, lastAction, saveTimer, lastDownload, imageVersion = 0;
  const keys = { chat: "", image: "" }; // Intentionally memory-only. Never serialize this object.
  const context = document.createElement("canvas").getContext("2d");
  const fieldIds = [...Object.keys(C.LIMITS), "size", "font", "foreground", "background", "accent", "titleScale", "overlay"];
  const status = (id, text, tone = "") => { $(id).textContent = text; $(id).dataset.tone = tone; };
  function redact(text) {
    let output = String(text);
    for (const key of Object.values(keys).filter(Boolean)) output = output.split(key).join("[密钥已隐藏]");
    return output;
  }
  function render() {
    result = C.render(project, (text, size, font) => { context.font = `700 ${size}px ${font}`; return context.measureText(text).width; });
    $("poster").innerHTML = result.svg;
    $("poster").classList.toggle("wide", project.size === "wide");
    $("poster").setAttribute("aria-label", `海报预览：${project.title || "未填写标题"}`);
    $("dimensions").textContent = `${result.width} × ${result.height} px`;
    $("title-scale-value").textContent = `${project.titleScale}%`;
    $("overlay-value").textContent = `${project.overlay}%`;
    const messages = [...result.errors, ...result.warnings];
    $("layout-warnings").hidden = !messages.length;
    $("layout-warnings").textContent = messages.join("\n");
    $("export-png").disabled = $("export-svg").disabled = result.errors.length > 0;
    $("remove-background").disabled = !project.image;
    document.querySelectorAll("[data-template]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.template === project.template)));
  }
  function sync() { for (const id of fieldIds) $(id).value = project[id]; render(); }
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(DRAFT, JSON.stringify(C.validateProject(project)));
      status("save-state", "草稿已自动保存在本机 · " + new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" }));
    } catch { status("save-state", "本机保存失败（存储已满或不可用），请点击「保存项目」备份。", "error"); }
  }
  function changed(message) {
    render();
    $("project-badge").textContent = "我的项目";
    status("main-status", message || (result.errors.length ? "请按提示修正版面后再导出。" : "预览已更新，可下载或保存项目。"), result.errors.length ? "error" : "");
    status("save-state", "正在保存草稿…");
    clearTimeout(saveTimer); saveTimer = setTimeout(saveDraft, 400);
  }
  function download(blob, name) {
    if (lastDownload?.url) URL.revokeObjectURL(lastDownload.url);
    const url = URL.createObjectURL(blob);
    lastDownload = { url, name };
    const link = document.createElement("a"); link.href = url; link.download = name;
    document.body.append(link); link.click(); link.remove();
    $("download-again").hidden = false;
  }
  function jsonDownload(value, name) { download(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }), name); }
  function filename(ext) { return "拾光海报-" + (project.title.trim().replace(/[\\/:*?"<>|\r\n]/g, "").slice(0, 24) || "未命名") + "." + ext; }
  async function exportPoster(format) {
    render();
    if (result.errors.length) return status("main-status", result.errors.join(" "), "error");
    const snapshot = result, name = filename(format);
    $("export-png").disabled = $("export-svg").disabled = true;
    status("main-status", "正在制作导出文件，请稍候…");
    let url;
    try {
      await document.fonts.ready;
      const blob = new Blob([snapshot.svg], { type: "image/svg+xml;charset=utf-8" });
      if (format === "svg") download(blob, name);
      else {
        url = URL.createObjectURL(blob);
        const image = new Image(); image.src = url; await image.decode();
        const scale = Number($("export-scale").value);
        const canvas = document.createElement("canvas"); canvas.width = snapshot.width * scale; canvas.height = snapshot.height * scale;
        const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const png = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!png) throw new Error("PNG 编码失败，请尝试 1× 或使用 SVG 导出。");
        download(png, name);
      }
      status("main-status", "文件已准备并交给浏览器下载；若未出现，请点击「重新下载」并检查浏览器下载设置。", "success");
    } catch { status("main-status", "导出失败。请尝试 1×、移除背景后重试，或下载 SVG。当前项目仍可保存。", "error"); }
    finally { if (url) URL.revokeObjectURL(url); render(); }
  }
  async function rasterize(blob) {
    if (blob.size > 10 * 1024 * 1024) throw new Error("图片超过 10 MB，请压缩后上传。");
    const bytes = new Uint8Array(await blob.slice(0,16).arrayBuffer());
    const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const webp = String.fromCharCode(...bytes.slice(0,4)) === "RIFF" && String.fromCharCode(...bytes.slice(8,12)) === "WEBP";
    if (!png && !jpeg && !webp) throw new Error("仅支持有效的 PNG / JPG / WebP，不能使用 SVG 或其他格式。");
    const url = URL.createObjectURL(blob), image = new Image();
    try {
      image.src = url; await image.decode();
      if (image.naturalWidth * image.naturalHeight > 24000000) throw new Error("图片超过 2400 万像素，请缩小后重试。");
      const ratio = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/png");
    } catch (error) { throw new Error(error.message.includes("像素") ? error.message : "无法读取图片，请换一张有效图片重试。"); }
    finally { URL.revokeObjectURL(url); }
  }
  async function readJson(file, max = 16 * 1024 * 1024) {
    if (!file) throw new Error("请选择文件。");
    if (file.size > max) throw new Error("文件过大，请选择有效的项目或配置 JSON。");
    try { return JSON.parse(await file.text()); } catch { throw new Error("JSON 文件已损坏或格式不正确；当前内容未被替换。"); }
  }
  async function normalizeProject(raw) {
    const p = C.validateProject(raw);
    if (p.image) p.image = await rasterize(await (await fetch(p.image)).blob());
    return p;
  }
  function backup() { previousProject = { ...project }; $("restore-project").hidden = false; }
  function syncSettings() {
    for (const t of ["chat", "image"]) for (const k of ["provider", "mode", "base", "model", "key"]) $(`${t}-${k}`).value = k === "key" ? keys[t] : config[t][k];
  }
  function collectSettings() {
    const out = {};
    for (const t of ["chat", "image"]) {
      out[t] = {};
      for (const k of ["provider", "mode", "base", "model"]) out[t][k] = $(`${t}-${k}`).value.trim();
      for (const key of [...Object.values(keys), $("chat-key").value.trim(), $("image-key").value.trim()].filter(Boolean)) if (out[t].base.includes(key)) throw new Error("Base URL 不得包含 API Key。");
    }
    return C.publicConfig(out);
  }
  function checkModel(type) {
    const c = config[type];
    if (!c.provider || !c.base || !c.model) throw new Error("请在「模型配置」填写服务商、Base URL 和模型，并检查保存。");
    c.base = C.validateBase(c.base, c.mode);
    if (c.mode === "public" && !keys[type]) throw new Error("当前页面没有 API Key，请在「模型配置」填写后保存；Key 不会自动恢复。");
    if (!$("consent").checked) throw new Error("请先确认外发内容与费用，再勾选同意发送。");
    return { ...c, key: keys[type] };
  }
  async function readBounded(response, limit) {
    if (Number(response.headers.get("Content-Length")) > limit) throw new Error("服务返回过大，请降低图片大小后重试。");
    const reader = response.body.getReader();
    const chunks = []; let total = 0;
    try {
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > limit) { await reader.cancel(); throw new Error("服务返回过大，请降低图片大小后重试。"); }
        chunks.push(part.value);
      }
      return new Blob(chunks);
    } finally { reader.releaseLock(); }
  }
  async function boundedJson(response) {
    if (!response.ok) {
      const tips = { 401: "鉴权失败，请检查 Key。", 403: "服务拒绝访问，请检查权限。", 404: "端点或模型不存在，请检查 Base URL 与模型。", 429: "服务限流或额度不足，请稍后重试并检查账户。" };
      throw new Error(`服务返回 HTTP ${response.status}。${tips[response.status] || "请检查服务状态和协议兼容性。"}`);
    }
    const text = await (await readBounded(response, 20000000)).text();
    try { return JSON.parse(text); } catch { throw new Error("服务未返回有效 JSON，请检查是否为 OpenAI 兼容接口。"); }
  }
  async function remoteImage(data, signal) {
    const item = data?.data?.[0];
    if (item?.b64_json) {
      if (typeof item.b64_json !== "string" || item.b64_json.length > 14000000 || !/^[a-z0-9+/=]+$/i.test(item.b64_json)) throw new Error("服务返回的图片数据无效或过大。");
      return rasterize(await (await fetch("data:image/png;base64," + item.b64_json)).blob());
    }
    if (!item?.url || typeof item.url !== "string") throw new Error("响应缺少 data[0].b64_json 或 url。异步任务接口不受支持。");
    const url = new URL(item.url);
    if (url.protocol !== "https:" || C.isPrivate(url.hostname) || url.username || url.password) throw new Error("服务返回了不安全的图片地址，请自行核对并上传本地图片。");
    for (const key of Object.values(keys).filter(Boolean)) {
      let decoded;
      try { decoded = decodeURIComponent(url.href); } catch { decoded = url.href; }
      if (url.href.includes(key) || decoded.includes(key)) throw new Error("服务返回的图片地址含有当前密钥，已阻止下载。请联系服务商修正响应。");
    }
    // No Authorization header on image downloads. Redirects are rejected to avoid private targets.
    const response = await fetch(url.href, { signal, mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
    if (!response.ok) throw new Error("背景图片下载失败，请从服务商下载后手动上传。");
    return rasterize(await readBounded(response, 10 * 1024 * 1024));
  }
  function showCandidate(type, value) {
    const container = $("candidate"); container.replaceChildren(); container.hidden = false;
    const caption = document.createElement("p"); caption.textContent = "模型建议 · 尚未应用到海报，请核对后采用。"; container.append(caption);
    if (type === "chat") { const pre = document.createElement("p"); pre.textContent = `标题：${value.title}\n卖点：${value.selling}`; container.append(pre); }
    else { const img = new Image(); img.src = value; img.alt = "待采用的模型背景"; container.append(img); }
    const button = document.createElement("button"); button.textContent = type === "chat" ? "采用标题与卖点" : "用作海报背景";
    button.addEventListener("click", () => {
      if (type === "chat") { project.title = value.title; project.selling = value.selling; }
      else { imageVersion++; project.image = value; }
      sync(); changed("已采用模型建议，可继续本地编辑后导出。"); container.hidden = true;
    });
    const dismiss = document.createElement("button"); dismiss.textContent = "放弃建议"; dismiss.addEventListener("click", () => { container.replaceChildren(); container.hidden = true; });
    container.append(button, " ", dismiss);
  }
  async function runModel(type) {
    if (active) return;
    lastAction = type;
    let controller, timer, timedOut = false;
    try {
      const c = checkModel(type);
      if (type === "image" && !$("creative-prompt").value.trim()) throw new Error("请先填写背景 / 创意描述，活动文字会由本地排版。");
      controller = new AbortController(); active = controller;
      timer = setTimeout(() => { timedOut = true; controller.abort(); }, type === "chat" ? 60000 : 180000);
      $("suggest-copy").disabled = $("generate-background").disabled = true;
      $("cancel-request").hidden = false; $("retry-request").hidden = true;
      status("model-status", `正在请求 ${c.provider}，可取消。取消后服务端仍可能继续处理并计费。`);
      const content = Object.fromEntries(Object.keys(C.LIMITS).map(k => [k, project[k]]));
      const body = type === "chat" ? { model: c.model, stream: false, messages: [{ role: "system", content: '为小商家撰写真实克制的中文活动海报。只返回 JSON：{"title":"标题（最多64字）","selling":"最多3条卖点，用换行分隔，总共最多180字"}。不捏造折扣、时间、地点、资质或承诺，不添加未给出的事实。' }, { role: "user", content: JSON.stringify(content) }] } : { model: c.model, prompt: $("creative-prompt").value.trim() + "\nCreate a poster background only. No text, no letters, no logos. Leave clear negative space for local typography.", n: 1, size: "1024x1024" };
      const headers = { "Content-Type": "application/json" }; if (c.key) headers.Authorization = "Bearer " + c.key;
      const response = await fetch(c.base + (type === "chat" ? "/chat/completions" : "/images/generations"), { method: "POST", headers, body: JSON.stringify(body), signal: controller.signal, mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", redirect: "error" });
      const data = await boundedJson(response);
      if (type === "chat") {
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text !== "string" || text.length > 10000) throw new Error("服务返回的文案格式不受支持，应为非流式 Chat Completions。");
        let suggestion;
        try { suggestion = JSON.parse(redact(text).replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "")); } catch { throw new Error("文案不是有效 JSON，请重试或手动填写；当前内容未被覆盖。"); }
        if (typeof suggestion.title !== "string" || typeof suggestion.selling !== "string" || !suggestion.title.trim() || suggestion.title.length > 64 || suggestion.selling.length > 180 || suggestion.selling.split("\n").filter(Boolean).length > 3) throw new Error("模型建议超出文案限制，请重试或手动填写。");
        if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
        showCandidate(type, { title: C.cleanText(suggestion.title), selling: C.cleanText(suggestion.selling) });
      } else {
        const image = await remoteImage(data, controller.signal);
        if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
        showCandidate(type, image);
      }
      status("model-status", "已收到模型结果，尚未应用；请在下方检查后采用。", "success");
    } catch (error) {
      const message = error.name === "AbortError" ? timedOut ? "请求超时。请检查服务或稍后重试；服务端可能仍在处理。" : "请求已取消，海报内容未变；服务端可能仍在处理。" : error instanceof TypeError ? "网络或跨域读取失败。请检查服务的 CORS、网络和浏览器本地网络权限；远程图片失败可手动下载再上传。" : error.message;
      status("model-status", redact(message), "error"); $("retry-request").hidden = false;
    } finally {
      clearTimeout(timer); active = null; $("suggest-copy").disabled = $("generate-background").disabled = false; $("cancel-request").hidden = true;
    }
  }
  for (const id of fieldIds) $(id).addEventListener("input", () => { project[id] = ["titleScale", "overlay"].includes(id) ? Number($(id).value) : $(id).value; changed(); });
  document.querySelectorAll("[data-template]").forEach(b => b.addEventListener("click", () => { project.template = b.dataset.template; Object.assign(project, C.PALETTES[project.template]); sync(); changed("已切换模板与推荐配色，活动内容已保留。"); }));
  $("save-project").addEventListener("click", () => { jsonDownload(C.validateProject(project), filename("json")); status("main-status", "项目文件已准备下载，包含当前文字和背景，不含模型 Key。", "success"); });
  $("export-png").addEventListener("click", () => exportPoster("png")); $("export-svg").addEventListener("click", () => exportPoster("svg"));
  $("download-again").addEventListener("click", () => { if (!lastDownload) return; const a = document.createElement("a"); a.href = lastDownload.url; a.download = lastDownload.name; a.click(); });
  $("new-project").addEventListener("click", () => { if (!confirm("新建空白项目？当前内容可通过「恢复上一份草稿」恢复，建议先保存项目。")) return; imageVersion++; backup(); project = { ...C.EXAMPLE, image: "" }; for (const id of Object.keys(C.LIMITS)) project[id] = ""; sync(); changed("已新建空白项目，请填写活动标题。"); $("title").focus(); });
  $("restore-project").addEventListener("click", () => { if (previousProject) { imageVersion++; const current = project; project = previousProject; previousProject = current; sync(); changed("已恢复上一份项目。"); } });
  $("import-project").addEventListener("change", async event => {
    const token = ++imageVersion;
    try { const p = await normalizeProject(await readJson(event.target.files[0])); if (token !== imageVersion) return; backup(); project = p; sync(); changed("项目已打开，可继续编辑。"); }
    catch (error) { status("main-status", error.message, "error"); } finally { event.target.value = ""; }
  });
  $("background-file").addEventListener("change", async event => {
    const token = ++imageVersion;
    try { const file = event.target.files[0]; if (!file) return; status("main-status", "正在处理本地背景图片…"); const image = await rasterize(file); if (token !== imageVersion) return; project.image = image; changed("背景已转为安全的本地素材，可直接导出。"); }
    catch (error) { status("main-status", error.message, "error"); } finally { event.target.value = ""; }
  });
  $("remove-background").addEventListener("click", () => { imageVersion++; project.image = ""; changed("背景已移除，当前使用纯色底色。"); });
  $("open-settings").addEventListener("click", () => { syncSettings(); $("settings").showModal(); });
  $("close-settings").addEventListener("click", () => $("settings").close());
  $("settings-form").addEventListener("submit", event => {
    event.preventDefault();
    try {
      const next = collectSettings();
      for (const type of ["chat", "image"]) {
        const key = $(`${type}-key`).value.trim();
        if (key && (next[type].base.includes(key) || /[\s\r\n]/.test(key))) throw new Error("Key 不得放在 URL 中或包含空白字符。");
      }
      config = next; for (const type of ["chat", "image"]) keys[type] = $(`${type}-key`).value.trim();
      try { localStorage.setItem(CONFIG, JSON.stringify(config)); status("settings-status", "配置格式检查通过，已保存无密钥设置。Key 仅当前页面可用；尚未测试服务连通性。", "success"); }
      catch { status("settings-status", "配置当前页面可用，但浏览器禁止保存。Key 仍仅保留在内存。", "error"); }
      status("model-status", "配置已更新，生成前请核对外发内容并勾选同意。");
    } catch (error) { status("settings-status", error.message, "error"); }
  });
  $("clear-keys").addEventListener("click", () => { active?.abort(); keys.chat = keys.image = ""; $("chat-key").value = $("image-key").value = ""; status("settings-status", "当前页面的 Key 已清除。", "success"); });
  $("export-config").addEventListener("click", () => { try { jsonDownload(collectSettings(), "拾光海报-无密钥配置.json"); status("settings-status", "无密钥配置已准备下载。", "success"); } catch (error) { status("settings-status", error.message, "error"); } });
  $("import-config").addEventListener("change", async event => {
    try { const raw = await readJson(event.target.files[0], 20000); if (raw.version !== 1) throw new Error("不支持的配置版本。"); const next = C.publicConfig(raw); active?.abort(); config = next; keys.chat = keys.image = ""; syncSettings(); status("settings-status", "已载入非敏感配置并清除旧 Key；请填写 Key 后检查保存。文件中的 Key 不会被导入。", "success"); }
    catch (error) { status("settings-status", error.message, "error"); } finally { event.target.value = ""; }
  });
  $("suggest-copy").addEventListener("click", () => runModel("chat")); $("generate-background").addEventListener("click", () => runModel("image"));
  $("retry-request").addEventListener("click", () => { if (lastAction) runModel(lastAction); });
  $("cancel-request").addEventListener("click", () => active?.abort());
  $("clear-local").addEventListener("click", () => { if (!confirm("清除本机草稿和模型配置？当前画布仍保留，可保存项目。")) return; clearTimeout(saveTimer); active?.abort(); try { localStorage.removeItem(DRAFT); localStorage.removeItem(CONFIG); localStorage.removeItem("ai-image-config"); } catch {} keys.chat = keys.image = ""; config = C.publicConfig({}); status("save-state", "本机草稿与配置已清除，后续编辑会重新保存草稿。", "success"); });
  window.addEventListener("beforeunload", () => { if (saveTimer) saveDraft(); if (lastDownload) URL.revokeObjectURL(lastDownload.url); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && saveTimer) saveDraft(); });
  async function init() {
    let notice = "示例已载入。请替换活动内容后再投放。";
    try { if (localStorage.getItem("ai-image-config")) { localStorage.removeItem("ai-image-config"); notice += "旧版含 Key 配置已删除，请重新配置。"; } } catch {}
    try { const saved = localStorage.getItem(CONFIG); if (saved) config = C.publicConfig(JSON.parse(saved)); } catch { status("model-status", "旧模型配置无法读取，请重新填写；模板功能仍可使用。", "error"); }
    syncSettings();
    try { const saved = localStorage.getItem(DRAFT); if (saved) { project = await normalizeProject(JSON.parse(saved)); $("project-badge").textContent = "本机草稿"; status("save-state", "已恢复本机草稿 · Key 不会恢复"); notice = "已恢复本机草稿。可继续编辑或导出。"; } }
    catch { status("save-state", "草稿损坏或无法读取，未覆盖原始存储；可通过打开项目恢复备份。", "error"); }
    await document.fonts.ready; sync(); status("main-status", notice);
  }
  init();
})();
