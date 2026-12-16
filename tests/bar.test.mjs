// What the glass bar offers: recent tabs before typing, actions on the tab, and its tutorial.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9337);
const { check, evalIn, openTab, page } = c;

try {
  const sw = await c.worker();
  // The bar's shadow root is closed, so read it through DevTools.
  const text = async (sid, sel) => {
    const { root } = (await c.send('DOM.getDocument', { depth: -1, pierce: true }, sid)).result;
    const out = [];
    const all = (n) => (n.nodeValue && n.nodeType === 3 ? n.nodeValue : (n.children || []).map(all).join('|'));
    const walk = (n) => {
      if (n.localName === sel || (n.attributes || []).includes(sel)) out.push(all(n));
      [...(n.children || []), ...(n.shadowRoots || [])].forEach(walk);
    };
    walk(root);
    return out;
  };
  const rows = (sid) => text(sid, 'li');
  const key = async (sid, k, code) => { for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code }, sid); await sleep(400); };
  const enter = (sid) => key(sid, 'Enter', 13);
  const type = async (sid, t) => { await c.send('Input.insertText', { text: t }, sid); await sleep(400); };
  const clear = (sid) => evalIn(sid, `window.__glassBar.toggle(); window.__glassBar.toggle(); new Promise((r) => setTimeout(r, 500))`);
  const front = async (x) => { await c.send('Target.activateTarget', { targetId: x.t }); await sleep(300); };
  const tabOf = (sid) => evalIn(sid, `chrome.tabs.getCurrent().then((t) => ({ id: t.id, active: t.active, pinned: t.pinned, muted: t.mutedInfo.muted }))`);

  const older = await openTab('data:text/html,<title>Older</title>', 500);
  const last = await openTab('data:text/html,<title>Last one</title>', 500);
  const me = await openTab(page);
  await evalIn(me.sid, `${c.quiet}; location.reload()`);
  await sleep(1500);
  await front(older); await front(last); await front(me);

  await evalIn(me.sid, `toggleGlassBar(); 1`);
  await sleep(700);
  let r = await rows(me.sid);
  check('recent tabs before typing, last used first', /Last one/.test(r[0]) && /Older/.test(r[1]), JSON.stringify(r));
  check('this tab is not listed', !r.some((x) => x.includes('newtab.html')));
  check('says how to get the tips', /Try “.*Everything it can do/.test((await text(me.sid, 'foot'))[0]));

  await type(me.sid, 'mut');
  r = await rows(me.sid);
  check('part of an action comes after searching', /Search/.test(r[0]) && /Mute tab/.test(r[1]), JSON.stringify(r));
  await type(me.sid, 'e tab');
  r = await rows(me.sid);
  check('a whole action comes first', /Mute tab/.test(r[0]) && /Search/.test(r[1]), JSON.stringify(r));
  await enter(me.sid);
  check('mutes the tab', (await tabOf(me.sid)).muted);
  await clear(me.sid);
  await type(me.sid, 'unmute tab'); await enter(me.sid);
  check('unmutes the tab', !(await tabOf(me.sid)).muted);
  await clear(me.sid);
  await type(me.sid, 'Pin tab'); await enter(me.sid);
  check('pins the tab', (await tabOf(me.sid)).pinned);
  await clear(me.sid);
  await type(me.sid, 'unpin tab'); await enter(me.sid);
  check('unpins the tab', !(await tabOf(me.sid)).pinned);

  // The tutorial.
  await clear(me.sid);
  await type(me.sid, '?');
  r = await rows(me.sid);
  check('? shows everything it can do', ['Recent tabs', '24*7', '5 km in mi', 'Close tab', 'Reopen closed tab', 'Mute tab'].every((x) => r.includes(x)), JSON.stringify(r));
  check('and explains the selected one', (await text(me.sid, 'foot'))[0].includes('jump back to your last tab'));
  await key(me.sid, 'ArrowDown', 40);
  check('down goes to the next group', (await text(me.sid, 'foot'))[0].includes('quick math'), (await text(me.sid, 'foot'))[0]);
  await key(me.sid, 'ArrowRight', 39); await key(me.sid, 'ArrowRight', 39);
  await enter(me.sid);
  r = await rows(me.sid);
  check('a tip types itself in and waits', /3\.10686 mi/.test(r[0]) && /Back to everything/.test(r.at(-1)), JSON.stringify(r));
  await key(me.sid, 'ArrowUp', 38); await enter(me.sid);
  r = await rows(me.sid);
  check('back to the sheet', r.includes('5 km in mi') && r.includes('Close tab'), JSON.stringify(r));
  await clear(me.sid);
  check('the next time it opens on recent tabs', /Last one/.test((await rows(me.sid))[0]));

  // Shortcut, then Enter: back to the last tab.
  await enter(me.sid);
  check('Enter goes back to the last tab', (await evalIn(sw, `chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => t.title)`)) === 'Last one');

  // Close a tab and bring it back.
  const count = () => evalIn(sw, `chrome.tabs.query({}).then((t) => t.filter((x) => x.url.includes('newtab.html')).length)`);
  const other = await openTab(page);
  await evalIn(other.sid, `toggleGlassBar(); 1`); await sleep(600);
  await type(other.sid, 'close tab');
  const before = await count();
  c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, other.sid);
  await sleep(1000);
  check('closes the tab', (await count()) === before - 1);
  await front(me);
  await clear(me.sid);
  await type(me.sid, 'reopen closed tab'); await enter(me.sid); await sleep(1000);
  check('reopens it', (await count()) === before);

  // The tour offers the tutorial, and is still there afterwards.
  await front(me);
  await evalIn(me.sid, `startTour(); showTourStep(tourSteps().findIndex((s) => s.setup === 'bar')); document.querySelector('#tourExtra button').click(); 1`);
  await sleep(700);
  check('the tour opens the tips', (await rows(me.sid)).includes('5 km in mi'));
  await key(me.sid, 'Escape', 27);
  check('Esc closes the bar, not the tour', await evalIn(me.sid, `document.querySelector('glass-bar-host').style.display === 'none' && !document.querySelector('#tour').hidden`));

  // First time on a page: the bar loads straight into the tips.
  const first = await openTab(page);
  await evalIn(first.sid, `openBarTips(); 1`); await sleep(1000);
  check('tips open before the bar was ever used', (await rows(first.sid)).includes('5 km in mi'));

  const errs = c.events.filter((e) => e.method === 'Runtime.exceptionThrown');
  check('no uncaught errors', errs.length === 0, errs.map((e) => e.params.exceptionDetails.exception?.description?.split('\n')[0]).join(' | '));
} catch (e) {
  check('run', false, e.message);
}
c.done();
