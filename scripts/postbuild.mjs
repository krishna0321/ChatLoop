import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'dist/chatloop/browser/';
const preview = process.argv.includes('--preview');
let headers = readFileSync('scripts/headers', 'utf8');
if (preview) {
  // No remote backend, provider popups, or external scripts in review previews.
  headers = headers.replace(/script-src[^;]+;/, "script-src 'self';")
    .replace(/frame-src[^;]+;/, "frame-src 'none';")
    .replace(/connect-src[^;]+;/, "connect-src 'self';")
    .replace("X-Content-Type-Options: nosniff", "X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex, nofollow");
  const index = root + 'index.html';
  writeFileSync(index, readFileSync(index, 'utf8').replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>').replace('<title>ChatLoop · Messages</title>', '<title>ChatLoop 4.0 · Guest review preview</title>'));
}
writeFileSync(root + '_headers', headers);
const assets = readdirSync(root, { recursive: true })
  .filter((f) => (/\.(css|js|svg|png|woff2)$/.test(f) && f !== 'sw.js') || f === 'index.html')
  .map((f) => '/' + f);
const source = readFileSync('scripts/worker.js', 'utf8');
const hash = createHash('sha256').update(source);
for (const path of assets) hash.update(path).update(readFileSync(root + path));
writeFileSync(
  root + 'sw.js',
  'const version="chatloop-' +
    hash.digest('hex').slice(0, 16) +
    '", files=' +
    JSON.stringify(assets) +
    ';\n' +
    source,
);
writeFileSync(root + '_redirects', '/* /index.html 200\n');
