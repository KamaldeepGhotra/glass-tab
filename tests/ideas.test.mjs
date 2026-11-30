// The ideas card: when it shows, Not now, Don't ask again, sending, and that it never
// pushes past the other cards. Web3Forms is stubbed, so nothing is really sent.
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9337);
const { check, evalIn, openTab, page, quiet } = c;
const DAY = 864e5;

const shown = (sid, id) => evalIn(sid, `!document.querySelector('#${id}').hidden`);
// Start each case from a known state, then open the page fresh.
async function reset(sid, ideas, rate) {
  await evalIn(sid, `${quiet}; chrome.storage.local.set({ ggNudge: { next: Date.now() + 1e10 }, ideas: ${JSON.stringify(ideas)}, rate: ${JSON.stringify(rate)} }).then(() => location.reload())`);
  await sleep(1800);
}
const stub = (ok) => `window.__sent = []; window.fetch = async (url, o) => { __sent.push(Object.fromEntries(o.body.entries())); return { json: async () => (${ok} ? { success: true } : { success: false, message: 'no' }) }; }; 1`;

try {
  const { sid } = await openTab(page);
  const now = await evalIn(sid, 'Date.now()');

  // A new install: the tour runs first, and finishing it starts the three days.
  await evalIn(sid, `localStorage.clear(); chrome.storage.local.clear().then(() => location.reload())`);
  await sleep(2000);
  check('new install gets the tour', await evalIn(sid, `!document.querySelector('#tour').hidden`));
  await evalIn(sid, `endTour(); 1`);
  await sleep(300);
  check('install day remembered at tour end', Math.abs((await evalIn(sid, `chrome.storage.local.get('ideas').then((x) => x.ideas.since)`)) - now) < 60e3);
  await evalIn(sid, `chrome.storage.local.set({ ggNudge: { next: Date.now() + 1e10 } }).then(() => location.reload())`);
  await sleep(1800);
  check('not on a new install', !(await shown(sid, 'ideas')));

  await reset(sid, { since: now - 4 * DAY }, { since: now - 4 * DAY });
  check('shows after three days', await shown(sid, 'ideas'));
  check('rating card waits', !(await shown(sid, 'rate')));

  // Someone who used Glass Tab before the card existed is asked straight away, even if
  // the rating card never recorded a date for them.
  await reset(sid, null, null);
  check('existing user sees it', await shown(sid, 'ideas'));

  // The card in light and dark mode, for a look.
  for (const m of ['dark', 'light']) {
    await evalIn(sid, `S.appearance = '${m}'; applyLook(); 1`);
    await sleep(400);
    const shot = await c.send('Page.captureScreenshot', { format: 'png' }, sid);
    writeFileSync(join(tmpdir(), `glass-tab-ideas-${m}.png`), Buffer.from(shot.result.data, 'base64'));
  }

  await evalIn(sid, `document.querySelector('#ideasLater').click(); 1`);
  check('Not now hides it', !(await shown(sid, 'ideas')));
  const next = await evalIn(sid, `chrome.storage.local.get('ideas').then((x) => x.ideas.next)`);
  check('Not now asks again in two weeks', Math.abs(next - (now + 14 * DAY)) < 120e3);
  await evalIn(sid, 'location.reload()'); await sleep(1800);
  check('snoozed card stays away', !(await shown(sid, 'ideas')));

  await reset(sid, { since: now - 4 * DAY }, null);
  await evalIn(sid, `document.querySelector('#ideasNever').click(); 1`);
  await evalIn(sid, 'location.reload()'); await sleep(1800);
  check("Don't ask again ends it", !(await shown(sid, 'ideas')));

  // Sending.
  await reset(sid, { since: now - 4 * DAY }, null);
  await evalIn(sid, stub(true));
  await evalIn(sid, `document.querySelector('#ideasSend').click(); 1`);
  await sleep(200);
  check('empty idea not sent', (await evalIn(sid, '__sent.length')) === 0 && /Write something/.test(await evalIn(sid, `document.querySelector('#ideasNote').textContent`)));
  await evalIn(sid, `document.querySelector('#ideasText').value = 'A world clock widget'; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); 1`);
  check('Esc keeps a half-written idea', await shown(sid, 'ideas'));
  await evalIn(sid, `document.querySelector('#ideasEmail').value = 'not an email'; document.querySelector('#ideasSend').click(); 1`);
  await sleep(200);
  check('bad email caught', (await evalIn(sid, '__sent.length')) === 0);
  await evalIn(sid, `document.querySelector('#ideasEmail').value = ''; document.querySelector('#ideasSend').click(); 1`);
  await sleep(300);
  const sent = (await evalIn(sid, '__sent'))[0] || {};
  check('idea sent', sent.message === 'A world clock widget' && sent['sent from'] === 'Ideas card', JSON.stringify(sent).slice(0, 160));
  check('no technical details from the card', !('details' in sent) && !('email' in sent));
  check('thanks shown', /Thank you/.test(await evalIn(sid, `document.querySelector('#ideasNote').textContent`)));
  await sleep(3800);
  check('card closes after thanks', !(await shown(sid, 'ideas')));
  await evalIn(sid, 'location.reload()'); await sleep(1800);
  check('not asked again after sending', !(await shown(sid, 'ideas')));

  // A failed send keeps the card and the text.
  await reset(sid, { since: now - 4 * DAY }, null);
  await evalIn(sid, stub(false));
  await evalIn(sid, `document.querySelector('#ideasText').value = 'Dark mode for Gmail'; document.querySelector('#ideasSend').click(); 1`);
  await sleep(300);
  check('failed send keeps card and text', (await shown(sid, 'ideas')) && (await evalIn(sid, `document.querySelector('#ideasText').value`)) === 'Dark mode for Gmail');
  check('failed send says so', /Couldn't send/.test(await evalIn(sid, `document.querySelector('#ideasNote').textContent`)));
  await sleep(500);
  check('failed send asks again later', !(await evalIn(sid, `chrome.storage.local.get('ideas').then((x) => !!x.ideas.done)`)));

  // The other cards come first: What's new, and the glass Google card.
  await evalIn(sid, `localStorage.setItem('glassTabNews', 'old'); chrome.storage.local.set({ ideas: { since: ${now - 4 * DAY} } }).then(() => location.reload())`);
  await sleep(1800);
  check("What's new comes first", (await shown(sid, 'newsTip')) && !(await shown(sid, 'ideas')));
  await evalIn(sid, `${quiet}; chrome.storage.local.set({ ggNudge: { next: 0 } }).then(() => location.reload())`);
  await sleep(1800);
  check('glass Google card comes first', (await shown(sid, 'ggNudge')) && !(await shown(sid, 'ideas')));

  // Customize › Feedback still sends, with technical details.
  await evalIn(sid, stub(true));
  await evalIn(sid, `document.querySelector('#fbText').value = 'Love it'; sendFeedback()`);
  const fb = (await evalIn(sid, '__sent'))[0] || {};
  check('Customize feedback still sends with details', fb.message === 'Love it' && fb['sent from'] === 'Customize' && /Glass Tab/.test(fb.details || ''));
  check('Customize box cleared', (await evalIn(sid, `document.querySelector('#fbText').value`)) === '');

  const errs = c.events.filter((e) => e.method === 'Runtime.exceptionThrown');
  check('no uncaught errors', errs.length === 0, errs.map((e) => e.params.exceptionDetails.exception?.description?.split('\n')[0]).join(' | '));
} catch (e) {
  check('run', false, e.message);
}
c.done();
