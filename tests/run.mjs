// Runs every *.test.mjs here, three at a time, and fails if any does.
// node tests/run.mjs     (set CHROME to use another Chrome, GLASS_TAB_EXT for another copy)
// Each file that starts Chrome needs a debugging port of its own (see its launch call).
import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here).filter((x) => x.endsWith('.test.mjs')).sort();
let failed = 0;
const run = (f) => new Promise((done) => {
  let out = '';
  const p = spawn(process.execPath, [join(here, f)], { timeout: 5 * 60e3 });
  p.stdout.on('data', (d) => { out += d; });
  p.stderr.on('data', (d) => { out += d; });
  p.on('close', (code) => {
    if (code !== 0) failed++;
    console.log(`\n${f}\n${out.trimEnd()}`);
    done();
  });
});
await Promise.all([1, 2, 3].map(async () => { while (files.length) await run(files.shift()); }));
console.log(failed ? `\n${failed} test file(s) failed` : '\nEvery test passed');
process.exit(failed ? 1 : 0);
