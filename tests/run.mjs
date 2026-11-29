// Runs every *.test.mjs here, one after another, and fails if any does.
// node tests/run.mjs     (set CHROME to use another Chrome, GLASS_TAB_EXT for another copy)
import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
let failed = 0;
for (const f of readdirSync(here).filter((x) => x.endsWith('.test.mjs')).sort()) {
  console.log(`\n${f}`);
  const r = spawnSync(process.execPath, [join(here, f)], { stdio: 'inherit', timeout: 5 * 60e3 });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} test file(s) failed` : '\nEvery test passed');
process.exit(failed ? 1 : 0);
