import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const authenticatedReview = process.argv.includes('--authenticated-review');
const root = authenticatedReview ? 'dist/authenticated-review/browser/' : 'dist/chatloop/browser/';
const preview = process.argv.includes('--preview');
let headers = readFileSync('scripts/headers', 'utf8');
if (preview) {
  // No remote backend, provider popups, or external scripts in review previews.
  headers = headers.replace(/script-src[^;]+;/, "script-src 'self';")
    .replace(/frame-src[^;]+;/, "frame-src 'none';")
    .replace(/connect-src[^;]+;/, "connect-src 'self';")
    .replace("X-Content-Type-Options: nosniff", "X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex, nofollow");
  const index = root + 'index.html';
  writeFileSync(index, readFileSync(index, 'utf8').replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>').replace('<title>ChatLoop · Messages</title>', '<title>ChatLoop · Guest review preview</title>'));
}
if (authenticatedReview) {
  // The email/password QA review connects to the existing Firebase backend,
  // but must not be indexed, cached offline, or embed provider popups.
  headers = headers.split('/sw.js')[0]
    .replace(/script-src[^;]+;/, "script-src 'self';")
    .replace(/frame-src[^;]+;/, "frame-src 'none';")
    .replace(/connect-src[^;]+;/, "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com;")
    .replace("X-Content-Type-Options: nosniff", "X-Content-Type-Options: nosniff\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-store");
  const index = root + 'index.html';
  writeFileSync(index, readFileSync(index, 'utf8').replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>').replace('<title>ChatLoop · Messages</title>', '<title>ChatLoop · Authenticated QA review</title>'));
  writeFileSync(root + '_headers', headers);
  writeFileSync(root + '_redirects', '/* /index.html 200\n');
  process.exit(0);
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
