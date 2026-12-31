import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = 'dist/chatloop/browser/';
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
writeFileSync(root + '_headers', readFileSync('scripts/headers', 'utf8'));
