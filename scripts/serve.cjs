// Dedicated static acceptance server: explicit product files only, fixed port, no fallback.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const allowed = new Set(["index.html", "editor.html", "guide.html", "styles.css", "app.js", "poster-core.js", "robots.txt", "sitemap.xml", "LICENSE", "assets/favicon.svg", "assets/social.png"]);
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };
const server = http.createServer((req, res) => {
  let route;
  try { route = decodeURIComponent(new URL(req.url, "http://localhost").pathname).replace(/^\//, ""); } catch { res.writeHead(400); return res.end(); }
  if (!route) route = "index.html";
  if (route === "guide" || route === "editor") route += ".html";
  if (!allowed.has(route) || !["GET", "HEAD"].includes(req.method)) { res.writeHead(404); return res.end("Not found"); }
  fs.readFile(path.join(root, route), (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": mime[path.extname(route)] || "text/plain; charset=utf-8", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Cache-Control": "no-store", ...(route === "editor.html" ? { "X-Robots-Tag": "noindex, nofollow" } : {}) });
    res.end(req.method === "HEAD" ? undefined : data);
  });
});
server.on("error", error => { console.error("Port 3103 unavailable:", error.code); process.exitCode = 1; });
server.listen(3103, "127.0.0.1", () => console.log("Poster server http://127.0.0.1:3103; PID", process.pid));
