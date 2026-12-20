// The calendar widget's iCal reader, pulled out of newtab.js and run on its own.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXT } from './lib.mjs';
process.env.TZ = 'America/Toronto'; // the same answers on any computer
const src = readFileSync(join(EXT, 'newtab.js'), 'utf8');
const body = src.slice(src.indexOf('const WEEKDAYS ='), src.indexOf('// Signing in instead of pasting links'));
const parseICS = new Function(`${body}; return parseICS;`)();
let failed = 0;
const check = (name, got, want) => { const ok = got === want; if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: ${got} (wanted ${want})`}`); };
const event = (...lines) => ['BEGIN:VEVENT', ...lines, 'END:VEVENT'].join('\r\n');
// Events from one day up to another, 2030-01-01 to 2030-02-01 unless given.
const read = (ics, from = [2030, 0, 1], to = [2030, 1, 1]) => parseICS(ics, new Date(...from), new Date(...to));
const days = (list) => list.map((e) => `${e.start.getMonth() + 1}/${e.start.getDate()}`).join(' ');

const one = read(event('SUMMARY:Lunch\\, then a wa', ' lk', 'DTSTART:20300110T120000', 'DTEND:20300110T133000', 'URL:https://example.com/lunch'))[0];
check('folded and escaped title', one.title, 'Lunch, then a walk');
check('length', one.end - one.start, 90 * 60e3);
check('link', one.url, 'https://example.com/lunch');
check('only web links kept', read(event('DTSTART:20300110T120000', 'URL:javascript:alert(1)'))[0].url, undefined);
check('no title', read(event('DTSTART:20300110T120000'))[0].title, '(No title)');
check('events outside the dates left out', read(event('DTSTART:20291231T120000') + '\r\n' + event('DTSTART:20300201T000000')).length, 0);

console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
