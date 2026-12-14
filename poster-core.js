/* Original lightweight SVG layout implementation. No third-party runtime dependencies. */
(function (root) {
  "use strict";
  const SIZES = { portrait: [1080, 1440], square: [1080, 1080], wide: [1920, 1080] };
  const PALETTES = {
    promo: { foreground: "#3f2921", background: "#f4e5d4", accent: "#b34529" },
    editorial: { foreground: "#283d31", background: "#e5eacb", accent: "#587047" },
    night: { foreground: "#f1edda", background: "#243930", accent: "#ddc276" }
  };
  const LIMITS = { brand: 32, title: 64, selling: 180, when: 80, where: 100, cta: 48, note: 160 };
  const EXAMPLE = { version: 1, template: "editorial", size: "portrait", brand: "拾光咖啡 / 周末计划", title: "好咖啡\n一起喝。", selling: "周末第二杯半价\n把休息时间留给朋友", when: "12 月 19–20 日 · 10:00–18:00", where: "拾光咖啡 · 街角店", cta: "带上朋友，到店即享 →", note: "示例内容 · 同价或低价饮品参与，不与其他优惠同享", font: "serif", titleScale: 100, overlay: 80, image: "", ...PALETTES.editorial };
  const xml = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
  function cleanText(value) { return String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\r\n?/g, "\n"); }
  function validateProject(raw) {
    if (!raw || raw.version !== 1 || !PALETTES[raw.template] || !SIZES[raw.size]) throw new Error("项目格式或版本不支持，请打开拾光海报 v1 项目文件。");
    const p = { version: 1, template: raw.template, size: raw.size };
    for (const [key, limit] of Object.entries(LIMITS)) {
      if (typeof raw[key] !== "string" || raw[key].length > limit) throw new Error(`项目中的 ${key} 字段无效或超出字数限制。`);
      p[key] = cleanText(raw[key]);
    }
    for (const key of ["foreground", "background", "accent"]) {
      if (!/^#[0-9a-f]{6}$/i.test(raw[key])) throw new Error("项目配色格式无效。");
      p[key] = raw[key];
    }
    if (!["sans", "serif"].includes(raw.font)) throw new Error("项目字体设置无效。");
    p.font = raw.font;
    for (const [key, min, max] of [["titleScale", 75, 125], ["overlay", 0, 100]]) {
      if (!Number.isFinite(raw[key]) || raw[key] < min || raw[key] > max) throw new Error("项目视觉参数超出范围。");
      p[key] = raw[key];
    }
    if (typeof raw.image !== "string" || raw.image.length > 15000000 || (raw.image && !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(raw.image))) throw new Error("项目背景必须是内嵌的 PNG / JPG / WebP 图片。");
    p.image = raw.image;
    return p;
  }
  function wrap(text, size, width, measure) {
    const lines = [];
    for (const paragraph of cleanText(text).split("\n")) {
      let line = "";
      for (const char of Array.from(paragraph)) {
        if (line && measure(line + char, size) > width) { lines.push(line); line = char; }
        else line += char;
      }
      lines.push(line);
    }
    return lines;
  }
  function fit(text, width, height, max, min, measure) {
    if (!text.trim()) return { lines: [], size: max, overflow: false };
    let size = max;
    let lines = [];
    for (; size >= min; size -= 2) {
      lines = wrap(text, size, width, measure);
      if (lines.length * size * 1.28 <= height && lines.every(line => measure(line, size) <= width + .1)) return { lines, size, overflow: false };
    }
    size = min;
    lines = wrap(text, size, width, measure);
    const count = Math.max(1, Math.floor(height / (size * 1.28)));
    return { lines: lines.slice(0, count).map((line, i) => i === count - 1 ? line.slice(0, -1) + "…" : line), size, overflow: true };
  }
  function contrast(a, b) {
    const lum = hex => {
      const rgb = hex.slice(1).match(/../g).map(v => parseInt(v, 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    };
    const x = lum(a), y = lum(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }
  function render(p, measureText) {
    const [w, h] = SIZES[p.size];
    const wide = p.size === "wide", square = p.size === "square";
    const x = 76, width = wide ? 920 : w - 152;
    const family = p.font === "serif" ? "Georgia, 'Songti SC', SimSun, serif" : "'PingFang SC', 'Microsoft YaHei', Arial, sans-serif";
    const warnings = [], errors = [];
    const measure = measureText ? (t, s) => measureText(t, s, family) : (t, s) => Array.from(t).reduce((n, c) => n + (/[\x00-\x7f]/.test(c) ? .65 : 1), 0) * s;
    let body = `<rect width="${w}" height="${h}" fill="${p.background}"/>`;
    if (p.image) body += `<image href="${p.image}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/><rect width="${w}" height="${h}" fill="${p.background}" opacity="${p.overlay / 100}"/>`;
    if (p.template === "promo") body += `<rect width="${w}" height="18" fill="${p.accent}"/><path d="M76 155H${w - 76}" stroke="${p.accent}" stroke-width="3"/>`;
    if (p.template === "editorial") body += `<circle cx="${w - 20}" cy="${h * .37}" r="${wide ? 235 : 260}" fill="none" stroke="${p.accent}" stroke-width="68" opacity=".12"/>`;
    if (p.template === "night") body += `<rect x="28" y="28" width="${w - 56}" height="${h - 56}" fill="none" stroke="${p.accent}" stroke-width="2"/><path d="M${w - 155} 80v88m-44-44h88" stroke="${p.accent}" stroke-width="3"/>`;
    const labels = { brand: "品牌", title: "标题", selling: "卖点", when: "时间", where: "地点", cta: "行动引导", note: "补充规则" };
    function box(key, bx, by, bw, bh, max, min, color = p.foreground, bold = false) {
      const text = p[key];
      const result = fit(text, bw, bh, max, min, measure);
      if (result.overflow) errors.push(`${labels[key]}超出版面，请缩短内容、减少换行或改用竖版。`);
      if (key === "title" && result.size < max - 12 && text.trim()) warnings.push("标题已自动缩小；建议精简为一句话以便远距离阅读。");
      body += `<g clip-path="url(#clip-${key})"><defs><clipPath id="clip-${key}"><rect x="${bx}" y="${by}" width="${bw}" height="${bh}"/></clipPath></defs><text fill="${color}" font-family="${xml(family)}" font-size="${result.size}" font-weight="${bold ? 700 : 400}">${result.lines.map((line, i) => `<tspan x="${bx}" y="${by + result.size + i * result.size * 1.28}">${xml(line)}</tspan>`).join("")}</text></g>`;
    }
    box("brand", x, 74, wide ? 1700 : 850, 62, 30, 22, p.foreground, true);
    box("title", x, wide ? 206 : square ? 185 : 210, width, wide ? 350 : square ? 280 : 430, (p.template === "promo" ? 152 : 140) * p.titleScale / 100, 42, p.template === "promo" ? p.accent : p.foreground, true);
    box("selling", x, wide ? 620 : square ? 505 : 705, width, wide ? 170 : square ? 165 : 210, 44, 24, p.foreground, true);
    const dx = wide ? 1130 : x, dw = wide ? 700 : width;
    const dy = wide ? 248 : square ? 725 : 990;
    body += `<path d="M${dx} ${dy - 28}H${dx + dw}" stroke="${p.accent}" stroke-width="2"/>`;
    box("when", dx, dy, dw, 74, 30, 20);
    box("where", dx, dy + 85, dw, 92, 30, 20);
    const cy = wide ? 640 : square ? 920 : 1215;
    if (p.cta.trim()) body += `<rect x="${dx}" y="${cy}" width="${dw}" height="86" rx="${p.template === "night" ? 0 : 4}" fill="${p.foreground}"/>`;
    box("cta", dx + 23, cy + 13, dw - 46, 59, 31, 20, p.background, true);
    box("note", dx, wide ? 785 : square ? 1025 : 1330, dw, wide ? 170 : square ? 46 : 80, 22, 16);
    if (!p.title.trim()) errors.push("请先填写活动标题，再导出海报。");
    if (p.selling.split("\n").filter(s => s.trim()).length > 3) errors.push("卖点最多 3 条，请删除多余行。");
    if (contrast(p.foreground, p.background) < 4.5 || contrast(p.accent, p.background) < 3) warnings.push("当前文字或强调色与底色对比偏低，建议调整颜色后再投放。");
    if (p.image && p.overlay < 70) warnings.push("图片遮罩较低，请检查每一处文字是否清晰可读。");
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${xml(p.title || "未命名海报")}</title>${body}</svg>`, errors, warnings, width: w, height: h };
  }
  function isPrivate(host) {
    host = host.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || !host.includes(".")) return true;
    if (host.includes(":")) return true; // Public model endpoints use DNS / IPv4; no IPv6 literals.
    const m = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (!m) return false;
    const [a,b] = m.slice(1).map(Number);
    return a === 0 || a === 10 || a === 127 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127 || a === 198 && (b === 18 || b === 19) || a >= 224;
  }
  function validateBase(base, mode) {
    let u;
    try { u = new URL(base); } catch { throw new Error("请填写完整的 Base URL。"); }
    if (u.username || u.password || u.search || u.hash) throw new Error("Base URL 不得包含帐号、密码、查询参数或片段。");
    if (mode === "local") {
      if (!["localhost", "127.0.0.1", "[::1]"].includes(u.hostname) || !["http:", "https:"].includes(u.protocol)) throw new Error("本机模式只允许 localhost / 127.0.0.1 / [::1] 直连。");
    } else if (u.protocol !== "https:" || isPrivate(u.hostname)) throw new Error("公开模式须使用公开 HTTPS 服务；本地模型请选择本机直连。");
    if (/\/(chat\/completions|images\/generations)\/?$/i.test(u.pathname)) throw new Error("Base URL 请填到版本前缀，例如 /v1，不要包含具体请求端点。");
    return u.href.replace(/\/+$/, "");
  }
  function publicConfig(raw) {
    const out = { version: 1 };
    for (const type of ["chat", "image"]) {
      const source = raw?.[type] || {};
      out[type] = { provider: cleanText(source.provider).slice(0,60), mode: source.mode === "local" ? "local" : "public", base: cleanText(source.base).slice(0,500), model: cleanText(source.model).slice(0,120) };
      if (out[type].base) out[type].base = validateBase(out[type].base, out[type].mode);
    }
    return out;
  }
  const api = { SIZES, PALETTES, LIMITS, EXAMPLE, xml, cleanText, validateProject, wrap, fit, contrast, render, validateBase, publicConfig, isPrivate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PosterCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
