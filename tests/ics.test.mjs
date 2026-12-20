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

const at = (start) => read(event(start))[0].start.toISOString();
check('UTC time', at('DTSTART:20300110T150000Z'), '2030-01-10T15:00:00.000Z');
check('named zone', at('DTSTART;TZID=Asia/Tokyo:20300110T090000'), '2030-01-10T00:00:00.000Z');
check('Windows zone name', at('DTSTART;TZID=Pacific Standard Time:20300110T090000'), '2030-01-10T17:00:00.000Z');
check('quoted zone name', at('DTSTART;TZID="India Standard Time":20300110T090000'), '2030-01-10T03:30:00.000Z');
check('unknown zone uses this computer\'s time', at('DTSTART;TZID=Nowhere/Land:20300110T090000'), '2030-01-10T14:00:00.000Z');
const repeat = (start, rule, ...more) => days(read(event(`DTSTART:${start}T090000`, `RRULE:${rule}`, ...more)));
check('every other day, four times', repeat('20300101', 'FREQ=DAILY;INTERVAL=2;COUNT=4'), '1/1 1/3 1/5 1/7');
check('daily until a date', repeat('20300128', 'FREQ=DAILY;UNTIL=20300130T235959'), '1/28 1/29 1/30');
check('weekly on two days', repeat('20300107', 'FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4'), '1/7 1/9 1/14 1/16');
check('every other week', repeat('20300104', 'FREQ=WEEKLY;INTERVAL=2'), '1/4 1/18');
check('skipped date', repeat('20300101', 'FREQ=DAILY;COUNT=4', 'EXDATE:20300102T090000'), '1/1 1/3 1/4');
check('a series that began years ago', repeat('20200106', 'FREQ=WEEKLY'), '1/7 1/14 1/21 1/28');
const spring = (start, rule) => days(read(event(`DTSTART:${start}T090000`, `RRULE:${rule}`), [2030, 0, 1], [2030, 5, 1]));
check('monthly on a date', spring('20300115', 'FREQ=MONTHLY;COUNT=3'), '1/15 2/15 3/15');
check('months without a 31st skipped', spring('20300131', 'FREQ=MONTHLY'), '1/31 3/31 5/31');
check('last day of the month', spring('20300131', 'FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=4'), '1/31 2/28 3/31 4/30');
check('second Tuesday', spring('20300108', 'FREQ=MONTHLY;BYDAY=2TU;COUNT=3'), '1/8 2/12 3/12');
check('last Friday', spring('20300125', 'FREQ=MONTHLY;BYDAY=-1FR;COUNT=3'), '1/25 2/22 3/29');
check('last weekday', spring('20300131', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=3'), '1/31 2/28 3/29');
const series = event('UID:a', 'SUMMARY:Standup', 'DTSTART:20300107T090000', 'RRULE:FREQ=DAILY;COUNT=3');
check('moved meeting replaces its day', days(read(`${series}\r\n${event('UID:a', 'RECURRENCE-ID:20300108T090000', 'DTSTART:20300110T140000')}`)), '1/7 1/9 1/10');
check('cancelled meeting dropped', days(read(`${series}\r\n${event('UID:a', 'RECURRENCE-ID:20300108T090000', 'DTSTART:20300108T090000', 'STATUS:CANCELLED')}`)), '1/7 1/9');
check('another series left alone', days(read(`${series}\r\n${event('UID:b', 'RECURRENCE-ID:20300108T090000', 'DTSTART:20300108T090000', 'STATUS:CANCELLED')}`)), '1/7 1/8 1/9');
const trip = read(event('SUMMARY:Trip', 'DTSTART;VALUE=DATE:20291230', 'DTEND;VALUE=DATE:20300103'));
check('all-day trip already under way', days(trip), '12/30');
check('marked all day', trip[0].allDay, true);
check('timed event not all day', one.allDay, false);
check('birthday every year', days(read(event('DTSTART;VALUE=DATE:19900120', 'RRULE:FREQ=YEARLY'))), '1/20');
console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
