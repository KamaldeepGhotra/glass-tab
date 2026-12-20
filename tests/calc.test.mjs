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
want('2+3*4', 14); want('2*(3+(4-1))', 12); want('2^3^2', 512); want('17%5', 2); want('.5*4', 2); want('5*-2', -10); want('0.1+0.2', 0.3); want('1,200*2', 2400);
// Unfinished or impossible sums get no answer.
want('1/0', null); want('0/0', null); want('2*(3+4', null); want('2+', null); want('2+3)', null); want('42', null); want('', null);
// Unit conversion shows the number as typed, not rounded to three decimals.
const convert = new Function(`${src.slice(src.indexOf('const UNITS'), src.indexOf('function copy('))}; return convert;`)();
const says = (q, text) => { const got = convert(q)?.text; const ok = got === text; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} convert(${JSON.stringify(q)}) = ${got}${ok ? '' : ` (wanted ${text})`}`); };
says('5 km in mi', '5 km = 3.10686 mi'); says('0.0001 km in m', '0.0001 km = 0.1 m'); says('1.23456 mi to ft', '1.23456 mi = 6,518.48 ft');
says('2 tbsp in ml', '2 tbsp = 29.5735 ml'); says('3 teaspoons to tablespoons', '3 tsp = 1 tbsp');
says('100 c to f', '100°C = 212°F'); says('32f in c', '32°F = 0°C'); says('-40 celsius to fahrenheit', '-40°C = -40°F'); says('0 c in kelvin', '0°C = 273.15 K');
says('1 lb in g', '1 lb = 453.592 g'); says('2 stone to pounds', '2 st = 28 lb'); says('1 gallon in quarts', '1 gal = 4 qt'); says('1,500 ml to l', '1,500 ml = 1.5 l');
// Different kinds of unit, or unknown ones, aren't converted.
says('5 km in kg', undefined); says('5 c in m', undefined); says('5 parsecs in km', undefined); says('km in mi', undefined);
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
