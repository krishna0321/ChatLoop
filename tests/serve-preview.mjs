// Isolated production-equivalent preview build and server for browser tests.
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const cwd = process.cwd();
const work = mkdtempSync(join(tmpdir(), 'chatloop-review-browser-'));
// A separate build directory per server prevents concurrent test runs from
// replacing or deleting each other's hashed chunks.
const output = join(work, 'build');
const cleanup = () => {
  rmSync(work, { recursive: true, force: true });
};
function run(args, cwd) {
  const result = spawnSync(process.execPath, args, {
    cwd, stdio: 'inherit', timeout: 120000,
  });
  if (result.error || result.status !== 0) {
    throw result.error || new Error('Preview build exited: ' + result.status);
  }
}
try {
  console.log('Building isolated review preview');
  run([resolve('node_modules/@angular/cli/bin/ng.js'), 'build', '-c', 'production,preview', '--output-path', output], cwd);
  mkdirSync(join(work, 'dist', 'chatloop'), { recursive: true });
  symlinkSync(join(output, 'browser'), join(work, 'dist', 'chatloop', 'browser'), 'dir');
  symlinkSync(resolve('scripts'), join(work, 'scripts'), 'dir');
  run([resolve('scripts/postbuild.mjs'), '--preview'], work);
  console.log('Serving isolated review preview on port 4194');
  const server = spawn(process.execPath, [resolve('tests/serve.mjs')], {
    cwd: work,
    env: { ...process.env, CHATLOOP_SERVE_PORT: '4194' },
    stdio: 'inherit',
  });
  const stop = () => server.kill();
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
  server.on('exit', (code) => {
    cleanup();
    process.exitCode = code || 0;
  });
  server.on('error', (error) => {
    cleanup();
    console.error(error);
    process.exitCode = 1;
  });
} catch (error) {
  cleanup();
  console.error(error);
  process.exitCode = 1;
}
