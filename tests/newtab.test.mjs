// The new tab page: What's new, the glass bar on the new tab, widget edit mode, the tour,
// Outlook calendars, the wallpapers (new ones, daily and Weather), world clocks and the
// technical details sent with feedback.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9333);
const { check, evalIn, openTab, page, until } = c;

try {
  // Returning user: tour done, last news was an older version.
  const { sid } = await openTab(page);
  await evalIn(sid, `localStorage.setItem('glassTabTour','1'); localStorage.setItem('glassTabNews','1.0.0'); localStorage.setItem('glassTabFooterTip','1'); location.reload()`);
  await sleep(2000);
  const errs = () => c.events.filter((e) => e.method === 'Runtime.exceptionThrown' || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'));
  check('no page errors on load', errs().length === 0, errs().map((e) => JSON.stringify(e.params).slice(0, 200)).join(' | '));
  check('news card shows', await evalIn(sid, `!document.querySelector('#newsTip').hidden && !!document.querySelector('#newsTitle').textContent`));
  // A small update can ship without news: NEWS_ID then stays at the last version that had some.
  check('news is not for a later version', (await evalIn(sid, `NEWS_ID.localeCompare(chrome.runtime.getManifest().version, 'en', { numeric: true })`)) <= 0);
  await evalIn(sid, `document.querySelector('#newsTipLook').click()`);
  await sleep(500);
  check('news button closes and is remembered', await evalIn(sid, `document.querySelector('#newsTip').hidden && localStorage.getItem('glassTabNews') === NEWS_ID`));
  check('news button opens the Clear setting', await evalIn(sid, `!document.querySelector('#panel').hidden && document.querySelector('#panel .group[data-group="glass"]').open && document.activeElement.id === 'clearGlass'`));
  await evalIn(sid, `setPanel(false); 1`);

  // The glass bar on the new tab.
  await evalIn(sid, `toggleGlassBar(); 1`);
  await sleep(800);
  check('bar opens on the new tab', await evalIn(sid, `getComputedStyle(document.querySelector('glass-bar-host')).display !== 'none'`));
  // Enter that picks a word in a Japanese or Chinese keyboard (IME) mustn't search yet.
  await c.send('Input.insertText', { text: 'とうきょう' }, sid);
  await evalIn(sid, `document.querySelector('glass-bar-host').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, composed: true })); 1`);
  await sleep(300);
  check('bar Enter waits for IME', await evalIn(sid, `location.pathname.endsWith('newtab.html') && getComputedStyle(document.querySelector('glass-bar-host')).display !== 'none'`));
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

  // The 1.1.5 wallpapers draw in both modes, still and moving, and take the user's own colors.
  const before = errs().length;
  const wp = await evalIn(sid, `(() => {
    const out = [];
    for (const m of ['dark', 'light']) for (const k of ['bokeh', 'contours', 'orbit']) {
      S.appearance = m; S[m === 'dark' ? 'wallpaper' : 'wallpaperLight'] = k;
      S.animated = false; applyLook();
      const still = getComputedStyle(document.documentElement).getPropertyValue('--wave').startsWith('url("data:image/svg');
      S.animated = true; applyLook();
      if (!still || document.querySelectorAll('#waves svg').length !== 3 || document.querySelector('#waves').dataset.scene !== k) out.push(m + ' ' + k);
    }
    S.appearance = 'dark'; S.wpColors = { orbit: { base: '#101020', c: ['#ff0000', '#00ff00', '#0000ff'] } }; applyLook();
    if (!decodeURIComponent(getComputedStyle(document.documentElement).getPropertyValue('--wave')).includes('#00ff00')) out.push('own colors');
    S.wpColors = {}; applyLook();
    return out.join(', ');
  })()`);
  check('new wallpapers draw', wp === '' && errs().length === before, wp);

  // A new wallpaper each day (never the Weather one, which needs a city); picking one turns it off.
  const auto = await evalIn(sid, `(() => {
    const out = [], keys = Object.keys(PRESETS).filter((k) => k !== 'sky'), real = Date.now;
    S.wpAuto = 'daily'; applyLook();
    if (wallpaperKey('dark') !== keys[(dayNumber() * 5) % keys.length]) out.push('daily');
    const seen = new Set();
    for (let d = 0; d < 30; d++) { Date.now = () => real() + d * 864e5; seen.add(wallpaperKey('dark')); }
    Date.now = real;
    if (seen.has('sky')) out.push('daily picked Weather');
    if (seen.size < 10) out.push('daily repeats ' + seen.size);
    S.wpAuto = 'off'; applyLook();
    return out.join(', ');
  })()`);
  check('new wallpaper each day', auto === '', auto);

  // The Weather wallpaper draws the weather in the Weather city, day or night.
  const sky = await evalIn(sid, `(() => {
    const out = [], was = { wx, city: S.city };
    S.appearance = 'dark'; S.wallpaper = 'sky'; S.animated = true; S.city = '';
    wxCheckedAt = Infinity; // no real weather while testing
    wx = { code: 63, day: 1 };
    if (presetFor('dark').wx !== 'sun') out.push('no city should be sunny');
    // Picking Weather must survive a reload: settings go through migrate on every load.
    const kept = migrate({ ...JSON.parse(JSON.stringify(S)), wallpaper: 'sky', wallpaperLight: 'sky' });
    if (kept.wallpaper !== 'sky' || kept.wallpaperLight !== 'sky') out.push('reload lost Weather ' + kept.wallpaper + '/' + kept.wallpaperLight);
    S.city = 'Somewhere';
    const want = { 0: 'sun', 2: 'partly', 3: 'cloudy', 45: 'fog', 61: 'rain', 81: 'rain', 73: 'snow', 86: 'snow', 95: 'storm' };
    for (const [code, kind] of Object.entries(want)) { wx = { code: +code, day: 1 }; if (presetFor('dark').wx !== kind) out.push(code + ' ' + presetFor('dark').wx); }
    wx = { code: 0, day: 0 }; if (presetFor('dark').wx !== 'night') out.push('clear night');
    // Every weather, day and night, is the one sky drawn on the graphics card, over a still picture.
    for (const [code, day, shader] of [[63, 1, 'sky'], [95, 1, 'sky'], [0, 1, 'sky'], [0, 0, 'sky'], [3, 1, 'sky'], [3, 0, 'sky'], [2, 1, 'sky'], [2, 0, 'sky'], [45, 1, 'sky'], [73, 1, 'sky']]) {
      wx = { code, day }; applyLook();
      if (skyShader(presetFor('dark')) !== shader) { out.push('no ' + shader + ' sky ' + code); continue; }
      if (document.querySelector('#skyCanvas').hidden || document.querySelectorAll('#waves svg').length) out.push('sky canvas ' + code);
      if (!getComputedStyle(document.documentElement).getPropertyValue('--wave').includes('data:image/jpeg')) out.push('sky still ' + code);
    }
    // Night cloud is darker than day cloud.
    wx = { code: 3, day: 1 }; const dayURL = skyURL(presetFor('dark'));
    wx = { code: 3, day: 0 }; if (skyURL(presetFor('dark')) === dayURL) out.push('night cloud same as day');
    if (rainFlash(18.05) !== 1 || rainFlash(18.5) !== 0) out.push('flash timing');
    // A storm's still picture is darker than rain's.
    wx = { code: 63, day: 1 }; const rainURL = skyURL(presetFor('dark'));
    wx = { code: 95, day: 1 }; if (skyURL(presetFor('dark')) === rainURL) out.push('storm same as rain');
    // Light mode at night: the night sky is dark, so the page turns dark too (light text);
    // Glass Google keeps the pale light-mode night, since its light mode has dark text.
    const wl = S.wallpaperLight;
    S.appearance = 'light'; S.wallpaperLight = 'sky';
    wx = { code: 0, day: 0 }; applyLook();
    if (document.documentElement.classList.contains('light') || !isDark(presetFor('light').base)) out.push('light night not dark');
    if (JSON.parse(localStorage.getItem('glassTabLook')).light !== false) out.push('boot copy not dark');
    if (isDark(presetOf('light', 'sky', true).base)) out.push('google night dark');
    wx = { code: 0, day: 1 }; applyLook();
    if (!document.documentElement.classList.contains('light')) out.push('light day not light');
    S.appearance = 'dark'; S.wallpaperLight = wl;
    // Snow is not rain, and a clear night is not a clear day.
    wx = { code: 73, day: 1 }; if (skyURL(presetFor('dark')) === rainURL) out.push('snow same as rain');
    wx = { code: 0, day: 1 }; const sunURL = skyURL(presetFor('dark'));
    wx = { code: 0, day: 0 }; if (skyURL(presetFor('dark')) === sunURL) out.push('clear night same as day');
    // Without the graphics card, the weather is drawn as SVG layers. Each falling drop has a copy one fall-length back, so the loop restart is seamless:
    // moved by one loop (down a screen, across by the slant), the copy lands on the drop.
    for (const kind of ['rain', 'snow']) {
      wx = { code: kind === 'rain' ? 63 : 73, day: 1 };
      const parts = skyParts(presetFor('dark'));
      parts.moves.forEach((m, i) => {
        if (!m.fall) return;
        const nums = [...parts.layers[i].matchAll(/(?:x1|cx)="([-\\d.]+)" (?:y1|cy)="([-\\d.]+)"/g)].map((x) => [+x[1], +x[2]]);
        for (let k = 0; k + 1 < nums.length; k += 2) {
          const [d, cp] = [nums[k], nums[k + 1]];
          if (Math.abs(cp[0] - (m.slant || 0) * 1000 - d[0]) > 0.2 || Math.abs(cp[1] + 1000 - d[1]) > 0.2) { out.push(kind + ' copy off ' + d + ' / ' + cp); break; }
        }
      });
    }
    wx = { code: 95, day: 1 }; applyLook();
    syncPanel();
    if (!document.querySelector('.colors-box').hidden) out.push('colors offered');
    if (!/thunderstorms now/.test(document.querySelector('#wpAutoNote').textContent)) out.push('note ' + document.querySelector('#wpAutoNote').textContent);
    wx = was.wx; S.city = was.city; S.wallpaper = 'lights'; applyLook(); syncPanel();
    return out.join(', ');
  })()`);
  check('Weather wallpaper follows the weather', sky === '', sky);
  // Snow must not line up in rows or columns: how strongly the picture's column and row
  // brightness repeats (1 is a perfect grid; flakes stuck near their cells' middles gave 0.8).
  const grid = await evalIn(sid, `(() => {
    const W = 1600, H = 1000, cv = document.createElement('canvas'), c = document.createElement('canvas');
    cv.width = c.width = W; cv.height = c.height = H;
    const draw = skyGL(cv, 'sky', true), x = c.getContext('2d');
    const peak = (a) => {
      const h = a.map((v, i) => { const w = a.slice(Math.max(0, i - 12), i + 13); return v - w.reduce((s, y) => s + y, 0) / w.length; });
      const all = h.reduce((s, v) => s + v * v, 0);
      let best = 0;
      for (let lag = 8; lag <= 60; lag++) best = Math.max(best, h.reduce((s, v, i) => s + (i < lag ? 0 : v * h[i - lag]), 0) / all);
      return best;
    };
    const worst = Math.max(...[37, 400, 5000].flatMap((t) => {
      draw({ wx: 'snow', night: true }, t);
      x.drawImage(cv, 0, 0);
      const px = x.getImageData(0, 0, W, H).data, cols = Array(W).fill(0), rows = Array(H).fill(0);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = px[(j * W + i) * 4]; cols[i] += v; rows[j] += v; }
      return [peak(cols), peak(rows)];
    }));
    cv.getContext('webgl').getExtension('WEBGL_lose_context')?.loseContext();
    return worst;
  })()`);
  check('snow does not fall in a grid', grid < 0.4, grid.toFixed(2));
  await evalIn(sid, `S.wpAuto = 'daily'; update(); setPanel(true); document.querySelector('#swatches button[data-key="velvet"]').click(); setPanel(false); 1`);
  check('picking a wallpaper turns auto off', (await evalIn(sid, `S.wpAuto + ' ' + S.wallpaper`)) === 'off velvet');

  // World clocks: time zone names work offline; times and day offsets come out right.
  const wc = await evalIn(sid, `(async () => {
    const out = [];
    const z = await findZone('Asia/Kathmandu');
    if (z.tz !== 'Asia/Kathmandu' || z.name !== 'Kathmandu') out.push('zone name ' + JSON.stringify(z));
    const y = await findZone('new york');
    if (y.tz !== 'America/New_York') out.push('city part ' + JSON.stringify(y));
    const at = new Date(Date.UTC(2030, 0, 15, 23, 0));
    const i = zoneInfo('Asia/Tokyo', at), local = -at.getTimezoneOffset() / 60;
    if (local < 8 && i.day !== 'Tomorrow') out.push('tokyo day ' + i.day);
    if (zoneInfo(Intl.DateTimeFormat().resolvedOptions().timeZone).diff !== 'Same time') out.push('same zone');
    S.clocks = [{ name: 'Tokyo', tz: 'Asia/Tokyo' }, { name: 'Bad', tz: 'Not/AZone' }];
    if (migrate(JSON.parse(JSON.stringify(S))).clocks.length !== 1) out.push('bad zone kept');
    S.clocks = [{ name: 'Tokyo', tz: 'Asia/Tokyo' }]; setWidgetOn('clocks', true); renderWidgets();
    const text = document.querySelector('.widget[data-k="clocks"]')?.innerText || '';
    if (!/Tokyo/.test(text) || !/[0-9]:[0-9]{2}/.test(text)) out.push('widget ' + text);
    setWidgetOn('clocks', false); S.clocks = []; renderWidgets();
    return out.join(', ');
  })()`);
  check('world clocks', wc === '', wc);
  // Typing in World clocks suggests places; picking one adds it without a Save button.
  await evalIn(sid, `S.clocks = []; setWidgetOn('clocks', true); renderWidgets(); document.querySelector('.widget[data-k="clocks"] button.chip').click();
    (() => { const i = document.querySelector('#wcList').previousElementSibling; i.value = 'Asia/Tok'; i.dispatchEvent(new Event('input')); return 1; })()`);
  const offered = await until(sid, `[...document.querySelectorAll('#wcList option')].some((o) => o.value === 'Asia/Tokyo')`, 8000);
  check('clock city suggestions show while typing', offered);
  await evalIn(sid, `(() => { const i = document.querySelector('#wcList').previousElementSibling; i.value = 'Asia/Tokyo'; i.dispatchEvent(new Event('input')); return 1; })()`);
  check('picking a suggestion adds the city', (await evalIn(sid, `JSON.stringify(S.clocks) + '|' + document.querySelector('#wcList').previousElementSibling.value`)) === '[{"name":"Tokyo","tz":"Asia/Tokyo"}]|');
  await evalIn(sid, `document.querySelector('.widget[data-k="clocks"] .wc-row button').click(); 1`);
  check('× removes a city at once', (await evalIn(sid, `S.clocks.length`)) === 0);
  await evalIn(sid, `setWidgetOn('clocks', false); renderWidgets(); 1`);

  // The greeting: its message, font, color and size can be changed like the clock's.
  const gr = await evalIn(sid, `(() => {
    const out = [], g = document.querySelector('#greeting'), css = () => getComputedStyle(g);
    S.appearance = 'dark'; S.wallpaper = 'lights'; S.greeting = true; S.name = 'Sam'; update(); updateClock();
    const pageColor = css().color;
    if (!/^Good (morning|afternoon|evening), Sam$/.test(g.textContent)) out.push('default ' + g.textContent);
    document.querySelector('#greetingStyles [data-key="hello"]').click(); updateClock();
    if (g.textContent !== 'Hello, Sam') out.push('hello ' + g.textContent);
    document.querySelector('#greetingStyles [data-key="custom"]').click();
    if (document.querySelector('#greetingTextRow').hidden) out.push('own message row hidden');
    const t = document.querySelector('#greetingText'); t.value = ' Ahoy '; t.dispatchEvent(new Event('input')); updateClock();
    if (g.textContent !== 'Ahoy, Sam') out.push('custom ' + g.textContent);
    document.querySelector('#greetingFonts [data-key="editorial"]').click();
    if (!/Didot/.test(css().fontFamily)) out.push('font ' + css().fontFamily);
    S.clockColor = 'rose'; document.querySelector('#greetingMatch [data-key="clock"]').click();
    if (css().color !== 'rgb(255, 168, 204)') out.push('same as clock ' + css().color);
    document.querySelector('#greetingColors [data-key="mint"]').click();
    if (css().color !== 'rgb(140, 236, 226)' || !document.querySelector('#greetingColors [data-key="mint"]').classList.contains('on')) out.push('swatch ' + css().color);
    S.greetingColor = '#123456'; update();
    if (css().color !== 'rgb(18, 52, 86)' || !document.querySelector('#greetingColors [data-key="#123456"]')) out.push('own color ' + css().color);
    S.greetingSize = 40; update();
    if (css().fontSize !== '40px') out.push('size ' + css().fontSize);
    resetGroup('greeting'); updateClock();
    if (css().color !== pageColor || !/Good/.test(g.textContent) || /Didot/.test(css().fontFamily)) out.push('reset ' + css().color + ' ' + g.textContent);
    S.clockColor = 'white'; update();
    return out.join(', ');
  })()`);
  check('greeting message, font, color and size', gr === '', gr);

  // A backup made late in the evening is named with that day's date, not tomorrow's in UTC.
  await c.send('Emulation.setTimezoneOverride', { timezoneId: 'America/Los_Angeles' }, sid);
  const backupName = await evalIn(sid, `(() => {
    const Real = Date, at = new Real(2026, 2, 10, 23, 30).getTime(), click = HTMLAnchorElement.prototype.click;
    let name = '';
    window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } };
    HTMLAnchorElement.prototype.click = function () { name = this.download; };
    try { exportSettings(); } finally { window.Date = Real; HTMLAnchorElement.prototype.click = click; }
    return name;
  })()`);
  await c.send('Emulation.setTimezoneOverride', { timezoneId: '' }, sid);
  check('backup named with the local date', backupName === 'glass-tab-settings-2026-03-10.json', backupName);

  // A yearly countdown from February 29 lands on the next leap day when there is one.
  const leap = await evalIn(sid, `(() => {
    const Real = Date, at = new Real(2027, 5, 1, 12).getTime();
    window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } };
    try { return countdownDays({ date: '2024-02-29', yearly: true }).target.toDateString(); } finally { window.Date = Real; }
  })()`);
  check('yearly countdown keeps February 29', leap === 'Tue Feb 29 2028', leap);

  // Whole weeks don't say "0 days".
  const weeks = await evalIn(sid, `(() => {
    const was = S.countdowns, d = new Date(); d.setDate(d.getDate() + 14);
    S.countdowns = [{ title: 'Trip', date: \`\${d.getFullYear()}-\${String(d.getMonth() + 1).padStart(2, '0')}-\${String(d.getDate()).padStart(2, '0')}\`, yearly: false }];
    const text = countdownWidget('M').querySelector('.muted').textContent;
    S.countdowns = was;
    return text;
  })()`);
  check('countdown whole weeks', / · 2 weeks$/.test(weeks), weeks);

  // A tab left open past midnight starts the focus count again.
  const focusCount = await evalIn(sid, `(() => {
    const was = focusState, y = new Date(); y.setDate(y.getDate() - 1);
    focusState = { ...freshFocus({}), day: y.toDateString(), done: 3 };
    const el = focusWidget('M'); document.body.append(el); drawFocus();
    const text = el.querySelector('.muted').textContent;
    el.remove(); focusState = was; drawFocus();
    return text;
  })()`);
  check('focus count starts again after midnight', focusCount === '0 sessions today', focusCount);

  // A task can be edited from the keyboard: Tab to it, Enter to edit, Enter to save.
  await c.send('Emulation.setFocusEmulationEnabled', { enabled: true }, sid); // focus and blur fire in a background tab
  const todoKeys = await evalIn(sid, `(() => {
    const out = [], was = S.todos, on = S.layout.some((w) => w.k === 'todo');
    S.todos = [{ text: 'Buy milk', done: false }];
    setWidgetOn('todo', true); renderWidgets();
    const key = (t, k, more = {}) => t.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...more }));
    const span = document.querySelector('.widget[data-k="todo"] .todo li span');
    span.focus(); key(span, 'Enter');
    if (!span.isContentEditable) out.push('Enter did not start editing');
    span.textContent = 'Buy oat milk';
    key(span, 'Enter', { isComposing: true }); // picking a word in an IME keyboard
    if (!span.isContentEditable) out.push('IME Enter ended editing');
    key(span, 'Enter');
    if (S.todos[0].text !== 'Buy oat milk') out.push('not saved ' + S.todos[0].text);
    S.todos = was; save(); if (!on) setWidgetOn('todo', false); renderWidgets();
    return out.join(', ');
  })()`);
  await c.send('Emulation.setFocusEmulationEnabled', { enabled: false }, sid);
  check('to-do edits from the keyboard', todoKeys === '', todoKeys);

  // With 24-hour time on, the weather's hours are 24-hour too.
  const wxHours = await evalIn(sid, `(async () => {
    const real = getWeather, was = { hour24: S.hour24, city: S.city };
    S.hour24 = true; S.city = 'Somewhere';
    const hours = Array.from({ length: 24 }, (_, i) => ({ t: \`2030-01-01T\${String(i).padStart(2, '0')}:00\`, temp: 5, code: 0, rain: 0 }));
    const day = { t: '2030-01-01', max: 6, min: 1, code: 0, rain: 0 };
    getWeather = async () => ({ place: 'Somewhere', temp: 5, code: 0, isDay: 1, label: 'Clear', feels: 3, humidity: 50, wind: 10, windUnit: 'km/h',
      hours, days: [day, day, day, day, day], stale: new Date(2030, 0, 1, 15, 5).getTime() });
    try {
      const el = weatherWidget('L');
      await new Promise((r) => setTimeout(r, 50));
      return [el.querySelector('.wx-hours span').textContent, el.querySelector('.wx-note').textContent].join(' | ');
    } finally { getWeather = real; Object.assign(S, was); }
  })()`);
  check('weather hours follow 24-hour time', wxHours === '00 | Offline · as of 15:05', wxHours);

  // "Mainly clear" (code 1) reads and looks clear, as the Weather wallpaper draws it.
  check('mainly clear is called clear', await evalIn(sid, `wxLabel(1) === 'Mostly clear' && wxIcon(1) === wxIcon(0) && wxLabel(2) === 'Partly cloudy'`));

  // Clear hours at night show a moon, not the sun.
  const nightIcons = await evalIn(sid, `(async () => {
    const real = getWeather, was = { city: S.city };
    S.city = 'Somewhere';
    const hours = [0, 1, 0].map((day, i) => ({ t: \`2030-01-01T0\${i}:00\`, temp: 5, code: 0, rain: 0, day }));
    const d = { t: '2030-01-01', max: 6, min: 1, code: 0, rain: 0 };
    getWeather = async () => ({ place: 'Somewhere', temp: 5, code: 0, isDay: 0, label: 'Clear', feels: 3, humidity: 50, wind: 10, windUnit: 'km/h', hours, days: [d, d, d, d, d] });
    try {
      const el = weatherWidget('L');
      await new Promise((r) => setTimeout(r, 50));
      return [...el.querySelectorAll('.wx-hours b')].map((b) => b.textContent).join('');
    } finally { getWeather = real; Object.assign(S, was); }
  })()`);
  check('clear night hours show a moon', nightIcons === '☾︎☀︎☾︎', nightIcons);

  // Older weather (offline) skips hours that have already gone by.
  const pastHours = await evalIn(sid, `(async () => {
    const real = getWeather, was = { city: S.city };
    S.city = 'Somewhere';
    const hours = [-3, -2, -1, 1, 2].map((n) => ({ t: '2030-01-01T00:00', at: Date.now() + n * 3600e3, temp: n, code: 3, rain: n === -1 ? 90 : 0, day: 1 }));
    const d = { t: '2030-01-01', max: 6, min: 1, code: 0, rain: 0 };
    getWeather = async () => ({ place: 'Somewhere', temp: 5, code: 3, isDay: 1, label: 'Cloudy', feels: 3, humidity: 50, wind: 10, windUnit: 'km/h', hours, days: [d, d, d, d, d], stale: Date.now() - 4 * 3600e3 });
    try {
      const el = weatherWidget('L');
      await new Promise((r) => setTimeout(r, 50));
      return [...el.querySelectorAll('.wx-hours div')].map((x) => x.children[2].textContent).join(' ');
    } finally { getWeather = real; Object.assign(S, was); }
  })()`);
  check('offline weather skips past hours', pastHours === '1° 2°', pastHours);

  // The Weather wallpaper turns to night at sunset there, between weather checks.
  const sunset = await evalIn(sid, `(() => {
    const was = { wallpaper: S.wallpaper, city: S.city, wx };
    S.wallpaper = 'sky'; S.city = 'Somewhere';
    wx = { code: 0, day: 1, sun: [[Date.now() - 8 * 3600e3, Date.now() - 1000], [Date.now() + 16 * 3600e3, Date.now() + 24 * 3600e3]] };
    try {
      followSun();
      const after = presetFor('dark').wx;
      wx.sun[0][1] = Date.now() + 3600e3;
      followSun();
      return [after, presetFor('dark').wx].join(' ');
    } finally { wx = was.wx; S.wallpaper = was.wallpaper; S.city = was.city; applyLook(); }
  })()`);
  check('Weather wallpaper follows sunset', sunset === 'night sun', sunset);

  // Dropping a photo on the page makes it the wallpaper, with Undo.
  const dropped = await evalIn(sid, `(async () => {
    const was = [S.wallpaper, S.wallpaperLight];
    const cv = Object.assign(document.createElement('canvas'), { width: 40, height: 30 });
    const g = cv.getContext('2d'); g.fillStyle = '#c04020'; g.fillRect(0, 0, 40, 30);
    const file = new File([await new Promise((r) => cv.toBlob(r, 'image/png'))], 'trip.png', { type: 'image/png' });
    const drop = (f) => { const dt = new DataTransfer(); dt.items.add(f); const e = new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented; };
    const wait = (f) => new Promise((r) => { const t = setInterval(() => { if (f()) { clearInterval(t); r(true); } }, 50); setTimeout(() => { clearInterval(t); r(false); }, 4000); });
    const out = [];
    out.push(drop(file) && await wait(() => S.wallpaper === 'photo' && S.wallpaperLight === 'photo' && !!photoData));
    out.push(!document.querySelector('#toast').hidden && !document.querySelector('#toastUndo').hidden);
    document.querySelector('#toastUndo').click();
    out.push(await wait(() => S.wallpaper === was[0] && S.wallpaperLight === was[1] && !photoData));
    out.push(drop(new File(['hi'], 'notes.txt', { type: 'text/plain' })) && S.wallpaper === was[0] && /photo/.test(document.querySelector('#toastText').textContent));
    closeToast();
    return out.join(' ');
  })()`);
  check('dropping a photo sets the wallpaper', dropped === 'true true true true', dropped);

  // The glow at the top: Chrome's by default, the wallpaper's, your own color per mode, or off.
  const glow = await evalIn(sid, `(async () => {
    const was = { ...S };
    const wasPhoto = [photo, photoData], out = [];
    const bar = () => document.documentElement.style.getPropertyValue('--bar');
    const pick = (k) => document.querySelector('#topBar [data-bar="' + k + '"]').click();
    const wait = async (f) => { for (let i = 0; i < 80; i++) { if (f()) return true; await new Promise((r) => setTimeout(r, 50)); } return false; };
    const near = (a, b) => hexToRgb(a).every((v, i) => Math.abs(v - hexToRgb(b)[i]) <= 4);
    S.appearance = 'dark'; S.wpAuto = 'off'; S.wallpaper = 'tide'; update();
    if (DEFAULTS.topBar !== 'chrome' || bar() !== '#282828') out.push('default ' + bar());
    pick('off');
    if (bar() !== 'transparent') out.push('off ' + bar());
    pick('own');
    if (document.querySelector('#topOwn').hidden) out.push('picker hidden');
    const input = document.querySelector('#topColor'); input.value = '#336699'; input.dispatchEvent(new Event('input'));
    if (bar() !== '#336699' || S.topColor.light !== '#eef2f9') out.push('own ' + bar() + JSON.stringify(S.topColor));
    // A photo with a red top and a blue rest: the glow is the red, not the photo's average.
    const cv = Object.assign(document.createElement('canvas'), { width: 160, height: 100 }), g = cv.getContext('2d');
    g.fillStyle = '#2040c0'; g.fillRect(0, 0, 160, 100); g.fillStyle = '#c04020'; g.fillRect(0, 0, 160, 20);
    photo = { thumb: '', base: '#404070', c: ['#c04020', '#2040c0', '#2040c0'] }; photoData = cv.toDataURL('image/png');
    S.wallpaper = 'photo'; pick('match');
    if (!await wait(() => near(bar(), '#c04020'))) out.push('photo ' + bar());
    if (!document.querySelector('#topOwn').hidden) out.push('picker still shown');
    if (JSON.parse(localStorage.getItem('glassTabLook')).vars.dark['--bar'] !== bar()) out.push('next tab would flash');
    [photo, photoData] = wasPhoto;
    // Every built-in wallpaper can be read, in both modes.
    for (const m of ['dark', 'light']) for (const key of Object.keys(modeSet(m).presets)) {
      const hex = await readTop(presetOf(m, key)).catch((e) => String(e));
      if (!HEX.test(hex)) out.push(m + ' ' + key + ' ' + hex);
    }
    // It follows a change of wallpaper.
    S.wallpaper = 'velvet'; update();
    const velvet = await readTop(presetOf('dark', 'velvet'));
    if (!await wait(() => bar() === velvet)) out.push('velvet ' + bar() + ' not ' + velvet);
    // Pink next to green is pink or green, not the gray they average to.
    const prism = hexToRgb(await readTop(presetOf('light', 'prism')));
    if (Math.max(...prism) - Math.min(...prism) < 40) out.push('prism is gray ' + prism);
    if (!document.querySelector('[data-group="wallpaper"] #topBar')) out.push('not under Wallpaper');
    resetGroup('wallpaper'); closeToast();
    if (bar() !== '#282828' || S.topColor.dark !== '#282828') out.push('reset ' + bar());
    const bad = migrate({ topBar: 'x', topColor: { dark: 'red' } });
    if (bad.topBar !== 'chrome' || bad.topColor.dark !== '#282828') out.push('bad values kept');
    Object.assign(S, was); update();
    return out.join(', ');
  })()`);
  check('top glow: default, off, own color, match wallpaper', glow === '', glow);

  // Customize: three tabs, a widget's setup under its row, and a search across all of them.
  const tabs = await evalIn(sid, `(async () => {
    const out = [], q = (x) => document.querySelector(x), seen = (x) => q(x).checkVisibility();
    const search = (t) => { const f = q('#panelFilter'); f.value = t; f.dispatchEvent(new Event('input')); };
    setPanel(true); setTab('look');
    if (!seen('[data-group="wallpaper"]') || seen('#widgetRows') || seen('[data-group="backup"]')) out.push('look');
    q('[data-group="wallpaper"]').open = true;
    if (!seen('#topBar') || seen('#motion')) out.push('motion not folded away');
    q('#panelTabs [data-tab="widgets"]').click();
    if (!seen('#widgetRows') || seen('[data-group="wallpaper"]')) out.push('widgets');
    for (const k of ['todo', 'calendar', 'weather']) if (!q('#widgetRows [data-k="' + k + '"] > .setup')) out.push(k + ' setup');
    openPanelAt('todo', '#todoSource');
    const t = q('#todoistToken'); q('#todoSource [data-src="todoist"]').click(); t.focus(); update();
    if (document.activeElement !== t) out.push('redraw took the focus');
    q('#todoSource [data-src="local"]').click(); q('[data-group="todo"]').open = false;
    search('fps');
    if (!seen('#motion') || seen('#widgetRows') || seen('#panelTabs')) out.push('search fps');
    search('fahrenheit');
    if (!seen('#units') || seen('[data-k="notes"] .wrow')) out.push('search fahrenheit');
    search('export');
    if (!seen('#exportSettings')) out.push('search export');
    search('zzz');
    if (!seen('#filterNone')) out.push('search none');
    search('');
    if (!seen('#widgetRows') || !seen('[data-k="notes"] .wrow') || seen('[data-group="backup"]') || seen('#units')) out.push('after search');
    openWeatherSettings();
    if (!seen('#city') || document.activeElement !== q('#city')) out.push('weather');
    q('[data-group="weather"]').open = false; setTab('look'); openPanelAt('calendar', '#calLinks');
    if (!seen('#calLinks')) out.push('calendar');
    q('[data-group="calendar"]').open = false; setTab('look');
    resetGroup('weather');
    if (q('#toastText').textContent !== 'Weather reset') out.push('reset name ' + q('#toastText').textContent);
    closeToast(); setPanel(false);
    return out.join(', ');
  })()`);
  check('Customize tabs, widget setup and search', tabs === '', tabs);

  // The date under the greeting is styled with it: font, color and size.
  const dateStyle = await evalIn(sid, `(() => {
    const was = { greetingFont: S.greetingFont, greetingColor: S.greetingColor, greetingSize: S.greetingSize, appearance: S.appearance };
    Object.assign(S, { greetingFont: 'soft', greetingColor: '#ff8800', greetingSize: 40, appearance: 'dark' }); applyLook();
    const g = getComputedStyle(document.querySelector('#greeting')), d = getComputedStyle(document.querySelector('#date'));
    const out = [d.fontFamily === g.fontFamily, d.color === g.color, Math.round(parseFloat(d.fontSize)) === Math.round(40 * 18 / 22)].join(' ');
    Object.assign(S, was); applyLook();
    return out;
  })()`);
  check('date follows the greeting style', dateStyle === 'true true true', dateStyle);

  // Click to edit, with real mouse clicks: Edit, then the thing itself opens its settings.
  const at = (sel, dx = 0.5) => evalIn(sid, `(() => { const b = document.querySelector('${sel}').getBoundingClientRect(); return [b.left + b.width * ${dx}, b.top + b.height / 2]; })()`);
  const mouse = (type, [x, y]) => c.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 }, sid);
  const click = async (p) => { await mouse('mousePressed', p); await mouse('mouseReleased', p); await sleep(150); };
  const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await c.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: { Escape: 27, Enter: 13 }[k] }, sid); await sleep(150); };
  const shown = () => evalIn(sid, `(() => { const p = document.querySelector('#editor'), b = p.getBoundingClientRect(); return p.hidden ? '' : document.querySelector('#editorBody > .group').dataset.group + (b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight ? '' : ' off screen'); })()`);
  await evalIn(sid, `closeToast(); setPanel(false); window.editWas = JSON.stringify(S); S.layout = tidyLayout(['weather', 'todo', 'focus']); S.quote = 'caption'; S.greeting = true; S.hour24 = false; update(); renderWidgets(); document.querySelector('main').scrollTop = 0; 1`);
  const order = () => evalIn(sid, `[...document.querySelectorAll('#panel .group')].map((g) => g.dataset.group + g.open).join()`);
  const groupsBefore = await order();
  await click(await at('#editBtn'));
  check('Edit starts editing', await evalIn(sid, `editing && !document.querySelector('#doneEdit').hidden`));
  const opened = [];
  for (const [sel, group] of [['#clock', 'clock'], ['#greeting', 'greeting'], ['#date', 'greeting'], ['#quoteCaption', 'greeting'], ['#search', 'search'], ['#widgets [data-k="weather"]', 'weather'], ['#widgets [data-k="todo"]', 'todo']]) {
    await click(await at(sel, 0.2));
    if ((await shown()) !== group) opened.push(`${sel}: ${await shown()}`);
  }
  check('clicking each thing opens its settings', opened.length === 0, opened.join(', '));
  await click(await at('#widgets [data-k="focus"]', 0.2));
  check('a widget with no settings closes the popover', (await shown()) === '');
  await click([30, 400]);
  check('the empty wallpaper opens the wallpaper settings', (await shown()) === 'wallpaper', await shown());
  await click([30, 120]);
  check('a click away closes the popover', (await shown()) === '' && await evalIn(sid, `editing`));

  // Dragging a widget moves it and doesn't open its settings.
  const from = await at('#widgets [data-k="weather"]', 0.2), to = await at('#widgets [data-k="todo"]', 0.2);
  const wasFirst = await evalIn(sid, `S.layout.map((w) => w.k).join()`);
  await mouse('mousePressed', from);
  for (const f of [0.3, 0.6, 1]) await mouse('mouseMoved', [from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f]);
  await mouse('mouseReleased', to); await sleep(200);
  check('dragging a widget only moves it', (await shown()) === '' && (await evalIn(sid, `S.layout.map((w) => w.k).join()`)) !== wasFirst);

  // The popover's controls work, and matching the clock follows its style and color.
  await click(await at('#clock'));
  await click(await at('#editor #styles [data-style="frost"]'));
  check('the popover changes the clock', await evalIn(sid, `S.clockStyle === 'frost' && document.querySelector('#clock').classList.contains('frost')`));
  await click(await at('#search', 0.2));
  await click(await at('#editor #searchStyles [data-style="match"]'));
  const match = await evalIn(sid, `(() => {
    const el = document.querySelector('#search'), out = [], bg = () => getComputedStyle(el).backgroundColor, fg = () => getComputedStyle(document.querySelector('#q')).color;
    if (el.dataset.glass !== 'frost') out.push('frost');
    Object.assign(S, { appearance: 'dark', wallpaper: 'lights', clockStyle: 'solid', clockColor: 'mint' }); update();
    if (el.dataset.glass !== 'solid' || bg() !== 'rgb(140, 236, 226)' || fg() !== 'rgb(17, 17, 17)') out.push('solid ' + bg() + fg());
    S.clockColor = '#102040'; update();
    if (bg() !== 'rgb(16, 32, 64)' || fg() !== 'rgb(255, 255, 255)') out.push('own color ' + bg() + fg());
    S.searchStyle = 'standard'; update();
    if (bg() === 'rgb(16, 32, 64)' || migrate({ searchStyle: 'nope' }).searchStyle !== 'standard') out.push('standard');
    return out.join(', ');
  })()`);
  check('search box matches the clock', match === '', match);

  // Blur and Tint each change every glass surface: the clock, the search box, widgets, panels, buttons.
  const stuck = await evalIn(sid, `(() => {
    const was = { ...S }, out = [];
    const look = (sel) => { const c = getComputedStyle(document.querySelector(sel)); return [c.backgroundColor, c.backgroundImage, c.backdropFilter, c.filter].join(); };
    const differs = (name, sel) => {
      for (const [k, lo, hi] of [['blur', 2, 30], ['tint', 4, 24]]) {
        if (k === 'blur' && name === 'search clear') continue; // Clear glass has no blur
        Object.assign(S, { blur: 18, tint: 10, [k]: lo }); applyLook(); const a = look(sel);
        S[k] = hi; applyLook(); if (look(sel) === a) out.push(name + ' ' + k);
      }
    };
    Object.assign(S, { solidGlass: false, tiles: true });
    for (const style of ['clear', 'frost']) for (const clockFont of Object.keys(FONTS)) { Object.assign(S, { clockStyle: style, clockFont }); differs('clock ' + style + ' ' + clockFont, '#clock'); }
    for (const liquid of [true, false]) for (const searchStyle of ['standard', 'clear', 'frost', 'match']) { Object.assign(S, { liquid, searchStyle }); differs('search ' + searchStyle, '#search'); }
    for (const sel of ['#widgets .widget', '#panel', '#editor', '#gear']) differs(sel, sel);
    Object.assign(S, was); applyLook();
    return out.join(', ');
  })()`);
  check('Blur and Tint change all the glass', stuck === '', stuck);

  // Clear: glass close to see-through, like Apple's Clear Liquid Glass. The Clear glass search
  // style is clearer than Standard too. Reduce transparency still wins.
  const clear = await evalIn(sid, `(() => {
    const was = { ...S }, out = [];
    const alpha = (sel) => { const c = getComputedStyle(document.querySelector(sel)); const a = [...(c.backgroundColor + c.backgroundImage).matchAll(/rgba\\([^)]*,\\s*([\\d.]+)\\)/g)].map((x) => +x[1]); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : 1; };
    const blurs = (sel) => /blur\\(/.test(getComputedStyle(document.querySelector(sel)).backdropFilter);
    for (const appearance of ['dark', 'light']) for (const liquid of [true, false]) {
      const at = appearance + (liquid ? ' liquid' : '');
      Object.assign(S, { appearance, liquid, solidGlass: false, tiles: true, blur: 18, tint: 10, clearGlass: false, searchStyle: 'standard' }); applyLook();
      const std = alpha('#search'), widget = alpha('#widgets .widget');
      S.searchStyle = 'clear'; applyLook();
      if (!(alpha('#search') < std / 2) || blurs('#search')) out.push(at + ' clear style ' + alpha('#search') + ' vs ' + std);
      Object.assign(S, { searchStyle: 'standard', clearGlass: true }); applyLook();
      if (!document.documentElement.classList.contains('clearglass')) out.push(at + ' class');
      if (!(alpha('#search') < std / 2)) out.push(at + ' search ' + alpha('#search') + ' vs ' + std);
      if (!(alpha('#widgets .widget') < widget / 2)) out.push(at + ' widget');
      for (const style of ['standard', 'clear']) { S.searchStyle = style; applyLook(); if (blurs('#search')) out.push(at + ' ' + style + ' blurs'); }
      if (blurs('#widgets .widget')) out.push(at + ' widget blurs');
      if (!blurs('#newsTip')) out.push(at + ' pop-up cards stay frosted');
      if (liquid && !/url\\(/.test(getComputedStyle(document.querySelector('#search')).backdropFilter)) out.push(at + ' no refraction');
      S.searchStyle = 'standard';
      S.solidGlass = true; applyLook();
      if (getComputedStyle(document.querySelector('#search')).backdropFilter !== 'none') out.push(at + ' solid wins');
    }
    Object.assign(S, { solidGlass: false, clearGlass: true }); drawSummaries();
    if (!/^Clear/.test(document.querySelector('#sumGlass').textContent)) out.push('summary');
    if (!/clear/.test(diagnostics())) out.push('diagnostics');
    Object.assign(S, was); applyLook(); drawSummaries();
    return out.join(', ');
  })()`);
  check('Clear makes glass close to see-through', clear === '', clear);

  // Esc closes the popover first, then editing; everything goes back into Customize.
  await key('Escape');
  const one = (await shown()) === '' && await evalIn(sid, `editing`);
  await evalIn(sid, `document.querySelector('#clock').focus()`);
  await key('Enter');
  check('Enter opens the focused thing', (await shown()) === 'clock');
  await key('Escape'); await key('Escape');
  check('Esc closes the popover, then editing', one && await evalIn(sid, `!editing && !document.querySelector('#clock').hasAttribute('tabindex')`));
  await sleep(200);
  check('settings go back into Customize as they were', (await order()) === groupsBefore, await order());
  // A city still being typed is kept when Done is clicked.
  await click(await at('#editBtn'));
  await click(await at('#widgets [data-k="weather"]', 0.2));
  await evalIn(sid, `document.querySelector('#city').focus(); document.querySelector('#city').select()`);
  await c.send('Input.insertText', { text: 'Paris' }, sid);
  await click(await at('#doneEdit'));
  check('a field being typed in is saved by Done', await evalIn(sid, `!editing && S.city === 'Paris'`));
  // Press and hold.
  // (Chrome slows timers in a tab behind others, so wait for it rather than a fixed time.)
  await mouse('mousePressed', await at('#clock'));
  const held = await until(sid, `editing`, 3000);
  await mouse('mouseReleased', await at('#clock')); await sleep(150);
  check('press and hold the clock edits it', held && (await shown()) === 'clock', await evalIn(sid, `document.visibilityState`));
  await evalIn(sid, `openPanelAt('weather', '#city'); 1`);
  check('opening Customize ends editing', await evalIn(sid, `!editing && document.querySelector('#editor').hidden && !!document.querySelector('#panel [data-group="clock"]')`));
  // The Edit button can be hidden; pressing and holding still works.
  const hide = await evalIn(sid, `(() => {
    const btn = document.querySelector('#editBtn'), box = document.querySelector('#editButton'), out = [];
    if (!btn.offsetWidth || !box.checked) out.push('starts shown');
    box.click();
    if (btn.offsetWidth || S.editButton) out.push('hides');
    return out.join(', ');
  })()`);
  await evalIn(sid, `setPanel(false); 1`);
  await mouse('mousePressed', await at('#greeting'));
  const heldToo = await until(sid, `editing`, 3000);
  await mouse('mouseReleased', await at('#greeting')); await sleep(150);
  await evalIn(sid, `setEditing(false); 1`);
  check('Edit button can be hidden', hide === '' && heldToo && await evalIn(sid, `!document.querySelector('#editBtn').offsetWidth`), hide);
  await evalIn(sid, `setPanel(false); S = JSON.parse(window.editWas); renderAll(); save(); 1`);

  // New user: the tour comes first and covers the news.
  const fresh = await openTab(page);
  await evalIn(fresh.sid, `localStorage.clear(); location.reload()`);
  await sleep(2000);
  check('new user sees tour, not news', await evalIn(fresh.sid, `!document.querySelector('#tour').hidden && document.querySelector('#newsTip').hidden`));

  // Updates: the button shows only for a newer version, and checking says what Chrome found.
  const up = await evalIn(sid, `(async () => {
    const q = (s) => document.querySelector(s), out = [], wait = () => new Promise((r) => setTimeout(r, 300));
    if (!q('#updateBtn').hidden) out.push('shown without an update');
    await chrome.storage.local.set({ updateReady: '1.0.9' }); await wait();
    if (!q('#updateBtn').hidden) out.push('shown for an old version');
    const real = chrome.runtime.requestUpdateCheck;
    for (const [status, text] of [['no_update', 'latest'], ['throttled', 'limits'], ['update_available', 'Found']]) {
      chrome.runtime.requestUpdateCheck = async () => ({ status });
      q('#updateCheck').click(); await wait();
      if (!q('#updateNote').textContent.includes(text)) out.push(status + ': ' + q('#updateNote').textContent);
    }
    chrome.runtime.requestUpdateCheck = real;
    await chrome.storage.local.set({ updateReady: '99.0.0' }); await wait();
    if (q('#updateBtn').hidden || q('#updateCheck').textContent !== 'Update now') out.push('not offered');
    return out.join(', ');
  })()`);
  check('update offered when one is ready', up === '', up);
  // Update now restarts Glass Tab and brings the new tab back, with settings kept. Last, as it ends every page.
  // With developer mode off, Chrome would leave an unpacked extension off after its restart.
  const ext = await openTab('chrome://extensions');
  await evalIn(ext.sid, `new Promise((r) => chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }, r))`);
  const nt = await openTab('chrome://newtab');
  await evalIn(nt.sid, `localStorage.setItem('glassTabTour','1'); S.name = 'Kept'; save(); document.querySelector('#updateBtn').click(); 1`);
  await sleep(4000);
  const again = await c.attach(nt.t);
  check('Update now brings the tab back', await until(again, `typeof S !== 'undefined' && S.name === 'Kept' && !!chrome.runtime?.id && document.querySelector('#updateBtn').hidden`, 8000), await evalIn(again, `location.href`));
} catch (e) {
  check('run', false, e.message);
}
c.done();
