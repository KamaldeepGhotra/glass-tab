// Shared helpers for the tests: a throwaway Chrome profile (never your own) with Glass Tab
// loaded unpacked, driven over the Chrome DevTools Protocol. Needs Google Chrome and Node 22+.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
export const EXT = process.env.GLASS_TAB_EXT || join(dirname(fileURLToPath(import.meta.url)), '..', 'extension');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function launch(ext = EXT, port = 9334) {
  const profile = mkdtempSync(join(tmpdir(), 'gt-profile-'));
  const proc = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
    // No window by default, so tests don't take over the screen. HEADED=1 shows Chrome.
    ...(process.env.HEADED ? [] : ['--headless=new', '--window-size=1600,1000']),
    `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, '--enable-unsafe-extension-debugging',
    '--no-first-run', '--no-default-browser-check', '--disable-sync', 'about:blank'], { stdio: 'ignore' });
  let ver;
  for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
  const ws = new WebSocket(ver.webSocketDebuggerUrl); let id = 0; const pending = new Map(); const events = [];
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } else events.push(d); };
  const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  const load = await send('Extensions.loadUnpacked', { path: ext });
  if (!load.result) throw new Error('loadUnpacked failed: ' + JSON.stringify(load.error));
  const extId = load.result.id;
  const attach = async (targetId) => (await send('Target.attachToTarget', { targetId, flatten: true })).result.sessionId;
  const evalIn = async (sid, expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sid);
    if (r.result?.exceptionDetails) throw new Error(expr.slice(0, 80) + ': ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text));
    return r.result?.result?.value;
  };
  const openTab = async (url, wait = 1500) => {
    const t = (await send('Target.createTarget', { url })).result.targetId;
    const sid = await attach(t); await send('Runtime.enable', {}, sid); await sleep(wait); return { t, sid };
  };
  const worker = async () => {
    for (let i = 0; i < 20; i++) {
      const sw = (await send('Target.getTargets')).result.targetInfos.find((x) => x.type === 'service_worker' && x.url.includes(extId));
      if (sw) return attach(sw.targetId);
      await sleep(250);
    }
    throw new Error('no worker');
  };
  // Waits until an expression is true in the page (or gives up), instead of a fixed sleep.
  const until = async (sid, expr, ms = 5000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await evalIn(sid, expr)) return true;
    return false;
  };
  const results = []; let failed = 0;
  const check = (name, ok, extra = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`); if (!ok) failed++; };
  const done = () => { console.log(results.join('\n')); console.log(failed ? `${failed} failed` : 'all passed'); proc.kill(); process.exit(failed ? 1 : 0); };
  // Skip the tour and one-time cards, so tests see the plain page.
  const quiet = `localStorage.setItem('glassTabTour','1'); localStorage.setItem('glassTabNews', NEWS_ID); localStorage.setItem('glassTabFooterTip','1')`;
  return { until, quiet, send, events, extId, attach, evalIn, openTab, worker, check, done, page: `chrome-extension://${extId}/newtab.html` };
}
