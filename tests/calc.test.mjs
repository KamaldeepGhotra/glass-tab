// The glass bar's calculator, pulled out of bar.js and run on its own.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXT } from './lib.mjs';
const src = readFileSync(join(EXT, 'bar.js'), 'utf8');
const body = src.slice(src.indexOf('function calc(q)'), src.indexOf('// Unit conversion'));
const calc = new Function(`${body}; return calc;`)();
let failed = 0;
const want = (q, v) => { const got = calc(q); const ok = got === v; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} calc(${JSON.stringify(q)}) = ${got}${ok ? '' : ` (wanted ${v})`}`); };
want('24*7', 168); want('100-37', 63); want('2^10', 1024); want('(1+2)*3', 9); want('1/4', 0.25); want('10 - 3', 7);
want('2026-11-29', null); want('11/29/2026', null); want('416-555-0123', null); want('(416) 555-0123', null); want('555-0123', null);
want('1.2.3', null); want('hello', null);
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
