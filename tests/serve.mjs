import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
const root = resolve(
  process.env.INTEGRATION ? "dist/emulator/browser" : "dist/chatloop/browser",
);
const types = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
};
const headers = {};
if (!process.env.INTEGRATION) {
  const policy = await readFile(resolve(root, "_headers"), "utf8");
  for (const line of policy.split("/sw.js")[0].split("\n")) {
    const colon = line.indexOf(":");
    if (colon > 0)
      headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
}
createServer(async (req, res) => {
  const p = new URL(req.url, "http://localhost").pathname;
  const file = resolve(root, "." + (extname(p) ? p : "/index.html"));
  if (!file.startsWith(root + sep) || !types[extname(file)]) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(file);
    res
      .writeHead(200, { ...headers, "Content-Type": types[extname(file)] })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(process.env.CHATLOOP_SERVE_PORT || 4193), "127.0.0.1");
