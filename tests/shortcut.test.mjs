// The shortcut opens the glass bar wherever it's pressed: a normal page, one still loading,
// one showing its own dialog, one that rebuilt itself, Chrome's own pages and a fresh new tab.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9336);
const { check, evalIn, until, attach } = c;
const SITE = 'https://api.open-meteo.com/'; // a site the extension may script without a key press

try {
  const sw = await c.worker();
  // What the key press does, on the tab in front.
  const press = () => evalIn(sw, `chrome.tabs.query({ active: true, lastFocusedWindow: true }).then(([t]) => { openBar(t); })`);
  const open = async (url, wait) => {
    const t = (await c.send('Target.createTarget', { url })).result.targetId;
    await sleep(wait);
    return { t, sid: await attach(t) };
  };
  // A tab on SITE showing this HTML. Anything else the page asks for never arrives.
  const site = async (html) => {
    const { sid } = await open('about:blank', 300);
    await c.send('Fetch.enable', { patterns: [{ urlPattern: `${SITE}*` }] }, sid);
    c.send('Page.navigate', { url: SITE }, sid);
    let req;
    for (let i = 0; i < 50 && !req; i++) { await sleep(100); req = c.events.find((e) => e.method === 'Fetch.requestPaused' && e.sessionId === sid); }
    await c.send('Fetch.fulfillRequest', { requestId: req.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: 'text/html' }], body: Buffer.from(html).toString('base64') }, sid);
    await until(sid, `!!document.querySelector('p')`);
    return sid;
  };
  // Showing, on top of everything, and ready to type in.
  const READY = `(() => { const h = document.querySelector('glass-bar-host'); return !!h && document.activeElement === h && document.elementFromPoint(innerWidth / 2, innerHeight * .18 + 30) === h; })()`;

  const plain = await site('<p>hi</p>');
  await press();
  check('opens on a page', await until(plain, READY));
  await press();
  check('second press closes it', await until(plain, `getComputedStyle(document.querySelector('glass-bar-host')).display === 'none'`));
  await press();
  await until(plain, READY);
  await evalIn(plain, `document.querySelector('glass-bar-host').remove()`);
  await press();
  check('one press reopens it after the page drops it', await until(plain, READY));

  const slow = await site('<p>hi</p><script src="/slow.js"></script>');
  await press();
  check('opens while the page is still loading', await until(slow, READY) && await evalIn(slow, `document.readyState === 'loading'`));

  const dialog = await site('<p>hi</p><dialog style="width:80vw;height:80vh"><input></dialog>');
  await evalIn(dialog, `document.querySelector('dialog').showModal()`);
  await press();
  check("opens over a page's own dialog", await until(dialog, READY));

  await open('chrome://version/', 1000);
  await press();
  let bar;
  for (let i = 0; i < 30 && !bar; i++) { await sleep(100); bar = (await c.send('Target.getTargets')).result.targetInfos.find((t) => t.url === c.page); }
  check('opens on a new tab from a Chrome page', !!bar && await until(await attach(bar.targetId), READY));

  const fresh = await open('chrome://newtab/', 0);
  await press();
  check('opens on a new tab that is still loading', await until(fresh.sid, READY));
} catch (e) {
  check('run', false, e.message);
}
c.done();
