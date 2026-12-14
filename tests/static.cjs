const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  for (const file of ["/", "/editor.html", "/guide", "/assets/favicon.svg", "/assets/social.png", "/robots.txt", "/sitemap.xml"]) {
    const response = await fetch("http://127.0.0.1:3103" + file);
    assert.equal(response.status, 200, file);
    if (file === "/editor.html") assert.match(response.headers.get("x-robots-tag"), /noindex/);
    console.log("HTTP 200", file);
  }
  for (const file of ["/docs/screenshots/poster-project.json", "/.git/config", "/scripts/serve.cjs"]) {
    assert.equal((await fetch("http://127.0.0.1:3103" + file)).status, 404);
    console.log("Private file blocked", file);
  }
  const social = fs.readFileSync("assets/social.png");
  assert.equal(social.readUInt32BE(16), 1200);
  assert.equal(social.readUInt32BE(20), 630);
  const html = fs.readFileSync("index.html", "utf8");
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema["@type"], "WebApplication");
  assert.equal(schema.name, "拾光海报");
  const report = JSON.parse(fs.readFileSync("docs/screenshots/browser-results.json", "utf8"));
  console.log("SEO JSON-LD / 1200x630 social PASS; browser checks:", report.checks.length);
})().catch(error => { console.error(error); process.exitCode = 1; });
