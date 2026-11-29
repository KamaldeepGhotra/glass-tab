// The new tab page: What's new, the glass bar on the new tab, widget edit mode, the tour,
// Outlook calendars and the technical details sent with feedback.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9333);
const { check, evalIn, openTab, page } = c;

try {
  // Returning user: tour done, last news was an older version.
  const { sid } = await openTab(page);
  await evalIn(sid, `localStorage.setItem('glassTabTour','1'); localStorage.setItem('glassTabNews','1.0.0'); localStorage.setItem('glassTabFooterTip','1'); location.reload()`);
  await sleep(2000);
  const errs = () => c.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  check('no page errors on load', errs().length === 0, errs().map((e) => JSON.stringify(e.params).slice(0, 200)).join(' | '));
  check('news card shows', await evalIn(sid, `!document.querySelector('#newsTip').hidden && !!document.querySelector('#newsTitle').textContent`));
  check('news is for this version', (await evalIn(sid, `NEWS_ID`)) === (await evalIn(sid, `chrome.runtime.getManifest().version`)));
  await evalIn(sid, `document.querySelector('#newsTipLook').click()`);
  await sleep(500);
  check('news button closes and is remembered', await evalIn(sid, `document.querySelector('#newsTip').hidden && localStorage.getItem('glassTabNews') === NEWS_ID`));
  await evalIn(sid, `setPanel(false); 1`);

  // The glass bar on the new tab.
  await evalIn(sid, `toggleGlassBar(); 1`);
  await sleep(800);
  check('bar opens on the new tab', await evalIn(sid, `getComputedStyle(document.querySelector('glass-bar-host')).display !== 'none'`));
  await evalIn(sid, `window.__glassBar.toggle(); 1`);
  await sleep(300);
  check('bar closes on toggle', await evalIn(sid, `getComputedStyle(document.querySelector('glass-bar-host')).display === 'none'`));

  // The shortcut: the worker's open-bar message opens the bar only on the tab it names.
  const second = await openTab(page);
  const sw = await c.worker();
  const tabId2 = await evalIn(second.sid, `chrome.tabs.getCurrent().then((t) => t.id)`);
  await evalIn(sw, `chrome.runtime.sendMessage({ type: 'open-bar', tabId: ${tabId2} }).catch(() => {})`);
  await sleep(1000);
  check('shortcut opens bar on named tab', await evalIn(second.sid, `!!document.querySelector('glass-bar-host') && getComputedStyle(document.querySelector('glass-bar-host')).display !== 'none'`));
  check('other new tab stays closed', await evalIn(sid, `getComputedStyle(document.querySelector('glass-bar-host')).display === 'none'`));

  // Edit mode keeps size and remove buttons after a widget redraws itself.
  await c.send('Target.activateTarget', { targetId: (await c.send('Target.getTargets')).result.targetInfos.find((t) => t.url === page).targetId });
  await evalIn(sid, `S.layout = tidyLayout(['countdown', 'pinned']); renderWidgets(); setEditing(true)`);
  await sleep(500);
  const ctl = (k) => evalIn(sid, `document.querySelectorAll('#widgets [data-k="${k}"] > .wctl').length`);
  check('edit mode shows controls', (await ctl('countdown')) === 1 && (await ctl('pinned')) === 1);
  await evalIn(sid, `[...document.querySelectorAll('#widgets [data-k="countdown"] button')].find((x) => /Set a date|Edit/.test(x.textContent)).click()`);
  await sleep(300);
  check('countdown form keeps controls', (await ctl('countdown')) === 1);
  await evalIn(sid, `document.querySelector('#widgets [data-k="countdown"] form').requestSubmit()`);
  await sleep(300);
  check('countdown save keeps controls', (await ctl('countdown')) === 1);
  await evalIn(sid, `[...document.querySelectorAll('#widgets [data-k="pinned"] button')].find((x) => x.textContent === 'Add site').click()`);
  await sleep(300);
  check('Add site form keeps controls', (await ctl('pinned')) === 1);
  await evalIn(sid, `setEditing(false)`);

  // Calendar links: which services are known, and Outlook's Windows time zone names.
  check('Google link known', (await evalIn(sid, `calService('https://calendar.google.com/calendar/ical/x/basic.ics')?.cal`)) === 'google');
  check('iCloud link known', (await evalIn(sid, `calService('https://p42-caldav.icloud.com/published/2/abc')?.cal`)) === 'icloud');
  check('Outlook.com link known', (await evalIn(sid, `calService('https://outlook.live.com/owa/calendar/abc/def/calendar.ics')?.cal`)) === 'outlook');
  check('work Outlook link known', (await evalIn(sid, `calService('https://outlook.office365.com/owa/calendar/abc/def/calendar.ics')?.cal`)) === 'office');
  check('other link not known', (await evalIn(sid, `calService('https://example.com/cal.ics')`)) === undefined);
  const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:1', 'SUMMARY:Standup', 'DTSTART;TZID=Tokyo Standard Time:20300115T090000', 'DTEND;TZID=Tokyo Standard Time:20300115T093000', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const start = await evalIn(sid, `parseICS(${JSON.stringify(ics)}, new Date(2030, 0, 1), new Date(2030, 1, 1))[0].start.toISOString()`);
  check('Outlook Windows time zone read', start === '2030-01-15T00:00:00.000Z', start);
  await evalIn(sid, `document.querySelector('#calLinks').value = 'https://example.com/cal.ics'; saveCalendarLinks(); 1`);
  await sleep(300);
  check('unknown calendar link explained', /Google Calendar, iCloud and Outlook/.test(await evalIn(sid, `document.querySelector('#calNote').textContent`)));
  const row = await evalIn(sid, `eventLink({ cal: 'office', start: new Date() })`);
  check('work Outlook event opens Outlook', row === 'https://outlook.office.com/calendar/', row);

  // Technical details with feedback: useful, but nothing personal.
  await evalIn(sid, `S.name = 'Secretname'; S.city = 'Secretcity'; S.notes = 'secret note'; S.pins = [{ url: 'https://secret.example/', title: 'Secret' }]; 1`);
  const d = await evalIn(sid, `diagnostics()`);
  check('details have versions and widgets', /Glass Tab \d+\.\d+\.\d+ · Chrome \d+/.test(d) && /Widgets: /.test(d), d.split('\n')[0]);
  check('details have nothing personal', !/secret/i.test(d));
  check('details on by default', await evalIn(sid, `document.querySelector('#fbDiag').checked`));

  // New user: the tour comes first and covers the news.
  const fresh = await openTab(page);
  await evalIn(fresh.sid, `localStorage.clear(); location.reload()`);
  await sleep(2000);
  check('new user sees tour, not news', await evalIn(fresh.sid, `!document.querySelector('#tour').hidden && document.querySelector('#newsTip').hidden`));
} catch (e) {
  check('run', false, e.message);
}
c.done();
