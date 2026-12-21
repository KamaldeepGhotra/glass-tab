// Glass Google's wallpaper: the one on the new tab, in Google's own light or dark mode.
// google.js runs here on a blank extension page standing in for Google's results page.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9341);
const { check, evalIn, openTab, page, until } = c;

try {
  const { sid } = await openTab(page);
  await evalIn(sid, c.quiet);
  const google = async (color, system) => {
    const { sid: g } = await openTab(`chrome-extension://${c.extId}/icons/icon16.png`, 500);
    await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: system }] }, g);
    await c.send('Page.navigate', { url: page.replace('newtab', 'prompt') }, g);
    await sleep(700);
    await evalIn(g, `(async () => {
      document.querySelectorAll('link, style').forEach((x) => x.remove());
      document.body.innerHTML = '<p>Results</p>';
      document.body.style.background = '${color}';
      const s = document.createElement('script'); s.src = 'google.js'; document.head.append(s);
      await new Promise((r) => { s.onload = r; });
    })()`);
    await sleep(500);
    return g;
  };
  const base = (g) => evalIn(g, `document.documentElement.style.getPropertyValue('--gt-base')`);
  const set = (s) => evalIn(sid, `Object.assign(S, ${JSON.stringify(s)}); applyLook(); 1`);
  const want = (m, key) => evalIn(sid, `presetOf('${m}', '${key}', true).base`);
  const is = async (name, g, m, key) => {
    const w = await want(m, key);
    check(name, await until(g, `document.documentElement.style.getPropertyValue('--gt-base') === '${w}'`, 2000), `${await base(g)}, want ${w}`);
  };

  // The new tab is dark with the Weather wallpaper; light mode's own pick is Silk.
  await set({ appearance: 'dark', wallpaper: 'sky', wallpaperLight: 'silk', wpAuto: 'off' });
  const light = await google('#ffffff', 'dark');
  await is('light Google shows the dark new tab\'s wallpaper', light, 'light', 'sky');
  await set({ wallpaper: 'bokeh' });
  await is('a new pick reaches open Google tabs', light, 'light', 'bokeh');
  await set({ wallpaper: 'ink' });
  await is('a dark-only wallpaper falls back to the light pick', light, 'light', 'silk');
  const dark = await google('#202124', 'dark');
  await is('dark Google shows the dark wallpaper', dark, 'dark', 'ink');
  await set({ appearance: 'light', wallpaperLight: 'contours' });
  await is('dark Google shows the light new tab\'s wallpaper', dark, 'dark', 'contours');

  // Automatic: the new tab follows the system, also when it changes with Google open.
  await set({ appearance: 'auto', wallpaper: 'lava', wallpaperLight: 'orbit' });
  await is('automatic, dark system, light Google', light, 'light', 'lava');
  await c.send('Page.bringToFront', {}, light); // Chrome holds the event back in a tab that isn't showing
  await c.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, light);
  await is('automatic, system turns light', light, 'light', 'orbit');

  // Clear on the new tab makes Google's glass clear too.
  await set({ clearGlass: true });
  check('Clear reaches Google', await until(dark, `document.documentElement.classList.contains('gt-clearglass')`, 2000));
  await set({ clearGlass: false });
  check('Clear goes off on Google', await until(dark, `!document.documentElement.classList.contains('gt-clearglass')`, 2000));
} catch (e) {
  check('run', false, e.message);
}
c.done();
