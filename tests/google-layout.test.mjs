// How Glass Google tags the parts of a results page. The page here is a small stand-in
// built like Google's (same structure and roles, none of Google's code), so this catches
// changes to google.js and google.css. It can't notice Google changing its own page.
import { launch, sleep } from './lib.mjs';
const c = await launch(undefined, 9342);
const { check, evalIn, openTab, page, until } = c;

const BG = 'rgb(32, 33, 36)';
const result = (id, more = '') => `<div id="${id}"><a href="#"><h3>Result ${id}</h3></a><p>Some text about it.</p>${more}</div>`;
const HTML = `
  <style>
    body { margin: 0; background: ${BG}; color: #eee; }
    #top { position: sticky; top: 0; }
    #box { width: 600px; border-radius: 24px; background: rgb(77, 81, 86); }
    #inner { border-radius: 20px; background: rgb(77, 81, 86); }
    #rso > div { min-height: 80px; width: 650px; }
    #strip, #small, #menu { background: ${BG}; }
    #small { width: 80px; }
    #dialog { position: fixed; right: 0; bottom: 0; width: 700px; height: 40px; }
    #cut { position: relative; overflow: hidden; width: 600px; height: 200px; }
    #text { height: 500px; }
    #fade { position: absolute; bottom: 0; width: 600px; height: 60px; background-image: linear-gradient(rgba(32, 33, 36, 0), ${BG} 14px); }
    #more { position: absolute; bottom: 0; }
    #glow { position: absolute; width: 600px; height: 50px; background-image: conic-gradient(red, blue, red); }
    #list { display: none; }
  </style>
  <div id="top"><form><div id="box"><div id="inner"><textarea name="q"></textarea></div><ul id="list" role="listbox"><li>A suggestion</li></ul></div></form></div>
  <div id="strip"><p>Tools</p><button id="small">All</button></div>
  <div id="cut"><div id="text">Overview</div><div id="fade"></div><button id="more">Show more</button></div>
  <div style="position: relative; height: 50px"><div id="glow"></div></div>
  <div id="search"><div id="rso">
    ${result('one')}${result('two')}
    <div id="group"><div data-hveid="a" id="g1" style="height: 80px"><h3>Grouped 1</h3></div><div data-hveid="b" id="g2" style="height: 80px"><h3>Grouped 2</h3></div></div>
    ${result('pinned', '<div style="position: sticky; top: 0">Pinned</div>')}
  </div></div>
  <div id="dialog" role="dialog"><div id="menu">Menu</div></div>
  <div style="height: 3000px"></div>`;

try {
  const { sid } = await openTab(page);
  await evalIn(sid, c.quiet);
  await evalIn(sid, `Object.assign(S, { appearance: 'dark', wallpaper: 'ink', wpAuto: 'off' }); applyLook(); 1`);
  const google = async (query = '') => {
    const { sid: g } = await openTab(page.replace('newtab', 'prompt') + query, 700);
    await evalIn(g, `(async () => {
      document.querySelectorAll('link, style').forEach((x) => x.remove());
      const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'google.css';
      await new Promise((r) => { css.onload = r; document.head.append(css); });
      document.body.innerHTML = ${JSON.stringify(HTML)};
      const s = document.createElement('script'); s.src = 'google.js';
      await new Promise((r) => { s.onload = r; document.head.append(s); });
    })()`);
    await until(g, `document.documentElement.classList.contains('glass-google') && !!document.querySelector('.gt-box')`);
    return g;
  };
  const g = await google();
  const has = (id, cls) => evalIn(g, `document.getElementById('${id}').classList.contains('${cls}')`);
  const style = (id, prop) => evalIn(g, `getComputedStyle(document.getElementById('${id}')).${prop}`);
  const CLEAR = 'rgba(0, 0, 0, 0)';

  check('the search box is glass', await has('box', 'gt-box') && (await style('box', 'backdropFilter')).includes('blur'));
  check('layers inside the search box are see-through', await style('inner', 'backgroundColor') === CLEAR);

  check('each result is a glass card', await has('one', 'gt-card') && await has('two', 'gt-card') && (await style('one', 'backdropFilter')).includes('blur'));
  check('grouped results get a card each, not one for the group', !await has('group', 'gt-card') && await has('g1', 'gt-card') && await has('g2', 'gt-card'));
  check('a result holding a pinned part gets no card', !await has('pinned', 'gt-card'));

  check('wide strips in the page color are see-through', await style('strip', 'backgroundColor') === CLEAR);
  check('small buttons keep their color', await style('small', 'backgroundColor') === BG);
  check('pop-ups stay solid', await style('menu', 'backgroundColor') === BG);

  check('the Show more fade loses its color', await style('fade', 'backgroundImage') === 'none');
  check('the text under it fades out instead', (await style('text', 'maskImage')).includes('gradient'));
  check('the Show more button stays', await style('more', 'maskImage') === 'none');
  check('the AI Overview glow is cut to a rim', await has('glow', 'gt-rim'));

  await evalIn(g, `document.getElementById('rso').insertAdjacentHTML('beforeend', ${JSON.stringify(result('late'))}); 1`);
  check('a result that arrives late gets a card', await until(g, `document.getElementById('late').classList.contains('gt-card')`, 2000));

  const clear = `document.documentElement.classList.contains('gt-clearglass')`;
  await evalIn(sid, `S.clearGlass = true; applyLook(); 1`);
  await until(g, clear, 2000);
  check('Clear takes the blur off', await style('one', 'backdropFilter') === 'none' && await style('box', 'backdropFilter') === 'none');

  await evalIn(g, `document.getElementById('list').style.display = 'block'; document.querySelector('textarea').dispatchEvent(new Event('input', { bubbles: true })); 1`);
  check('suggestions open', await until(g, `document.documentElement.classList.contains('gt-open')`, 2000));
  const alpha = Number((await style('box', 'backgroundColor')).match(/[/,] *([\d.]+)\)$/)?.[1] ?? 1);
  check('the box is nearly solid behind suggestions, with Clear on too', alpha > 0.9, String(alpha));
  await evalIn(g, `document.getElementById('list').style.display = 'none'; document.querySelector('textarea').dispatchEvent(new Event('input', { bubbles: true })); 1`);
  check('suggestions close', await until(g, `!document.documentElement.classList.contains('gt-open')`, 2000));

  await c.send('Page.bringToFront', {}, g);
  await evalIn(g, `scrollTo(0, 400); 1`);
  check('the header is frosted once results scroll under it', await until(g, `document.getElementById('top').classList.contains('gt-header')`, 2000));
  await evalIn(g, `scrollTo(0, 0); 1`);
  check('and plain back at the top', await until(g, `!document.getElementById('top').classList.contains('gt-header')`, 2000));

  const ai = await google('?udm=50');
  await sleep(500);
  check('AI Mode gets no cards', await evalIn(ai, `!document.querySelector('.gt-card')`));
} catch (e) {
  check('run', false, e.message);
}
c.done();
