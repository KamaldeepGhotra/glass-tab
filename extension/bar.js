// Injected into the current tab when the shortcut is pressed.
// Runs again on every press, so it toggles the bar if it already exists.
(() => {
  if (window.__glassBar) { window.__glassBar.toggle(); return; }
  // A bar left on the page by the copy of Glass Tab before an update no longer works.
  document.querySelectorAll('glass-bar-host').forEach((old) => old.remove());

  const host = document.createElement('glass-bar-host');
  host.style.cssText = 'all: initial; position: fixed; z-index: 2147483647; display: none;';
  const root = host.attachShadow({ mode: 'closed' });
  root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; }
  /* A modal dialog, so the bar shows above (and can be typed in over) a page's own
     open dialogs and full-screen video. */
  .wrap { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: none; overflow: visible; }
  .wrap::backdrop { background: none; }
  .scrim { position: fixed; inset: 0; }
  .bar {
    position: fixed; left: 50%; top: 18vh; transform: translateX(-50%);
    width: min(680px, 90vw); border-radius: 26px; padding: 6px;
    font: 15px -apple-system, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    color: var(--fg);
    background: var(--glass);
    backdrop-filter: blur(max(var(--blur), 12px)) saturate(180%);
    border: 1px solid var(--edge);
    box-shadow: inset 0 1px 0 var(--shine), inset 0 -1px 0 rgba(255,255,255,.06), 0 24px 60px rgba(0,0,0,.28), 0 2px 8px rgba(0,0,0,.12);
    animation: pop .22s cubic-bezier(.2,.9,.3,1.2);
  }
  /* Less blur in liquid mode so the bending stays visible, like iOS. */
  .liquid .bar { backdrop-filter: url(#gb-liquid) blur(max(var(--blur) / 2, 10px)) saturate(180%); }
  .solid .bar { backdrop-filter: none; }
  @keyframes pop { from { opacity: 0; transform: translateX(-50%) scale(.96); } }
  @media (prefers-reduced-motion: reduce) { .bar { animation: none; } }
  .light { --fg: #111; --on-fg: #fff; --sub: rgba(0,0,0,.68); --edge: rgba(255,255,255,.7); --shine: rgba(255,255,255,.9); --hover: rgba(0,0,0,.09); }
  .dark  { --fg: #fff; --on-fg: #111; --sub: rgba(255,255,255,.8); --edge: rgba(255,255,255,.18); --shine: rgba(255,255,255,.3); --hover: rgba(255,255,255,.16); }
  .row { display: flex; align-items: center; gap: 12px; padding: 10px 16px; }
  .row svg { flex: none; opacity: .75; }
  input { flex: 1; min-width: 0; background: none; border: 0; outline: 0; color: var(--fg); font: inherit; font-size: 18px; }
  input::placeholder { color: var(--sub); }
  ul { list-style: none; margin: 0; padding: 0; }
  ul:not(:empty) { border-top: 1px solid var(--hover); padding-top: 4px; margin-top: 2px; }
  li { display: flex; align-items: center; gap: 12px; padding: 9px 14px; border-radius: 18px; cursor: pointer; }
  li.sel { background: var(--hover); }
  li img, li .ic { width: 18px; height: 18px; flex: none; display: grid; place-items: center; }
  .txt { flex: 1; min-width: 0; }
  .title, .url { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .url { font-size: 12px; color: var(--sub); }
  .hint { font-size: 12px; color: var(--sub); flex: none; }
  .foot { display: flex; justify-content: space-between; gap: 16px; padding: 8px 14px; font-size: 13px; color: var(--sub); }
  .foot[hidden] { display: none; }
  .foot span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .foot button { all: unset; flex: none; cursor: pointer; }
  .foot button[hidden] { display: none; }
  .foot button:hover { color: var(--fg); }
  .foot kbd { font: inherit; padding: 1px 7px; border-radius: 6px; background: var(--hover); color: var(--fg); }
  /* The "?" sheet: a heading per group with small buttons after it. */
  ul.sheet { display: flex; flex-wrap: wrap; gap: 7px; padding: 4px 14px 8px; }
  .sheet li { padding: 6px 12px; border-radius: 999px; background: var(--hover); font-size: 14px; }
  .sheet li.sel { background: var(--fg); color: var(--on-fg); }
  .sheet li.group { flex-basis: 100%; padding: 8px 2px 0; border-radius: 0; background: none; color: var(--sub); font-size: 13px; cursor: default; }
</style>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="gb-liquid" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="4" result="noise"/>
    <feGaussianBlur in="noise" stdDeviation="2" result="soft"/>
    <feDisplacementMap in="SourceGraphic" in2="soft" scale="60" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
</svg>
<dialog class="wrap" aria-label="Glass search">
  <div class="scrim"></div>
  <div class="bar">
    <div class="row">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <input placeholder="Search, type a URL, or find a tab" autocomplete="off" spellcheck="false" aria-label="Search">
    </div>
    <ul role="listbox"></ul>
    <div class="foot" hidden><span></span><button tabindex="-1"><kbd>?</kbd> Everything it can do</button></div>
  </div>
</dialog>`;

  const wrap = root.querySelector('.wrap');
  const input = root.querySelector('input');
  const list = root.querySelector('ul');
  const foot = root.querySelector('.foot');
  let items = [];
  let sel = 0;
  let hint = null; // what the empty bar suggests trying, different each time

  const SEARCH_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const LINK_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/></svg>';

  function pageIsLight() {
    for (const el of [document.body, document.documentElement]) {
      if (!el) continue;
      const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (m && (m[3] === undefined || +m[3] > 0)) {
        const [r, g, b] = m.map(Number);
        return 0.299 * r + 0.587 * g + 0.114 * b > 150;
      }
    }
    return true; // transparent page background renders white
  }

  function favicon(url) {
    return `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=32`;
  }

  // Small arithmetic parser (no eval): + - * / % ^ and parentheses.
  function calc(q) {
    const src = q.replace(/,/g, '').replace(/\s+/g, '');
    if (!/^[\d+\-*/%^().]+$/.test(src) || !/\d[+\-*/%^]+[\d(.]/.test(src)) return null;
    // Dates and phone numbers (2026-11-29, 11/29/2026, 416-555-0123) are searched, not worked out.
    if (/^\d{1,4}([-/])\d{1,2}\1\d{1,4}$/.test(src) || /^(\(?\d{3}\)?-?)?\d{3}-\d{4}$/.test(src)) return null;
    let i = 0;
    const peek = () => src[i];
    const num = () => {
      if (peek() === '(') { i++; const v = expr(); if (src[i++] !== ')') throw 0; return v; }
      const m = /^\d*\.?\d+/.exec(src.slice(i));
      if (!m) throw 0;
      i += m[0].length;
      return parseFloat(m[0]);
    };
    const unary = () => (peek() === '-' ? (i++, -unary()) : num());
    const power = () => { const b = unary(); return peek() === '^' ? (i++, b ** power()) : b; };
    const term = () => {
      let v = power();
      while ('*/%'.includes(peek()) && peek()) { const op = src[i++]; const r = power(); v = op === '*' ? v * r : op === '/' ? v / r : v % r; }
      return v;
    };
    const expr = () => {
      let v = term();
      while (peek() === '+' || peek() === '-') { const op = src[i++]; const r = term(); v = op === '+' ? v + r : v - r; }
      return v;
    };
    try {
      const v = expr();
      return i === src.length && Number.isFinite(v) ? Number(v.toPrecision(12)) : null;
    } catch { return null; }
  }

  // Unit conversion: "5 km in mi", "20c to f", "3 cups in ml". Length, weight,
  // volume (with cooking spoons) and temperature.
  const UNITS = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254, yd: 0.9144 },
    weight: { g: 1, kg: 1000, mg: 0.001, lb: 453.59237, oz: 28.349523125, st: 6350.29318 },
    volume: { l: 1, ml: 0.001, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, floz: 0.0295735295625, tbsp: 0.01478676478125, tsp: 0.00492892159375 },
  };
  const UNIT_NAMES = {
    meter: 'm', meters: 'm', metre: 'm', metres: 'm', kilometer: 'km', kilometers: 'km', kilometre: 'km', kilometres: 'km', kms: 'km',
    centimeter: 'cm', centimeters: 'cm', millimeter: 'mm', millimeters: 'mm', mile: 'mi', miles: 'mi', foot: 'ft', feet: 'ft',
    inch: 'in', inches: 'in', yard: 'yd', yards: 'yd', gram: 'g', grams: 'g', kilogram: 'kg', kilograms: 'kg', kgs: 'kg',
    pound: 'lb', pounds: 'lb', lbs: 'lb', ounce: 'oz', ounces: 'oz', stone: 'st', liter: 'l', liters: 'l', litre: 'l', litres: 'l',
    milliliter: 'ml', milliliters: 'ml', gallon: 'gal', gallons: 'gal', quart: 'qt', quarts: 'qt', pint: 'pt', pints: 'pt', cups: 'cup',
    tablespoon: 'tbsp', tablespoons: 'tbsp', tbsps: 'tbsp', teaspoon: 'tsp', teaspoons: 'tsp', tsps: 'tsp',
    c: 'c', '°c': 'c', celsius: 'c', f: 'f', '°f': 'f', fahrenheit: 'f', k: 'k', kelvin: 'k',
  };
  const TEMPS = { c: [(v) => v, (v) => v], f: [(v) => (v - 32) * 5 / 9, (v) => v * 9 / 5 + 32], k: [(v) => v - 273.15, (v) => v + 273.15] };
  function convert(q) {
    const m = q.toLowerCase().replace(/,/g, '').match(/^(-?\d*\.?\d+)\s*([a-z°]+)\s+(?:in|to|as)\s+([a-z°]+)$/);
    if (!m) return null;
    const [, n, a, b] = m, from = UNIT_NAMES[a] || a, to = UNIT_NAMES[b] || b, v = parseFloat(n);
    let out;
    if (TEMPS[from] && TEMPS[to]) out = TEMPS[to][1](TEMPS[from][0](v));
    else {
      const kind = Object.values(UNITS).find((u) => u[from] && u[to]);
      if (!kind) return null;
      out = v * kind[from] / kind[to];
    }
    out = Number(out.toPrecision(6));
    const label = (u) => (u === 'k' ? ' K' : TEMPS[u] ? `°${u.toUpperCase()}` : ` ${u}`);
    return { value: out, text: `${v.toLocaleString(undefined, { maximumFractionDigits: 6 })}${label(from)} = ${out.toLocaleString(undefined, { maximumFractionDigits: 6 })}${label(to)}` };
  }

  function copy(text) {
    if (navigator.clipboard) { navigator.clipboard.writeText(text).catch(() => {}); return; }
    // Sites without https don't get the clipboard API, so copy from the bar's own box.
    input.value = text;
    input.select();
    document.execCommand('copy');
  }

  // Things to do to this tab by typing their name. background.js carries them out.
  const ACTIONS = [
    { id: 'close', title: 'Close tab' },
    { id: 'reopen', title: 'Reopen closed tab' },
    { id: 'new', title: 'New tab' },
    { id: 'pin', title: 'Pin tab', when: () => !tab.pinned },
    { id: 'unpin', title: 'Unpin tab', when: () => tab.pinned },
    { id: 'mute', title: 'Mute tab', when: () => !tab.muted },
    { id: 'unmute', title: 'Unmute tab', when: () => tab.muted },
    { id: 'copy', title: 'Copy link', when: () => /^(https?|file):$/.test(location.protocol) },
  ];
  let tab = {}; // whether this tab is pinned and muted, as of when the bar opened
  function actionsFor(q) {
    if (q.length < 3) return [];
    return ACTIONS.filter((a) => a.title.toLowerCase().startsWith(q.toLowerCase()) && (!a.when || a.when()))
      .map((a) => ({ kind: 'action', id: a.id, title: a.title, hint: 'Action' }));
  }

  // Everything the bar can do, on one sheet of things to try. Picking one types it in;
  // nothing runs until Enter. Opened by typing "?", or by What's new and the tour on the
  // new tab. One of them is also suggested under the empty bar each time it opens.
  const SHORTCUT = /Mac/i.test(navigator.platform) ? '⌘⇧K' : 'Ctrl+Shift+K';
  const ABOUT = {
    close: 'Close this tab', reopen: 'Bring back the tab you closed last', new: 'Open a new tab',
    pin: 'Keep this tab at the start of the tab bar', unpin: 'Let this tab go back to a normal one',
    mute: 'Silence this tab', unmute: 'Turn this tab\'s sound back on', copy: 'Copy this page\'s address',
  };
  const tips = () => [
    { group: 'Go', title: 'Recent tabs', sub: 'Open the bar and press Enter to jump back to your last tab', jump: true },
    { group: 'Go', title: 'github', sub: 'Find an open tab or a site you visit a lot by part of its name' },
    { group: 'Go', title: 'wikipedia.org', sub: 'Go straight to a site' },
    { group: 'Go', title: 'weekend recipes', sub: 'Search the web for anything else' },
    { group: 'Work out', title: '24*7', sub: 'Do quick math, and press Enter to copy the answer' },
    { group: 'Work out', title: '(18+24)/2', sub: 'Use brackets, powers (2^10) and remainders (17%5)' },
    { group: 'Work out', title: '5 km in mi', sub: 'Convert lengths' },
    { group: 'Work out', title: '150 lb in kg', sub: 'Convert weights' },
    { group: 'Work out', title: '350 f to c', sub: 'Convert temperatures' },
    { group: 'Work out', title: '2 tbsp in ml', sub: 'Convert cooking measures' },
    ...ACTIONS.filter((a) => !a.when || a.when()).map((a) => ({ group: 'This tab', title: a.title, sub: ABOUT[a.id] })),
  ].map((t) => ({ kind: 'tip', ...t }));
  let learning = false;
  const backToTips = () => (learning ? [{ kind: 'tips', title: 'Back to everything it can do', hint: '?' }] : []);

  // A web address, or text that is clearly a site: example.com, localhost:3000,
  // 192.168.1.1:8080. Words like node.js or readme.md are searched instead.
  // The same code is in bar.js and newtab.js: keep them in step.
  const FILE_ENDINGS = /^(js|ts|py|md|txt|json|html?|css|exe|pdf|png|jpe?g|gif|zip|sh|rb|rs|cpp|java|php|swift|kt|mp[34]|docx?|xlsx?|pptx?)$/i;
  function looksLikeUrl(q) {
    if (/^https?:\/\//i.test(q)) return true;
    if (/\s/.test(q)) return false;
    const host = q.split(/[/?#]/)[0];
    if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?$/i.test(host)) return true;
    const m = host.match(/^[^.:]+(\.[^.:]+)*\.([a-z]{2,24}|xn--[a-z0-9-]+)(:\d+)?$/i);
    return !!m && !FILE_ENDINGS.test(m[2]);
  }
  // Sites on this computer or the local network usually don't have https.
  function urlFor(q) {
    if (/^https?:\/\//i.test(q)) return q;
    return /^(localhost|\d{1,3}(\.\d{1,3}){3})([:/?#]|$)/i.test(q) ? `http://${q}` : `https://${q}`;
  }

  // The line under the list, and whether it has the button for the "?" sheet.
  function setFoot(text, more) {
    foot.hidden = !text;
    foot.querySelector('span').textContent = text;
    foot.querySelector('button').hidden = !more;
  }

  // The "?" sheet. The line under it explains the one that's selected.
  function renderSheet() {
    const group = (text) => Object.assign(document.createElement('li'), { className: 'group', role: 'presentation', textContent: text });
    list.replaceChildren(...items.flatMap((it, i) => {
      const li = Object.assign(document.createElement('li'), { role: 'option', className: i === sel ? 'sel' : '', textContent: it.title });
      li.addEventListener('mousemove', () => { if (sel !== i) { sel = i; render(); } });
      li.addEventListener('click', () => run(it));
      return it.group === items[i - 1]?.group ? [li] : [group(i ? it.group : `${it.group} · ${SHORTCUT} opens this bar on any site`), li];
    }));
    setFoot(items[sel].sub);
  }
  // Up and down on the sheet: the closest button in the next row.
  function sheetRow(dir) {
    const all = [...list.querySelectorAll('li:not(.group)')], from = all[sel];
    const mid = (el) => el.offsetLeft + el.offsetWidth / 2;
    const rows = all.filter((el) => (el.offsetTop - from.offsetTop) * dir > 0);
    if (!rows.length) return;
    const top = rows[dir > 0 ? 0 : rows.length - 1].offsetTop;
    const next = rows.filter((el) => el.offsetTop === top).sort((a, b) => Math.abs(mid(a) - mid(from)) - Math.abs(mid(b) - mid(from)))[0];
    sel = all.indexOf(next);
  }

  function render() {
    const sheet = items[0]?.kind === 'tip';
    list.classList.toggle('sheet', sheet);
    if (sheet) { renderSheet(); return; }
    list.replaceChildren(...items.map((it, i) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      if (i === sel) li.className = 'sel';
      let icon;
      if (it.url) {
        icon = document.createElement('img');
        icon.src = favicon(it.url);
        icon.alt = '';
        icon.onerror = () => icon.replaceWith(Object.assign(document.createElement('span'), { className: 'ic', innerHTML: LINK_ICON }));
      } else {
        icon = Object.assign(document.createElement('span'), { className: 'ic', innerHTML: it.kind === 'url' ? LINK_ICON : SEARCH_ICON });
      }
      const txt = document.createElement('div');
      txt.className = 'txt';
      const title = Object.assign(document.createElement('div'), { className: 'title', textContent: it.title });
      txt.append(title);
      if (it.sub) txt.append(Object.assign(document.createElement('div'), { className: 'url', textContent: it.sub }));
      const hint = Object.assign(document.createElement('span'), { className: 'hint', textContent: it.hint });
      li.append(icon, txt, hint);
      li.addEventListener('mousemove', () => { if (sel !== i) { sel = i; render(); } });
      li.addEventListener('click', () => run(it));
      return li;
    }));
  }

  let queryId = 0;
  async function update() {
    const q = input.value.trim();
    const id = ++queryId;
    sel = 0;
    if (q === '?') learning = true;
    if (q === '?' || (!q && learning)) {
      items = tips();
      render();
      return;
    }
    setFoot(q ? '' : `Try “${hint.title}” · ${hint.sub}`, true);
    if (!q) {
      items = [];
      render();
      const start = await chrome.runtime.sendMessage({ type: 'start' }).catch(() => null);
      if (!start) return;
      tab = start.tab;
      if (id !== queryId) return;
      items = start.recent.map((t) => ({ ...t, title: t.title || t.url, sub: t.url, hint: 'Switch to tab' }));
      render();
      return;
    }
    const result = calc(q), conv = convert(q);
    const first = result !== null
      ? { kind: 'calc', title: `= ${result.toLocaleString(undefined, { maximumFractionDigits: 10 })}`, sub: 'Press Enter to copy', hint: 'Copy', value: String(result) }
      : conv ? { kind: 'convert', title: conv.text, sub: 'Press Enter to copy', hint: 'Copy', value: String(conv.value) }
      : looksLikeUrl(q)
        ? { kind: 'url', title: q, sub: 'Open site', hint: 'Enter' }
        : { kind: 'search', title: q, sub: 'Search', hint: 'Enter' };
    // An action typed in full comes before searching for it; a part of one comes after.
    const actions = actionsFor(q);
    const top = actions[0]?.title.toLowerCase() === q.toLowerCase() ? [...actions, first] : [first, ...actions];
    items = [...top, ...backToTips()];
    render();
    const tabs = await chrome.runtime.sendMessage({ type: 'tabs', q }).catch(() => []);
    if (id !== queryId) return; // a newer keystroke already ran
    const HINTS = { tab: 'Switch to tab', site: 'Top site', bookmark: 'Bookmark', history: 'History' };
    items = [...top, ...(tabs || []).map((t) => ({ ...t, kind: t.kind || 'tab', title: t.title || t.url, sub: t.url, hint: HINTS[t.kind || 'tab'] })), ...backToTips()];
    render();
  }

  function run(it) {
    if (it.kind === 'tip' || it.kind === 'tips') {
      if (it.jump) learning = false; // the empty bar is the list of recent tabs
      input.value = it.kind === 'tip' && !it.jump ? it.title : '';
      input.focus();
      update();
      return;
    }
    const q = input.value.trim();
    if (it.kind === 'action' && it.id === 'copy') copy(location.href);
    if (it.kind === 'calc' || it.kind === 'convert') copy(it.value);
    close();
    if (it.kind === 'url') location.href = urlFor(q);
    else if (it.kind === 'search') chrome.runtime.sendMessage({ type: 'search', q });
    else if (it.kind === 'action') { if (it.id !== 'copy') chrome.runtime.sendMessage({ type: 'action', id: it.id }); }
    else if (it.kind === 'tab') chrome.runtime.sendMessage({ type: 'switch', id: it.id, windowId: it.windowId });
    else if (it.url) location.href = it.url;
  }

  async function open() {
    const s = await chrome.storage.sync.get(['blur', 'tint', 'liquid', 'solidGlass']).catch(() => ({}));
    const light = pageIsLight();
    const tint = (s.tint ?? 10) / 100;
    const mode = s.solidGlass ? 'solid' : s.liquid === false ? '' : 'liquid';
    wrap.className = `wrap ${light ? 'light' : 'dark'} ${mode}`;
    wrap.style.setProperty('--blur', `${s.blur ?? 18}px`);
    // Enough color behind the text to read it over any page, however busy or bright.
    const glass = s.solidGlass
      ? (light ? 'rgba(250,250,252,.97)' : 'rgba(30,32,44,.97)')
      : (light ? `rgba(255,255,255,${Math.min(0.95, 0.7 + tint / 2)})` : `rgba(24,26,38,${Math.min(0.95, 0.7 + tint / 2)})`);
    wrap.style.setProperty('--glass', glass);
    // Some sites rebuild the whole page and drop the bar with it.
    if (!host.isConnected) document.documentElement.append(host);
    host.style.display = 'block';
    if (wrap.open) wrap.close(); // still marked open if the page dropped it while showing
    wrap.showModal();
    input.value = '';
    const ideas = tips().filter((t) => !t.jump);
    hint = ideas[Math.floor(Math.random() * ideas.length)];
    update();
    input.focus();
  }

  function close() {
    wrap.close(); // also puts focus back where it was
    host.style.display = 'none';
  }

  function toggle() {
    if (host.isConnected && wrap.open) { close(); return; }
    learning = false;
    open();
  }
  function learn() { learning = true; open(); }

  input.addEventListener('input', update);
  foot.querySelector('button').addEventListener('click', () => { input.value = '?'; input.focus(); update(); });
  function onKey(e) {
    // Enter or Escape while picking a word in a Japanese, Chinese or Korean keyboard
    // belongs to the keyboard, not the bar.
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (items[0]?.kind === 'tip' && /^Arrow/.test(e.key)) {
      e.preventDefault();
      if (e.key === 'ArrowDown') sheetRow(1);
      else if (e.key === 'ArrowUp') sheetRow(-1);
      else sel = (sel + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
      render();
    }
    else if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); sel = (sel + 1) % items.length; render(); }
    else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); sel = (sel - 1 + items.length) % items.length; render(); }
    else if (e.key === 'Enter' && items[sel]) { e.preventDefault(); run(items[sel]); }
  }
  root.querySelector('.scrim').addEventListener('click', close);
  // Keep the page's own keyboard shortcuts (YouTube's Space, M, F...) from firing
  // while typing in the bar. Sites listen on document or in the capture phase, so
  // catch keys first, on window, handle them here, and stop them going further.
  // Typing still works: stopping the event doesn't cancel its default action.
  for (const type of ['keydown', 'keyup', 'keypress']) {
    window.addEventListener(type, (e) => {
      if (!e.composedPath().includes(host)) return;
      if (type === 'keydown') onKey(e);
      e.stopImmediatePropagation();
    }, true);
  }

  document.documentElement.append(host);
  window.__glassBar = { toggle, learn };
  open();
})();
