// Settings sync, pinned sites, the lava lamp fallback, stale widgets and the glass bar
// after an update (fixed in 1.1.4).
import { launch, sleep, EXT } from './lib.mjs';
const c = await launch(EXT, 9335);
const { check, evalIn, openTab, page } = c;
const syncGet = (sid) => evalIn(sid, `chrome.storage.sync.get(null)`);
const ready = (sid) => evalIn(sid, `new Promise((r) => { const t = setInterval(() => { if (synced) { clearInterval(t); r(1); } }, 20); })`);
const { quiet } = c;

try {
  // A fresh computer writes nothing to sync just by opening a new tab.
  let a = await openTab(page, 2500);
  await evalIn(a.sid, quiet);
  check('new install writes nothing to sync', Object.keys(await syncGet(a.sid)).length === 0);

  // Only the setting that changed is sent.
  await ready(a.sid);
  await evalIn(a.sid, `window.__setKeys = []; const real = chrome.storage.sync.set.bind(chrome.storage.sync); chrome.storage.sync.set = (o) => { __setKeys.push(Object.keys(o)); return real(o); }; 1`);
  await evalIn(a.sid, `S.name = 'Sam'; save(); 1`);
  await sleep(1400);
  const keys = await evalIn(a.sid, `__setKeys`);
  check('only changed setting is sent', JSON.stringify(keys) === '[["name"]]', JSON.stringify(keys));
  check('change reached sync', (await syncGet(a.sid)).name === 'Sam');
  check('nothing left unsynced', (await evalIn(a.sid, `localStorage.getItem('glassTabUnsynced')`)) === '[]');

  // A save that never reached sync (Chrome's limits) survives a reload, then goes through.
  await evalIn(a.sid, `chrome.storage.sync.set = () => Promise.reject(new Error('MAX_WRITE_OPERATIONS_PER_MINUTE')); S.notes = 'draft one'; save(); 1`);
  await sleep(1400);
  check('failed save stays listed', (await evalIn(a.sid, `localStorage.getItem('glassTabUnsynced')`)).includes('notes'));
  await evalIn(a.sid, `location.reload(); 1`);
  await sleep(2500);
  check('reload keeps unsynced notes', (await evalIn(a.sid, `S.notes`)) === 'draft one');
  await sleep(500);
  check('unsynced notes sent after reload', (await syncGet(a.sid)).notes === 'draft one');

  // Closing straight after typing: the reload comes before the one-second pause ends.
  await evalIn(a.sid, `S.notes = 'typed then closed'; save(); location.reload(); 1`);
  await sleep(2500);
  check('quick close keeps notes', (await evalIn(a.sid, `S.notes`)) === 'typed then closed');
  check('quick close notes reach sync', (await syncGet(a.sid)).notes === 'typed then closed');

  // Notes too big for one sync item stay here; other settings keep syncing.
  await ready(a.sid);
  await evalIn(a.sid, `S.layout = tidyLayout(['notes']); renderWidgets(); const ta = document.querySelector('#widgets textarea'); ta.value = '漢'.repeat(4000); ta.dispatchEvent(new Event('input')); S.clockSize = 150; save(); 1`);
  await sleep(1500);
  let sy = await syncGet(a.sid);
  check('other settings still sync with long notes', sy.clockSize === 150, String(sy.clockSize));
  check('long notes not sent', sy.notes === 'typed then closed');
  check('long notes hint shown', /this computer only/.test(await evalIn(a.sid, `document.querySelector('.notes-w .whead .muted').textContent`)));
  await evalIn(a.sid, `location.reload(); 1`);
  await sleep(2500);
  check('long notes kept after reload', (await evalIn(a.sid, `S.notes.length`)) === 4000);
  await evalIn(a.sid, `S.notes = 'short again'; save(); 1`);
  await sleep(1400);
  check('short notes sync again', (await syncGet(a.sid)).notes === 'short again');

  // Two tabs: changes made close together reach each other, and neither undoes the other.
  const b = await openTab(page, 2500);
  await ready(a.sid); await ready(b.sid);
  await evalIn(a.sid, `S.name = 'From A'; save(); 1`);
  await sleep(1100);
  await evalIn(b.sid, `S.clockSize = 99; save(); 1`);
  check('tab A gets B change made right after its own', await c.until(a.sid, `S.clockSize === 99`));
  check('tab B gets A change', await c.until(b.sid, `S.name === 'From A'`));
  await evalIn(a.sid, `S.greeting = false; save(); 1`);
  // Tab A is in the background now, where Chrome runs timers late: wait for its save.
  await c.until(a.sid, `chrome.storage.sync.get('greeting').then((x) => x.greeting === false)`);
  sy = await syncGet(a.sid);
  check('tab A save keeps B setting', sy.clockSize === 99 && sy.greeting === false, JSON.stringify({ c: sy.clockSize, g: sy.greeting }));

  // Pinned sites with a port.
  const pin = (t) => evalIn(a.sid, `pinSite(${JSON.stringify(t)}, '')`);
  await evalIn(a.sid, `S.pins = []; 1`);
  check('pin localhost:3000', (await pin('localhost:3000')) === true && (await evalIn(a.sid, `S.pins.at(-1).url`)) === 'http://localhost:3000/');
  check('pin example.com:8080', (await pin('example.com:8080')) === true && (await evalIn(a.sid, `S.pins.at(-1).url`)) === 'https://example.com:8080/');
  check('pin example.org', (await pin('example.org')) === true);
  check('pin mailto rejected', (await pin('mailto:me@example.com')) !== true);

  // Lava lamp: losing the graphics context falls back to drawing without it.
  await evalIn(a.sid, `S.wallpaper = 'lamp'; S.appearance = 'dark'; update(); 1`);
  await sleep(500);
  check('lamp on graphics card', await evalIn(a.sid, `!!lampDraw && !document.querySelector('#lamp').hidden`));
  await evalIn(a.sid, `document.querySelector('#lamp').getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); 1`);
  await sleep(800);
  check('lamp falls back after context loss', await evalIn(a.sid, `lampDraw === null && document.querySelector('#lamp').width === 320`));
  check('fallback lamp draws', await evalIn(a.sid, `(() => { const cv = document.querySelector('#lamp'); const d = cv.getContext('2d').getImageData(160, 100, 1, 1).data; return d[3] === 255 && d[0] + d[1] + d[2] > 0; })()`));

  // Stale widgets redraw after midnight, but not under someone typing.
  await c.send('Target.activateTarget', { targetId: a.t }); await sleep(300);
  check('tab A visible', await evalIn(a.sid, `!document.hidden`));
  await evalIn(a.sid, `S.layout = tidyLayout(['notes', 'countdown']); renderWidgets(); document.querySelector('#widgets').firstElementChild.dataset.mark = '1'; renderedDay = 'yesterday'; 1`);
  await c.until(a.sid, `!document.querySelector('#widgets [data-mark]')`);
  check('widgets redraw after midnight', await evalIn(a.sid, `!document.querySelector('#widgets [data-mark]') && renderedDay === new Date().toDateString()`));
  await evalIn(a.sid, `document.querySelector('#widgets textarea').focus(); document.querySelector('#widgets').firstElementChild.dataset.mark = '1'; renderedDay = 'yesterday'; 1`);
  await sleep(1300);
  check('no redraw while typing', await evalIn(a.sid, `!!document.querySelector('#widgets [data-mark]')`));
  await evalIn(a.sid, `document.activeElement.blur(); 1`);
  check('redraws once typing stops', await c.until(a.sid, `!document.querySelector('#widgets [data-mark]')`));

  // No page errors across all of it.
  const errs = c.events.filter((e) => e.method === 'Runtime.exceptionThrown');
  check('no uncaught errors', errs.length === 0, errs.map((e) => e.params.exceptionDetails.exception?.description?.split('\n')[0]).join(' | '));

  // Glass bar after an update: one working bar, the old one removed.
  const site = await openTab('https://api.open-meteo.com/', 2500);
  let sw = await c.worker();
  const tabId = await evalIn(sw, `chrome.tabs.query({ url: 'https://api.open-meteo.com/*' }).then((t) => t[0].id)`);
  const inject = (w) => evalIn(w, `chrome.scripting.executeScript({ target: { tabId: ${tabId} }, files: ['bar.js'] }).then(() => 1)`);
  await inject(sw); await sleep(500);
  await c.send('Extensions.loadUnpacked', { path: EXT });
  await sleep(1500);
  await openTab(page, 1000);
  sw = await c.worker();
  await inject(sw); await sleep(800);
  const hosts = await evalIn(site.sid, `[...document.querySelectorAll('glass-bar-host')].map((x) => getComputedStyle(x).display)`);
  check('one bar after update', JSON.stringify(hosts) === '["block"]', JSON.stringify(hosts));
  await evalIn(site.sid, `const x = document.querySelector('glass-bar-host'); x.style.display = 'none'; x.remove(); 1`);
  await inject(sw); await sleep(500);
  check('bar comes back after page drops it', (await evalIn(site.sid, `document.querySelectorAll('glass-bar-host').length`)) === 1);
} catch (e) {
  check('run', false, e.message);
}
c.done();
