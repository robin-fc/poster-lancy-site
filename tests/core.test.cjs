const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../poster-core.js");
test("three templates at three sizes retain all required content and produce real SVG", () => {
  for (const template of Object.keys(C.PALETTES)) for (const size of Object.keys(C.SIZES)) {
    const p = { ...C.EXAMPLE, template, size, ...C.PALETTES[template] };
    const result = C.render(C.validateProject(p));
    assert.deepEqual(result.errors, [], `${template}/${size}`);
    assert.match(result.svg, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.ok(result.svg.includes("周末第二杯半价"));
    assert.deepEqual([result.width, result.height], C.SIZES[size]);
  }
});
test("Chinese, newlines, and long Latin text fit within bounds or report overflow", () => {
  const measure = (t, s) => Array.from(t).length * s;
  assert.deepEqual(C.wrap("你好世界", 10, 20, measure), ["你好", "世界"]);
  const result = C.fit("活动文案".repeat(6), 100, 100, 40, 10, measure);
  assert.equal(result.overflow, false);
  assert.ok(result.lines.every(t => measure(t, result.size) <= 100));
  assert.equal(C.fit("行\n".repeat(60), 100, 100, 40, 10, measure).overflow, true);
  assert.ok(C.render({ ...C.EXAMPLE, title: "\n".repeat(25) + "活动" }).errors.some(e => e.includes("标题超出")));
  assert.ok(C.render({ ...C.EXAMPLE, title: " " }).errors.some(e => e.includes("填写活动标题")));
  assert.ok(C.render({ ...C.EXAMPLE, selling: "一\n二\n三\n四" }).errors.some(e => e.includes("最多 3 条")));
});
test("project input rejects active content and strips unknown secret fields", () => {
  const p = C.validateProject({ ...C.EXAMPLE, apiKey: "secret", title: '<script>"&' });
  assert.equal(p.apiKey, undefined);
  assert.ok(C.render(p).svg.includes("&lt;script&gt;&quot;&amp;"));
  assert.throws(() => C.validateProject({ ...C.EXAMPLE, image: "https://other/image.png" }));
  assert.throws(() => C.validateProject({ ...C.EXAMPLE, image: "data:image/svg+xml;base64,PHN2Zz4=" }));
  assert.throws(() => C.validateProject({ ...C.EXAMPLE, title: "字".repeat(65) }));
});
test("public endpoints reject credentials, queries and private targets; loopback is explicit", () => {
  for (const url of ["http://api.example.com/v1", "https://127.0.0.1/v1", "https://0x7f000001/v1", "https://10.0.0.1/v1", "https://192.168.1.1/v1", "https://169.254.169.254/v1", "https://x.local/v1", "https://u:p@api.example.com/v1", "https://api.example.com/v1?key=x", "https://api.example.com/v1/images/generations"]) assert.throws(() => C.validateBase(url, "public"), url);
  assert.equal(C.validateBase("http://127.0.0.1:11434/v1/", "local"), "http://127.0.0.1:11434/v1");
  assert.throws(() => C.validateBase("http://192.168.1.1/v1", "local"));
  assert.equal(C.validateBase("https://api.example.com/v1/", "public"), "https://api.example.com/v1");
  const config = C.publicConfig({ chat: { provider: "test", base: "https://api.example.com/v1", model: "text", key: "secret", apiKey: "secret" } });
  assert.ok(!JSON.stringify(config).includes("secret"));
});
