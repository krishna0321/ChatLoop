// Separate local artifact only. No deploy, backend change or credentials.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
const digest = process.env.CHATLOOP_REVIEW_UID_SHA256;
if (!/^[a-f0-9]{64}$/.test(digest || '')) {
  console.error('A SHA-256 digest of the authorized QA account UID is required.');
  process.exit(1);
}
function run(args) {
  const result = spawnSync(process.execPath,args,{stdio:'inherit'});
  if(result.error||result.status!==0)throw result.error||Error('Build failed.');
}
run([resolve('node_modules/@angular/cli/bin/ng.js'),'build','-c','production,authenticated-review','--define=CHATLOOP_REVIEW_UID_SHA256='+JSON.stringify(digest)]);
run([resolve('scripts/postbuild.mjs'),'--authenticated-review']);
