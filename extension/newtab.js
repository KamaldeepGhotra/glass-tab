// Layered wave wallpapers: each band is one tone. Tones go from the bottom-left band
// to the top-right band, so the last tone sits next to the toolbar and is the base color.
function waves(name, tones) {
  return { name, tones, base: tones[tones.length - 1], c: [tones[1], tones[2], tones[3]] };
}
// Dunes are waves laid flat: sand bands, darkest at the bottom, the sky color at the top.
const dunes = (name, tones) => ({ ...waves(name, tones), scene: 'dunes' });
// Silk and Northern lights are drawn from a background color and three colors, like the
// glow wallpapers (so the same color picker works); Lava is a glow wallpaper that moves more.
const scene = (name, kind, base, c) => ({ name, scene: kind, base, c });

// Curated presets per mode, so every wallpaper blends into the toolbar.
const PRESETS = {
  ink:      waves('Ink',    ['#6c6c72', '#57575c', '#45454a', '#36363a', '#29292c', '#1e1e20', '#141415']),
  tide:     waves('Tide',   ['#4b7bb0', '#3d6797', '#30547d', '#244264', '#19314c', '#112337', '#0b1726']),
  velvet:   waves('Velvet', ['#e0488a', '#c23a76', '#9f2d61', '#7c214c', '#5a1738', '#3a0f25', '#200815']),
  dunes:    dunes('Dunes',  ['#c07a4a', '#9a5a36', '#764227', '#55301d', '#3a2115', '#24150e', '#140c08']),
  silk:     scene('Silk', 'silk', '#0b0614', ['#ff5ea8', '#7a3cff', '#20d4c4']),
  lights:   scene('Northern lights', 'lights', '#030914', ['#3de6aa', '#8a6bff', '#2f8cff']),
  lava:     scene('Lava', 'lava', '#14051d', ['#ff4f7b', '#ff9a3c', '#9646ff']),
  lamp:     scene('Lava lamp', 'lamp', '#140726', ['#ff3d8b', '#3a1067', '#ffb3d1']),
  bokeh:    scene('Bokeh', 'bokeh', '#0a0710', ['#ffb347', '#ff5e8a', '#5ec8ff']),
  contours: scene('Contours', 'contours', '#071311', ['#1f9c80', '#52d1ae', '#d2f9e8']),
  orbit:    scene('Orbit', 'orbit', '#05060f', ['#ffb56b', '#8fa8ff', '#e6e9ff']),
  sky:      scene('Weather', 'sky', '#0b1a33', ['#ffd27a', '#ff9f5a', '#5aa9ff']),
  aurora:   { name: 'Aurora',   base: '#05080d', c: ['#12a4b8', '#6a30d8', '#1db87f'] },
  sunset:   { name: 'Sunset',   base: '#0e0707', c: ['#ff6a3d', '#c4195e', '#ffad42'] },
  neon:     { name: 'Neon',     base: '#07050f', c: ['#ff2e93', '#6200ff', '#00d9ff'] },
};
const LIGHT_PRESETS = {
  paper:   waves('Paper', ['#4a4a4a', '#6e6e6e', '#909090', '#b0b0b0', '#cbcbcb', '#e2e2e2', '#f6f6f6']),
  lake:    waves('Lake',  ['#3f5f7f', '#557593', '#6b8ba8', '#86a3bd', '#a1bad1', '#bccfe2', '#d9e5f1']),
  petal:   waves('Petal', ['#e97fab', '#ef96ba', '#f3acc9', '#f7c2d7', '#fad5e4', '#fce5ef', '#fef3f8']),
  dunes:   dunes('Dunes', ['#b9824b', '#cf9f66', '#dfbb88', '#ecd3ac', '#f3dfc0', '#f8ead6', '#fcf4ea']),
  silk:    scene('Silk', 'silk', '#f7f3fb', ['#ff8fbd', '#9d84ff', '#5fcfe0']),
  lights:  scene('Northern lights', 'lights', '#eef4fb', ['#2fc79a', '#8b78ff', '#4a9cff']),
  lava:    scene('Lava', 'lava', '#fdf0f3', ['#ff8fae', '#ffb877', '#b796ff']),
  lamp:    scene('Lava lamp', 'lamp', '#f6f1fc', ['#ff5f9e', '#d9c8f5', '#ffc6df']),
  bokeh:   scene('Bokeh', 'bokeh', '#fbf6f1', ['#ffb27a', '#ff8fb1', '#8cc8ff']),
  contours: scene('Contours', 'contours', '#f4f1e8', ['#6f9c86', '#b08968', '#55728f']),
  orbit:   scene('Orbit', 'orbit', '#f1f3fa', ['#ffb36b', '#7d8fe0', '#a99be8']),
  sky:     scene('Weather', 'sky', '#dceeff', ['#ffc95e', '#ffe7a8', '#8cc4ff']),
  mist:    { name: 'Mist',    base: '#edf1f9', c: ['#86aaff', '#c39bff', '#73d9e4'] },
  prism:   { name: 'Prism',   base: '#f4f2fb', c: ['#ff8ab5', '#78acff', '#8eeec4'] },
};
// Wallpapers that were retired, mapped to the closest current one. Dark and light keys
// never share a name, so one list covers both modes.
const RETIRED = {
  ember: 'sunset', dusk: 'neon', forest: 'aurora', dawn: 'prism', lilac: 'prism', sage: 'mist',
  midnight: 'aurora', rose: 'neon', lagoon: 'aurora', graphite: 'ink',
  blossom: 'petal', sorbet: 'prism', coast: 'mist', citrus: 'prism', pearl: 'paper',
};

// Layered wallpapers (waves, dunes, silk, northern lights) are drawn as SVG: a background
// color plus layers. Still, they're one picture; moving, each layer is its own picture
// that only slides (never redrawn), so motion is cheap for the GPU.
const isDark = (hex) => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11 < 110;
const svgOf = (defs, inner, wrap = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>`
  + (wrap ? `<g transform="${wrap}">${inner}</g>` : inner) + '</svg>';
// Each band casts a soft shadow on the one below it and has a faint light rim, like
// layered paper. Waves run diagonally; dunes lie flat, with longer, lazier swells.
function bandParts(tones, flat) {
  const n = tones.length, span = (flat ? 1000 : 1900) / n;
  // On dark wallpapers shadows need to be deeper and rims fainter to read the same.
  const dark = isDark(tones[n - 1]);
  const rim = dark ? '.09' : '.22', shade = dark ? '.6' : '.32';
  const layers = [];
  for (let i = 1; i < n; i++) {
    const y0 = flat ? 1080 - i * span : 1450 - i * span, ph = i * 1.7;
    const pts = [];
    for (let x = -800; x <= 2400; x += 12) {
      const y = flat
        ? y0 + 55 * Math.sin(x / 230 + ph) + 22 * Math.sin(x / 91 + ph * 2.3) + 8 * Math.sin(x / 37 + ph)
        : y0 + 90 * Math.sin(x / 110 + ph) + 30 * Math.sin(x / 47 + ph * 2.3);
      pts.push(`${x} ${y.toFixed(1)}`);
    }
    layers.push(`<path d="M-800 -900L${pts.join('L')}L2400 -900Z" fill="${tones[i]}" filter="url(#s)" stroke="rgba(255,255,255,${rim})" stroke-width="3"/>`);
  }
  const defs = `<filter id="s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="${flat ? 0 : -8}" dy="16" stdDeviation="16" flood-color="#000" flood-opacity="${shade}"/></filter>`;
  return { bg: tones[0], defs, layers, wrap: flat ? '' : 'rotate(30 800 500)' };
}
// Silk: wide ribbons that ripple across the page, each blending from one color to the next.
function silkParts(base, c) {
  const dark = isDark(base), pairs = [[0, 1], [1, 2], [2, 0], [0, 2]];
  const defs = pairs.map(([a, b], i) => `<linearGradient id="g${i}" x1="0" x2="1"><stop offset="0" stop-color="${c[a]}"/><stop offset="1" stop-color="${c[b]}"/></linearGradient>`).join('');
  const layers = pairs.map((_, i) => {
    const top = [], bot = [];
    for (let x = -500; x <= 2100; x += 20) {
      const y = 120 + i * 210 + 120 * Math.sin(x / 330 + i * 1.7) + 30 * Math.sin(x / 140 + i);
      top.push(`${x} ${y.toFixed(1)}`);
      bot.unshift(`${x} ${(y + 130 + 70 * Math.sin(x / 210 + i * 2.1)).toFixed(1)}`);
    }
    return `<path d="M${top.join('L')}L${bot.join('L')}Z" fill="url(#g${i})" opacity="${dark ? 0.8 : 0.7}"/>`;
  });
  return { bg: base, defs, layers, blend: dark ? 'screen' : 'multiply' };
}
// Northern lights: soft curtains of light, brightest along their wavy lower edge and
// fading upward, in three colors.
function lightsParts(base, c) {
  const dark = isDark(base);
  const defs = '<filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>'
    + c.map((col, i) => `<linearGradient id="l${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity="0"/><stop offset=".72" stop-color="${col}" stop-opacity="${dark ? 0.5 : 0.35}"/><stop offset=".93" stop-color="${col}" stop-opacity="${dark ? 0.95 : 0.7}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>`).join('');
  const layers = c.map((_, i) => {
    let rays = '';
    for (let x = -400; x <= 2000; x += 14) {
      const b = (Math.sin(x / 70 + i * 2) + Math.sin(x / 29 + i) + 2) / 4;
      const bottom = 560 + i * 80 + 120 * Math.sin(x / 260 + i * 1.3);
      const len = 300 + 280 * b;
      rays += `<rect x="${x}" y="${(bottom - len).toFixed(0)}" width="16" height="${len.toFixed(0)}" fill="url(#l${i})" opacity="${(0.35 + 0.65 * b).toFixed(2)}"/>`;
    }
    return `<g filter="url(#b)">${rays}</g>`;
  });
  return { bg: base, defs, layers, blend: dark ? 'screen' : 'multiply' };
}
// The same "random" numbers every time, so a wallpaper always looks the same.
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// Bokeh: out-of-focus lights at three depths. Far ones are small and nearly sharp, near
// ones big and soft, and each disc is a little brighter at its rim, like a real lens.
function bokehParts(base, c) {
  const dark = isDark(base);
  const defs = c.map((col, i) => `<radialGradient id="k${i}"><stop offset="0" stop-color="${col}" stop-opacity="${dark ? 0.32 : 0.28}"/><stop offset=".8" stop-color="${col}" stop-opacity="${dark ? 0.5 : 0.42}"/><stop offset=".95" stop-color="${col}" stop-opacity="${dark ? 0.85 : 0.65}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient>`).join('')
    + [2, 6, 13].map((d, i) => `<filter id="f${i}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`).join('');
  const layers = [0, 1, 2].map((i) => {
    let discs = '';
    for (let k = 0, n = [30, 17, 9][i]; k < n; k++) {
      const r = [24, 52, 105][i] * (0.6 + 0.8 * rnd(i * 97 + k * 3));
      const x = -250 + 2100 * rnd(i * 97 + k * 3 + 1), y = -200 + 1400 * rnd(i * 97 + k * 3 + 2);
      discs += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="url(#k${(i + k) % 3})"/>`;
    }
    return `<g filter="url(#f${i})">${discs}</g>`;
  });
  return { bg: base, defs, layers, blend: dark ? 'screen' : 'multiply' };
}
// Contours: a topographic map of a few hills, traced with marching squares. Low ground,
// middle and peaks each get a color, and every fifth line is drawn heavier, like a real map.
function contourParts(base, c) {
  const dark = isDark(base);
  const hills = [[330, 280, 250, 1], [1160, 660, 330, 0.95], [1320, 170, 190, 0.6], [480, 860, 220, 0.7], [820, 430, 150, 0.45]];
  const h = (x, y) => hills.reduce((s, [hx, hy, r, a]) => s + a * Math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (2 * r * r)), 0) + 0.06 * Math.sin(x / 170 + y / 240);
  const step = 13, x0 = -320, y0 = -260, nx = 173, ny = 119;
  const v = [];
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const z = h(x0 + i * step, y0 + j * step);
    v.push(z); lo = Math.min(lo, z); hi = Math.max(hi, z);
  }
  const L = 18, paths = [[], [], []], at = (i, j) => v[j * (nx + 1) + i];
  for (let l = 1; l <= L; l++) {
    const z = lo + (hi - lo) * l / (L + 1);
    let d = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = at(i, j), b = at(i + 1, j), cc = at(i + 1, j + 1), e = at(i, j + 1);
      const X = x0 + i * step, Y = y0 + j * step, pts = [];
      // Where the level crosses each edge of the cell: top, right, bottom, left.
      if ((a < z) !== (b < z)) pts.push([X + step * (z - a) / (b - a), Y]);
      if ((b < z) !== (cc < z)) pts.push([X + step, Y + step * (z - b) / (cc - b)]);
      if ((e < z) !== (cc < z)) pts.push([X + step * (z - e) / (cc - e), Y + step]);
      if ((a < z) !== (e < z)) pts.push([X, Y + step * (z - a) / (e - a)]);
      for (let k = 0; k + 1 < pts.length; k += 2) d += `M${pts[k][0].toFixed(0)} ${pts[k][1].toFixed(0)}L${pts[k + 1][0].toFixed(0)} ${pts[k + 1][1].toFixed(0)}`;
    }
    paths[Math.min(2, Math.floor((l - 1) * 3 / L))].push(`<path d="${d}" stroke-width="${l % 5 === 0 ? 2.6 : 1.2}"/>`);
  }
  const layers = paths.map((ps, i) => `<g fill="none" stroke="${c[i]}" stroke-linecap="round" stroke-opacity="${dark ? 0.9 : 0.8}">${ps.join('')}</g>`);
  return { bg: base, defs: '', layers };
}
// Orbit: a soft sun behind the clock, rings around it and a moon on each ring. The moons
// circle the sun when the wallpaper moves; the far stars turn slowly with the outer rings.
function orbitParts(base, c) {
  const dark = isDark(base);
  const defs = `<radialGradient id="sun"><stop offset="0" stop-color="${c[0]}" stop-opacity="${dark ? 0.55 : 0.5}"/><stop offset=".35" stop-color="${c[0]}" stop-opacity="${dark ? 0.18 : 0.16}"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></radialGradient>`
    + '<filter id="m" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter>';
  const rings = [[250, 360], [500, 640], [800, 990]];
  const layers = rings.map((rs, i) => {
    const col = c[i];
    let g = i === 0 ? '<circle cx="800" cy="500" r="560" fill="url(#sun)"/>' : '';
    if (i === 2) for (let k = 0; k < 160; k++) {
      const a = 2 * Math.PI * rnd(k * 5 + 400), r = 300 + 1200 * Math.sqrt(rnd(k * 5 + 401));
      g += `<circle cx="${(800 + r * Math.cos(a)).toFixed(0)}" cy="${(500 + r * Math.sin(a)).toFixed(0)}" r="${(0.8 + 1.6 * rnd(k * 5 + 402)).toFixed(1)}" fill="${dark ? '#fff' : col}" opacity="${(0.25 + 0.5 * rnd(k * 5 + 403)).toFixed(2)}"/>`;
    }
    rs.forEach((r, k) => {
      const a = 2 * Math.PI * rnd(i * 11 + k), x = (800 + r * Math.cos(a)).toFixed(0), y = (500 + r * Math.sin(a)).toFixed(0), mr = 7 + 6 * rnd(i * 11 + k + 5);
      g += `<circle cx="800" cy="500" r="${r}" fill="none" stroke="${col}" stroke-opacity="${dark ? 0.45 : 0.55}" stroke-width="${k ? 1 : 1.8}"/>`
        + `<circle cx="${x}" cy="${y}" r="${(mr * 2.4).toFixed(0)}" fill="${col}" opacity=".45" filter="url(#m)"/><circle cx="${x}" cy="${y}" r="${mr.toFixed(0)}" fill="${col}"/>`;
    });
    return g;
  });
  return { bg: base, defs, layers, blend: dark ? 'screen' : 'normal' };
}
// Weather: one wallpaper that shows the weather in the Weather widget's city (p.wx, see
// wxKind). Sun rays, a moon and stars, clouds, mist, rain, snow or a storm with lightning.
// Each layer says how it moves (moves): rain and snow fall forever, so their drops are
// drawn twice, a screen apart, and the layer slides down one screen and starts over.
function skyParts(p) {
  const dark = isDark(p.base), c = p.c, kind = p.wx || 'sun';
  let defs = '<filter id="b4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>'
    + '<filter id="b30" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>'
    + '<filter id="b60" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="60"/></filter>';
  const layers = [], moves = [];
  const add = (svg, move) => { layers.push(svg); moves.push(move); };
  const R = (i) => rnd(i + 900);
  // A cloud: a cluster of soft ellipses.
  const cloud = (cx, cy, w, fill, op, seed) => {
    let g = '';
    for (let k = 0; k < 6; k++) {
      const x = cx + (R(seed + k) - 0.5) * w, y = cy + (R(seed + k + 20) - 0.5) * w * 0.18, r = w * (0.22 + 0.18 * R(seed + k + 40));
      g += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${r.toFixed(0)}" ry="${(r * 0.55).toFixed(0)}" fill="${fill}" opacity="${op}"/>`;
    }
    return g;
  };
  const clouds = (n, y0, y1, w, fill, op, seed, blur = 'b30') => {
    let g = '';
    for (let k = 0; k < n; k++) g += cloud(-300 + 2200 * R(seed + k * 7), y0 + (y1 - y0) * R(seed + k * 7 + 1), w * (0.7 + 0.6 * R(seed + k * 7 + 2)), fill, op, seed + k * 13);
    return `<g filter="url(#${blur})">${g}</g>`;
  };
  // Drops or flakes in one screen-high band, drawn twice so the fall can loop: the copy
  // sits one fall-length back (up a screen, and across by the slant), so when the layer
  // jumps back to the start, each copy is exactly where its drop just was.
  const fall = (n, seed, one, slant = 0) => {
    let g = '';
    for (let k = 0; k < n; k++) {
      const x = -400 + 2400 * R(seed + k * 3), y = 1000 * R(seed + k * 3 + 1);
      g += one(x, y, R(seed + k * 3 + 2)) + one(x + slant * 1000, y - 1000, R(seed + k * 3 + 2));
    }
    return g;
  };
  const rain = (heavy) => [[0, 90, 1.2, 0.35, 700], [1, 70, 1.8, 0.5, 950], [2, 40, 2.6, 0.65, 1250]].forEach(([i, n, w, op, speed]) => {
    add(`<g stroke="${dark ? '#9fb3c8' : '#6f8296'}" stroke-width="${w}" stroke-linecap="round" opacity="${op}">${fall(Math.round(n * (heavy ? 1.5 : 1)), 300 + i * 500, (x, y, r) => {
      const len = 30 + 40 * r;
      return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - len * 0.14).toFixed(1)}" y2="${(y + len).toFixed(1)}"/>`;
    }, 0.14)}</g>`, { fall: speed, slant: 0.14 });
  });
  const sunGlow = (x, y) => {
    defs += `<radialGradient id="sg"><stop offset="0" stop-color="${c[0]}" stop-opacity="${dark ? 0.9 : 1}"/><stop offset=".12" stop-color="${c[0]}" stop-opacity="${dark ? 0.55 : 0.75}"/><stop offset=".45" stop-color="${c[1]}" stop-opacity="${dark ? 0.18 : 0.3}"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></radialGradient>`
      + `<linearGradient id="ray" x1="0" x2="1"><stop offset="0" stop-color="${c[0]}" stop-opacity="${dark ? 0.32 : 0.5}"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></linearGradient>`;
    let rays = '';
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * 360 + 10 * R(k), w = 3 + 5 * R(k + 30);
      rays += `<path d="M0 0L1700 ${-w * 9}L1700 ${w * 9}Z" fill="url(#ray)" transform="translate(${x} ${y}) rotate(${a.toFixed(1)})" opacity="${(0.4 + 0.6 * R(k + 60)).toFixed(2)}"/>`;
    }
    add(`<circle cx="${x}" cy="${y}" r="900" fill="url(#sg)"/><circle cx="${x}" cy="${y}" r="58" fill="${c[0]}" opacity="${dark ? 0.85 : 0.95}"/>`, { pulse: 9 });
    add(`<g filter="url(#b4)">${rays}</g>`, { spin: 140, at: [x, y] });
  };
  const nightSky = () => {
    let stars = '';
    for (let k = 0; k < 220; k++) stars += `<circle cx="${(-300 + 2200 * R(k * 3)).toFixed(0)}" cy="${(-200 + 1400 * R(k * 3 + 1)).toFixed(0)}" r="${(0.6 + 1.8 * R(k * 3 + 2) ** 3).toFixed(1)}" fill="${c[0]}" opacity="${(0.3 + 0.6 * R(k * 3 + 5)).toFixed(2)}"/>`;
    // A crescent: the moon's disc with a second disc cut out of it (a mask, which works
    // under the screen blend where a dark shadow wouldn't).
    defs += `<radialGradient id="mg"><stop offset="0" stop-color="${c[1]}" stop-opacity=".45"/><stop offset="1" stop-color="${c[1]}" stop-opacity="0"/></radialGradient>`
      + '<mask id="cm"><rect x="1100" y="100" width="320" height="320" fill="#fff"/><circle cx="1290" cy="238" r="58" fill="#000"/></mask>';
    add(stars, { twinkle: 5 });
    add(`<circle cx="1260" cy="260" r="260" fill="url(#mg)"/><circle cx="1260" cy="260" r="62" fill="${c[0]}" mask="url(#cm)"/>`, { drift: 1, sec: 120 });
  };
  if (kind === 'sun' || kind === 'partly') {
    sunGlow(1250, 220);
    if (kind === 'partly') add(clouds(5, 150, 520, 520, dark ? c[2] : '#ffffff', dark ? 0.35 : 0.85, 50), { drift: 6, sec: 90 });
  } else if (kind === 'night' || kind === 'night-partly') {
    nightSky();
    if (kind === 'night-partly') add(clouds(5, 150, 520, 520, c[2], 0.35, 50), { drift: 6, sec: 90 });
  } else if (kind === 'cloudy') {
    add(clouds(6, -100, 300, 700, c[2], dark ? 0.8 : 0.9, 10, 'b60'), { drift: 4, sec: 120 });
    add(clouds(6, 250, 650, 560, c[0], dark ? 0.5 : 0.9, 30), { drift: 7, sec: 90 });
    add(clouds(5, 600, 1000, 480, c[1], dark ? 0.6 : 0.9, 70), { drift: 10, sec: 70 });
  } else if (kind === 'fog') {
    // Uneven wisps of mist (a plain band would look the same however far it slid).
    [0, 1, 2, 3].forEach((i) => {
      let g = '';
      for (let k = 0; k < 7; k++) {
        const x = -500 + 2600 * R(i * 40 + k), y = 80 + i * 240 + 60 * (R(i * 40 + k + 10) - 0.5);
        g += `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${(220 + 380 * R(i * 40 + k + 20)).toFixed(0)}" ry="${(45 + 45 * R(i * 40 + k + 30)).toFixed(0)}" fill="${dark ? c[i % 3] : c[1 + (i % 2)]}" opacity="${((dark ? 0.3 : 0.75) * (0.6 + 0.4 * R(i * 40 + k + 50))).toFixed(2)}"/>`;
      }
      add(`<g filter="url(#b30)">${g}</g>`, { drift: 6 + i * 2, sec: 50 + i * 12, bob: 1 });
    });
  } else if (kind === 'rain' || kind === 'storm') {
    add(clouds(7, -150, 250, 700, c[1], dark ? 0.9 : 0.85, 10, 'b60'), { drift: 4, sec: 100 });
    rain(kind === 'storm');
    if (kind === 'storm') {
      const bolt = [[1100, 120]];
      for (let k = 1; k < 9; k++) bolt.push([bolt[k - 1][0] + (R(k + 200) - 0.55) * 90, 120 + k * 85]);
      add(`<rect x="-800" y="-900" width="3200" height="2800" fill="#dfe6ff" opacity="${dark ? 0.16 : 0.45}"/>`
        + `<polyline points="${bolt.map((q) => q.map((v) => v.toFixed(0)).join(',')).join(' ')}" fill="none" stroke="#dfe6ff" stroke-width="5" stroke-linejoin="round" filter="url(#b4)"/>`
        + `<polyline points="${bolt.map((q) => q.map((v) => v.toFixed(0)).join(',')).join(' ')}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`, { flash: 9 });
    }
  } else if (kind === 'snow') {
    add(clouds(6, -150, 220, 700, c[1], dark ? 0.7 : 0.8, 10, 'b60'), { drift: 4, sec: 110 });
    [[0, 140, 2, 60], [1, 80, 3.5, 95], [2, 35, 6, 140]].forEach(([i, n, r, speed]) => {
      add(`<g fill="${c[0]}" opacity="${0.55 + i * 0.15}"${i === 2 ? ' filter="url(#b4)"' : ''}>${fall(n, 700 + i * 500, (x, y, q) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * (0.6 + 0.8 * q)).toFixed(1)}"/>`)}</g>`, { fall: speed, sway: 2 + i });
    });
  }
  return { bg: p.base, defs, layers, moves, blend: dark ? 'screen' : 'normal' };
}
const SCENES = { silk: silkParts, lights: lightsParts, bokeh: bokehParts, contours: contourParts, orbit: orbitParts, sky: skyParts };
function sceneParts(p) {
  if (p.tones) return bandParts(p.tones, p.scene === 'dunes');
  if (p.scene === 'sky') return skyParts(p);
  return SCENES[p.scene]?.(p.base, p.c) || null; // glow wallpapers (and Lava) are the blurred blobs
}
const layered = (p) => !!(p.tones || SCENES[p.scene]);
// The still picture, as an SVG data URL (also Glass Google's background and the swatch).
const waveCache = {};
function waveURL(p) {
  const key = JSON.stringify([p.tones, p.scene, p.base, p.c, p.wx]);
  if (waveCache[key]) return waveCache[key];
  // Dragging a color picker makes a new picture per step; keep only recent ones.
  const keys = Object.keys(waveCache);
  if (keys.length > 12) delete waveCache[keys[0]];
  const { bg, defs, wrap, blend, moves, layers: all } = sceneParts(p);
  // A lightning flash only shows while moving.
  const layers = all.filter((_, i) => !moves?.[i]?.flash);
  const inner = `<rect x="-800" y="-900" width="3200" height="2800" fill="${bg}"/>`
    + (blend ? `<g style="mix-blend-mode:${blend}">${layers.join('')}</g>` : layers.join(''));
  return (waveCache[key] = `url("data:image/svg+xml,${encodeURIComponent(svgOf(defs, inner, wrap))}")`);
}
// Lava lamp, seen from inside the glass: liquid glowing from the bulb at the bottom, and
// glossy blobs of wax that rise, stretch a little while they move, sink back and rest in a
// pool on the bottom. Each pixel adds up how close it is to every blob (a "metaball"
// field, made so it stays smooth at each blob's middle); where the sum passes 1 it's wax. The slope of that field gives each blob a
// rounded surface, so it can be lit from the bulb below and catch a shine near the top.
// Colors: background = liquid at the top, c[0] = wax, c[1] = liquid glow at the bottom,
// c[2] = the wax where the light hits it.
const LAMP_BLOBS = [ // x (0 to 1), size, seconds to rise and sink, start
  [0.17, 0.095, 34, 0], [0.31, 0.12, 46, 2.1], [0.46, 0.085, 29, 4.2], [0.58, 0.11, 52, 1.3],
  [0.7, 0.09, 38, 3.4], [0.84, 0.105, 43, 5.1], [0.39, 0.07, 25, 0.7], [0.91, 0.075, 31, 2.8],
];
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Where each blob is at time t: [x, y, half width, half height], with x running 0 to the
// window's width/height ratio and y 0 (top) to 1 (bottom).
function lampBlobs(aspect, t) {
  const blobs = LAMP_BLOBS.map(([x, r, sec, start]) => {
    const a = 2 * Math.PI * t / sec + start;
    const stretch = 1 + 0.45 * Math.abs(Math.cos(a)); // fastest mid-way, so tallest there
    return [x * aspect + 0.03 * Math.sin(a * 1.7 + start), 0.5 - 0.44 * Math.sin(a), r / Math.sqrt(stretch), r * stretch];
  });
  // The pool resting on the bottom, gently swelling.
  blobs.push([0.5 * aspect, 1.14 + 0.02 * Math.sin(t / 9), 0.8 * aspect, 0.2]);
  return blobs;
}
// One pixel's color, shared by the graphics card version (as GLSL) and the fallback (as JS)
// so both look the same. f: the field; gx, gy: its slope; px: one pixel in field units.
const LAMP_SHADER = `precision highp float;
uniform vec2 res; uniform vec4 blobs[9]; uniform vec3 top, wax, glow, hot; uniform float dark;
void main() {
  float ny = 1.0 - gl_FragCoord.y / res.y, nx = gl_FragCoord.x / res.y;
  float f = 0.0; vec2 g = vec2(0.0);
  for (int i = 0; i < 9; i++) {
    vec2 d = vec2((nx - blobs[i].x) / blobs[i].z, (ny - blobs[i].y) / blobs[i].w);
    float q = 1.3 / (dot(d, d) + 0.3);
    f += q; g -= 2.0 * q * q / 1.3 * vec2(d.x / blobs[i].z, d.y / blobs[i].w);
  }
  // Liquid: dark at the top, glowing toward the bulb, warmed near the wax.
  vec3 liquid = mix(top, glow, pow(ny, 1.6));
  liquid = mix(liquid, wax, min(0.45, f * 0.08) * mix(0.55, 1.0, dark));
  // Wax: a rounded surface lit from below, darker at its rim, with a shine up and to the left.
  // Shade it as a ball: turn the field back into a sphere's height (1 at the middle, 0 at
  // the edge) and use that height's slope, so the middle faces you and the edge turns away.
  float h = sqrt(max(1.3 - 1.3 / max(f, 1.0), 0.0025));
  vec3 n = normalize(vec3(-0.065 * g / (max(f, 1.0) * max(f, 1.0) * h), 1.0));
  float lit = clamp(dot(n, normalize(vec3(0.0, 0.75, 0.66))), 0.0, 1.0);
  float shine = pow(clamp(dot(n, normalize(vec3(-0.45, -0.55, 0.7))), 0.0, 1.0), 28.0);
  vec3 w = mix(wax, hot, lit * 0.7) * (0.72 + 0.36 * lit);
  w = mix(w * 0.8, w, smoothstep(1.0, 1.8, f)) + shine * 0.5;
  // A crisp edge: about one screen pixel wide, however big the blob.
  float e = max(length(g) / res.y, 0.002);
  float inside = smoothstep(1.0 - e, 1.0 + e, f);
  // A whisper of noise hides the steps in very gentle gradients (banding).
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(mix(liquid, w, inside) + noise, 1.0);
}`;
// The graphics card draws it at the screen's full sharpness. Returns null where WebGL
// isn't available.
function lampGL(cv, keep = false) {
  const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: keep });
  if (!gl) return null;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, LAMP_SHADER));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  return (p, t) => {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(u('res'), cv.width, cv.height);
    gl.uniform4fv(u('blobs'), lampBlobs(cv.width / cv.height, t).flat());
    [['top', p.base], ['wax', p.c[0]], ['glow', p.c[1]], ['hot', p.c[2]]].forEach(([n, hex]) => gl.uniform3fv(u(n), hexToRgb(hex).map((v) => v / 255)));
    gl.uniform1f(u('dark'), isDark(p.base) ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
// Without WebGL: the same picture worked out pixel by pixel on a small canvas the page
// stretches to full size (softer, but cheap).
function drawLamp(cv, p, t) {
  const W = cv.width, H = cv.height, aspect = W / H;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), px = img.data;
  const [top, wax, glow, hot] = [p.base, ...p.c].map(hexToRgb), dark = isDark(p.base);
  const blobs = lampBlobs(aspect, t);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const L1 = [0, 0.75, 0.66].map((v, _, a) => v / Math.hypot(...a)), L2 = [-0.45, -0.55, 0.7].map((v, _, a) => v / Math.hypot(...a));
  for (let j = 0, o = 0; j < H; j++) {
    const ny = j / H;
    for (let i = 0; i < W; i++, o += 4) {
      const nx = i / H;
      let f = 0, gx = 0, gy = 0;
      for (const [bx, by, rx, ry] of blobs) {
        const dx = (nx - bx) / rx, dy = (ny - by) / ry, q = 1.3 / (dx * dx + dy * dy + 0.3);
        f += q; gx -= 2 * q * q / 1.3 * dx / rx; gy -= 2 * q * q / 1.3 * dy / ry;
      }
      let liquid = mix(top, glow, ny ** 1.6);
      liquid = mix(liquid, wax, Math.min(0.45, f * 0.08) * (dark ? 1 : 0.55));
      const ff = Math.max(f, 1), hh = Math.sqrt(Math.max(1.3 - 1.3 / ff, 0.0025)), k = 0.065 / (ff * ff * hh);
      const nl = Math.hypot(gx * k, gy * k, 1), n = [-gx * k / nl, -gy * k / nl, 1 / nl];
      const dot = (a, b) => Math.max(0, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
      const lit = dot(n, L1), shine = dot(n, L2) ** 28;
      let w = mix(wax, hot, lit * 0.7).map((v) => v * (0.72 + 0.36 * lit));
      const rim = Math.min(1, Math.max(0, (f - 1) / 0.8));
      w = w.map((v) => v * (0.8 + 0.2 * rim) + shine * 0.5 * 255);
      const inside = Math.min(1, Math.max(0, (f - 0.9) / 0.2));
      const c = mix(liquid, w, inside);
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2]; px[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
let lampOn = null, lampDraw;
// On the graphics card the canvas matches the screen's pixels (up to about 8 million, so a
// 5K display stays fast); without it, about 320 pixels across.
function sizeLamp() {
  const cv = $('#lamp');
  if (lampDraw === undefined) { lampDraw = lampGL(cv); cv.addEventListener('webglcontextlost', lampLost, { once: true }); }
  let w = 320, h = Math.max(120, Math.round(w * innerHeight / innerWidth));
  if (lampDraw) {
    const k = Math.min(devicePixelRatio || 1, Math.sqrt(8e6 / (innerWidth * innerHeight)));
    w = Math.round(innerWidth * k); h = Math.round(innerHeight * k);
  }
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
// Chrome keeps only so many graphics contexts. With many new tabs open the oldest lose
// theirs and the lamp would go blank, so swap in a plain canvas drawn without the graphics card.
function lampLost() {
  const old = $('#lamp'), cv = old.cloneNode(false);
  old.replaceWith(cv);
  lampDraw = null;
  if (lampOn) { sizeLamp(); paintLamp(motionClock); }
}
// Checks the size every frame too: moving the window to a sharper screen sends no resize.
const paintLamp = (t) => { sizeLamp(); return lampDraw ? lampDraw(lampOn, t) : drawLamp($('#lamp'), lampOn, t); };
// A still picture of the lamp, for the swatch and Glass Google's background.
const lampCache = {};
function lampURL(p) {
  const key = JSON.stringify([p.base, p.c]);
  if (lampCache[key]) return lampCache[key];
  const keys = Object.keys(lampCache);
  if (keys.length > 8) delete lampCache[keys[0]];
  const cv = document.createElement('canvas');
  cv.width = 1280; cv.height = 800;
  const draw = lampGL(cv, true);
  if (draw) draw(p, 17);
  else { cv.width = 480; cv.height = 300; drawLamp(cv, p, 17); }
  const url = `url("${cv.toDataURL('image/jpeg', 0.9)}")`;
  // Chrome only keeps a few graphics contexts alive at once: hand this one back.
  cv.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  return (lampCache[key] = url);
}
function showLamp(p) {
  lampOn = p.scene === 'lamp' ? p : null;
  $('#lamp').hidden = !lampOn;
  if (lampOn) { sizeLamp(); paintLamp(motionClock); }
}
addEventListener('resize', () => { if (lampOn) { sizeLamp(); paintLamp(motionClock); } });

// The Weather wallpaper's sky, drawn on the graphics card from layered noise: a real-looking
// sky over the whole page, with no drawn shapes. A clear day is a deep blue with warm light
// from the top right (no sun disc) and a scattering of clouds that bunch up toward the
// horizon, lit from the sun's side; partly cloudy has more of them. Overcast, rain, storms, fog and snow are big
// soft masses of cloud with little detail, so they stay quiet behind the clock. Rain falls as
// faint fine streaks; in a storm, lightning lights the clouds from inside. Snow falls at
// depths: fine and far, nearer, and a few big flakes out of focus close by, thicker in
// gusts. A clear night is indigo, with moonlight (no moon), stars and a faint band of the galaxy.
// kind: 0 clear, 1 partly cloudy, 2 cloudy, 3 fog, 4 rain, 5 snow, 6 storm (see SKY_KIND).
// light: light mode's paler sky (and lighter storms, under dark text).
const SKY_SHADER = `precision highp float;
uniform vec2 res; uniform float time, kind, night, light, flash;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v;
}
// Fewer layers of detail: soft shapes.
float soft(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 3; i++) { v += a * noise(p); p = m * p; a *= 0.5; }
  return v / 0.875;
}
float is(float k) { return 1.0 - step(0.5, abs(kind - k)); }
// Fine rain streaks, at most one per cell of a grid that slides down at a slight slant.
float streaks(vec2 uv, float sc, float speed, float seed, float some) {
  vec2 p = vec2(uv.x + uv.y * 0.12, uv.y) * vec2(sc, sc * 0.08);
  p.y += time * speed;
  vec2 id = floor(p), f = fract(p);
  float cx = 0.2 + 0.6 * hash(id + seed + 4.1), len = 0.35 + 0.4 * hash(id + seed + 7.7);
  float y0 = hash(id + seed + 2.3) * (1.0 - len);
  float line = 1.0 - smoothstep(0.0, 0.06, abs(f.x - cx));
  float along = smoothstep(y0, y0 + 0.1, f.y) * (1.0 - smoothstep(y0 + len - 0.1, y0 + len, f.y));
  return line * along * step(1.0 - some, hash(id + seed));
}
// Snowflakes: soft dots, drawn out a little by the fall, each swaying its own way. They sit
// anywhere in their cell, every column falls at its own pace and each layer leans at its own
// angle, so no rows or columns show. A flake can reach past its cell, so the nearest four are drawn.
// r: size; some: the share of cells with a flake.
float flakes(vec2 uv, float scale, float speed, float seed, float r, float some) {
  float a = 0.14 + 0.2 * sin(seed * 2.4), sum = 0.0;
  vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * uv * scale;
  float first = floor(p.x - 0.5);
  for (int i = 0; i < 2; i++) {
    float x = first + float(i), pace = hash(vec2(x, seed));
    float y = p.y + time * speed * scale * (0.7 + 0.6 * pace) + pace * 57.0, row = floor(y - 0.5);
    for (int j = 0; j < 2; j++) {
      vec2 id = vec2(x, row + float(j));
      if (hash(id + seed + 12.8) > some) continue;
      float hx = hash(id + seed), hy = hash(id + seed + 3.1), hz = hash(id + seed + 6.7);
      vec2 d = vec2(p.x, y) - id - vec2(hx, hy);
      d.x -= 0.12 * sin(time * (0.4 + 0.8 * hz) + hy * 6.28);
      d.y /= 1.45;
      float rr = r * (0.6 + 0.7 * hz * hz); // mostly small, a few big
      sum += exp(-dot(d, d) / (rr * rr)) * (0.35 + 0.65 * hash(id + seed + 9.4));
    }
  }
  return sum;
}
void main() {
  vec2 uv = gl_FragCoord.xy / res.y;
  float asp = res.x / res.y, v = uv.y;
  float clear = is(0.0), partly = is(1.0), fog = is(3.0), rain = is(4.0), snow = is(5.0), storm = is(6.0);
  float ov = 1.0 - clear - partly * 0.6; // how overcast
  float heavy = (rain * 0.8 + storm * 1.25 + snow * 0.15) * mix(1.0, 0.45, light); // how dark the cloud
  // The sky: zenith to horizon, for a clear or overcast day or night.
  vec3 zD = mix(vec3(0.13, 0.33, 0.68), vec3(0.20, 0.40, 0.78), light), hD = mix(vec3(0.55, 0.70, 0.86), vec3(0.78, 0.87, 0.95), light);
  vec3 zN = vec3(0.01, 0.016, 0.05), hN = vec3(0.07, 0.085, 0.19);
  vec3 zO = mix(vec3(0.33, 0.36, 0.41), vec3(0.62, 0.65, 0.70), light), hO = mix(vec3(0.50, 0.53, 0.57), vec3(0.80, 0.82, 0.85), light);
  zO *= 1.0 - heavy * 0.55; hO *= 1.0 - heavy * 0.45;
  // Snow skies are a cool blue-gray (only a touch in light mode).
  zO = mix(zO, zO * vec3(0.86, 0.95, 1.18), snow * (1.0 - light * 0.6));
  hO = mix(hO, hO * vec3(0.9, 0.97, 1.12), snow * (1.0 - light * 0.6));
  vec3 zON = vec3(0.035, 0.04, 0.05), hON = vec3(0.07, 0.075, 0.09);
  vec3 zen = mix(mix(zD, zO, ov), mix(zN, zON, ov), night), hor = mix(mix(hD, hO, ov), mix(hN, hON, ov), night);
  if (light < 0.5 && night < 0.5) { zen *= 0.62; hor *= 0.72; } // dark mode: a deeper sky
  vec3 col = mix(hor, zen, pow(smoothstep(0.0, 1.0, v), 0.7));

  vec2 sp = vec2(asp * 0.78, 0.80); // where the light comes from, up and to the right
  float d = length(uv - sp);
  // Clear nights: soft drifting indigo and violet, many faint stars and a few bright ones, and
  // a faint band of the galaxy. Sized to the screen (k), so they look the same on any display.
  float k = res.y / 1000.0;
  vec2 g = floor(gl_FragCoord.xy / (1.5 * k));
  float star = smoothstep(0.992, 1.0, hash(g)) * 0.5 * hash(g + 3.3);
  vec2 cl = gl_FragCoord.xy / (38.0 * k), cid = floor(cl);
  vec2 cf = (fract(cl) - 0.5 - (vec2(hash(cid + 1.3), hash(cid + 2.9)) - 0.5) * 0.6) * 38.0;
  float dd = dot(cf, cf);
  star += step(0.85, hash(cid + 9.1)) * (exp(-dd / 1.4) * 0.95 + exp(-sqrt(dd) / 2.5) * 0.14) * (0.5 + 0.5 * hash(cid + 4.4)) * (0.8 + 0.2 * sin(time * 2.0 + hash(cid) * 40.0));
  float band = 1.6 * fbm(vec2(uv.x * 2.0 - v * 1.3, v * 2.0 + uv.x * 0.6) * 1.5) * smoothstep(0.5, 0.0, abs((uv.x - asp * 0.35) * 0.55 - (v - 0.5)));
  vec2 bp = vec2(uv.x / asp, v) * 1.4;
  vec2 bw = vec2(soft(bp + vec2(time * 0.01, 0.0)), soft(bp + vec2(4.0, time * 0.008))) - 0.5;
  col = mix(col, vec3(0.13, 0.09, 0.26), night * (clear + partly) * smoothstep(0.45, 0.85, soft(bp * 0.6 - bw + 7.0)) * 0.45);
  col += night * (clear + partly) * (star * vec3(0.9, 0.93, 1.0) + band * vec3(0.05, 0.06, 0.09)) * smoothstep(0.05, 0.35, v);
  if (night > 0.5) {
    // Moonlight, with no moon: cool light from up and to the right.
    float wide = exp(-length((uv - vec2(asp * 0.84, 0.98)) * vec2(0.7, 1.0)) * 2.2);
    col = mix(col, vec3(0.42, 0.47, 0.68), wide * 0.55 * (1.0 - ov * 0.6));
  } else {
    // The sun: warm light from up and to the right, with peach patches, and no disc.
    float wide = exp(-length((uv - vec2(asp * 0.84, 0.98)) * vec2(0.7, 1.0)) * 2.0);
    vec3 warm = mix(vec3(1.0, 0.78, 0.52), vec3(1.0, 0.9, 0.72), light), peach = mix(vec3(0.85, 0.52, 0.34), vec3(1.0, 0.8, 0.66), light);
    float patch = smoothstep(0.45, 0.8, fbm(vec2(uv.x / asp, v) * 1.4 + 7.0));
    float open = 1.0 - smoothstep(0.3, 0.5, ov);
    col = mix(col, peach, patch * wide * 0.45 * open);
    col = mix(col, warm, wide * 0.7 * open);
  }
  // Clouds on a plane overhead, so they bunch up toward the horizon. Overcast skies get big
  // soft masses with little detail; clear and partly cloudy skies get detailed clouds.
  float z = 1.0 / (v * 0.85 + 0.18);
  vec2 p = vec2((uv.x - asp * 0.5) * z, z * 1.6);
  float cover = clear * 0.56 + partly * 0.74 + is(2.0) * 0.88 + fog * 0.7 + rain * 0.92 + snow * 0.92 + storm * 0.97;
  float f, f2, dens, lit;
  vec2 q;
  vec2 toSun = vec2(0.03, 0.16); // a step toward the light, up and to the right
  if (ov > 0.5) {
    q = p * 0.55 + vec2(time * 0.015, 0.0);
    vec2 w = vec2(soft(q * 0.5 + 1.7), soft(q * 0.5 + 9.2)) - 0.5;
    f = soft(q + w * 0.7 + vec2(0.0, 2.0));
    f2 = soft(q + w * 0.7 + vec2(0.0, 2.0) + toSun);
    dens = smoothstep(1.0 - cover, 1.0 - cover + 0.85, f);
    lit = clamp(0.55 + (f - f2) * 3.0, 0.0, 1.0);
  } else {
    q = p * mix(1.3, 0.9, ov) + vec2(time * 0.02, 0.0);
    vec2 w = vec2(fbm(q * 0.6 + 1.7), fbm(q * 0.6 + 9.2)) - 0.5;
    f = fbm(q + w * 0.9 + vec2(0.0, 2.0));
    f2 = fbm(q + w * 0.9 + vec2(0.0, 2.0) + toSun);
    dens = smoothstep(1.0 - cover, 1.0 - cover + mix(0.22, 0.5, ov), f);
    lit = clamp(0.55 + (f - f2) * 5.0, 0.0, 1.0);
  }
  vec3 litC = mix(vec3(1.0, 0.97, 0.93), vec3(0.85, 0.87, 0.9), ov);
  vec3 shC = mix(vec3(0.58, 0.63, 0.72), vec3(0.42, 0.45, 0.5), ov) * (1.0 - heavy * 0.6);
  if (light < 0.5 && night < 0.5) { litC *= 0.78; shC *= 0.75; }
  shC *= mix(vec3(1.0), vec3(0.92, 0.9, 1.1), storm); litC *= mix(vec3(1.0), vec3(0.85, 0.84, 0.95), storm); // storms: a cool violet cast
  vec3 cc = mix(mix(shC, litC, lit), mix(mix(vec3(0.045, 0.05, 0.06), vec3(0.08, 0.09, 0.15), clear + partly), mix(vec3(0.24, 0.26, 0.32), vec3(0.3, 0.32, 0.42), clear + partly), lit), night);
  // Thin edges glow toward the light (a silver lining), and far clouds fade into the haze.
  cc += (1.0 - night) * (1.0 - ov) * vec3(1.0, 0.92, 0.8) * exp(-d * 5.0) * (1.0 - dens) * 0.9;
  cc = mix(cc, hor, pow(1.0 - v, 3.0) * 0.6);
  col = mix(col, cc, dens * 0.96);
  col += storm * flash * vec3(0.75, 0.8, 1.0) * dens * (0.4 + 0.8 * fbm(q * 2.0)) * smoothstep(0.9, 0.2, length(uv - vec2(asp * 0.35, 0.75)));
  // Mist near the ground; fog fills most of the sky.
  float mist = fbm(vec2(uv.x * 1.2 + time * 0.03, v * 4.0));
  float haze = (1.0 - smoothstep(0.0, mix(0.35, 0.9, fog), v)) * mix(0.25 + rain * 0.25, 0.85, fog) * (0.7 + 0.6 * mist);
  col = mix(col, hor * mix(1.0, 1.1, fog), clamp(haze, 0.0, 1.0));
  // Rain: fine streaks at three depths.
  float r = streaks(uv, 90.0, 1.6, 1.0, 0.35) * 0.18 + streaks(uv, 55.0, 1.9, 5.0, 0.3) * 0.25 + streaks(uv, 28.0, 2.4, 9.0, 0.22) * 0.3;
  col = mix(col, mix(hor, vec3(0.85, 0.9, 0.95), 0.5), (rain + storm) * r * 0.8);
  if (snow > 0.5) {
    // Snow clouds are flat and bright: soften what's behind, lighter toward the ground.
    col = mix(col, hor * mix(1.05, 1.02, light), 0.35 + 0.4 * (1.0 - smoothstep(0.0, 0.9, v)));
    // Gusts: thicker in some places than others, and that moves.
    float gust = 0.55 + 0.9 * soft(vec2(uv.x * 0.8 + time * 0.08, v * 0.8 + time * 0.12));
    float s = flakes(uv, 48.0, 0.035, 1.0, 0.11, 0.6) * 0.3 + flakes(uv, 30.0, 0.05, 2.0, 0.105, 0.55) * 0.42
      + flakes(uv, 18.0, 0.07, 3.0, 0.1, 0.5) * 0.5 + flakes(uv, 10.0, 0.1, 4.0, 0.085, 0.4) * 0.5
      + flakes(uv, 5.0, 0.15, 5.0, 0.08, 0.25) * 0.26;
    col = mix(col, mix(vec3(0.95), vec3(0.6, 0.62, 0.66), night), clamp(s * gust, 0.0, 1.0));
  }
  float n = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 128.0;
  gl_FragColor = vec4(col + n, 1.0);
}`;
const SKY_SHADERS = { sky: SKY_SHADER };
// Which graphics-card sky a weather gets: all of them now. Without the graphics card,
// skyParts draws the weather as SVG layers.
const SKY_GL = { sun: 'sky', night: 'sky', partly: 'sky', 'night-partly': 'sky', cloudy: 'sky', fog: 'sky', rain: 'sky', snow: 'sky', storm: 'sky' };
// Each weather's kind in SKY_SHADER (night is the night uniform).
const SKY_KIND = { sun: 0, night: 0, partly: 1, 'night-partly': 1, cloudy: 2, fog: 3, rain: 4, snow: 5, storm: 6 };
function skyGL(cv, shader, keep = false) {
  const gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: keep });
  if (!gl) return null;
  const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, SKY_SHADERS[shader]));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const u = (n) => gl.getUniformLocation(prog, n);
  return (p, t) => {
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(u('res'), cv.width, cv.height);
    gl.uniform1f(u('time'), t);
    gl.uniform1f(u('flash'), p.wx === 'storm' ? rainFlash(t) : 0);
    gl.uniform1f(u('kind'), SKY_KIND[p.wx] ?? 0);
    // Glass Google's light mode keeps a pale sky at night (see presetOf).
    gl.uniform1f(u('night'), p.night && !p.light ? 1 : 0);
    gl.uniform1f(u('light'), p.light ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
// A storm's lightning: a double flicker every nine seconds.
function rainFlash(t) {
  const s = t % 9;
  return s < 0.08 ? 1 : s > 0.2 && s < 0.32 ? 0.7 : 0;
}
// Whether this computer can draw each sky (checked once). Without it, the SVG version shows.
const skyOK = {};
function skySupported(shader) {
  if (skyOK[shader] === undefined) {
    const cv = document.createElement('canvas');
    skyOK[shader] = !!skyGL(cv, shader);
    cv.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return skyOK[shader];
}
const skyShader = (p) => (p.scene === 'sky' && SKY_GL[p.wx] && skySupported(SKY_GL[p.wx]) ? SKY_GL[p.wx] : null);
let skyOn = null, skyDraws = null; // the preset shown on the canvas; its draw function per shader
// The canvas matches the screen's pixels up to about 4 million (the sky is soft anyway).
function sizeSky() {
  const cv = $('#skyCanvas');
  if (!skyDraws) { skyDraws = {}; cv.addEventListener('webglcontextlost', skyLost, { once: true }); }
  const k = Math.min(devicePixelRatio || 1, Math.sqrt(4e6 / (innerWidth * innerHeight)));
  const w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
}
const skyDraw = (shader) => (shader in skyDraws ? skyDraws[shader] : (skyDraws[shader] = skyGL($('#skyCanvas'), shader)));
// Too many graphics contexts (many new tabs): start again on a fresh canvas; failing that,
// the still picture underneath stays.
function skyLost() {
  const old = $('#skyCanvas');
  old.replaceWith(old.cloneNode(false));
  skyDraws = null;
  if (skyOn) showSky(skyOn);
}
function paintSky(t) {
  sizeSky();
  skyDraw(skyShader(skyOn))?.(skyOn, t);
}
// A still picture, for the swatch, the moment before the canvas draws, and Glass Google.
const skyCache = {};
function skyURL(p) {
  const key = JSON.stringify([p.base, p.c, p.wx, p.night, p.light]);
  if (skyCache[key]) return skyCache[key];
  const cv = document.createElement('canvas');
  cv.width = 1280; cv.height = 800;
  const draw = skyGL(cv, skyShader(p), true);
  if (!draw) return 'none';
  draw(p, 37); // a moment between lightning flashes
  const url = `url("${cv.toDataURL('image/jpeg', 0.9)}")`;
  cv.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext();
  return (skyCache[key] = url);
}
function showSky(p) {
  skyOn = skyShader(p) ? p : null;
  if (skyOn) sizeSky();
  const draw = skyOn && skyDraw(skyShader(skyOn));
  $('#skyCanvas').hidden = !draw;
  if (draw) draw(skyOn, motionClock);
}
addEventListener('resize', () => { if (skyOn) paintSky(motionClock); });

// Moving: each layer is its own picture that stepMotion slides at its own pace.
let waveKey = '', sceneKind = '', lava = false, sceneMoves = [];
function drawWaves(p) {
  const key = p ? JSON.stringify([p.tones, p.scene, p.base, p.c, p.wx]) : '';
  if (key === waveKey) return;
  waveKey = key;
  sceneKind = p ? p.scene || 'waves' : '';
  if (!p) { $('#waves').replaceChildren(); return; }
  const { bg, defs, layers, wrap, blend, moves } = sceneParts(p);
  sceneMoves = moves || [];
  $('#waves').innerHTML = layers.map((l) => svgOf(defs, l, wrap)).join('');
  $('#waves').querySelectorAll('svg').forEach((el, i) => { if (sceneMoves[i]?.flash) el.style.opacity = '0'; });
  $('#waves').style.background = bg;
  $('#waves').style.setProperty('--layer-blend', blend || 'normal');
  $('#waves').dataset.scene = sceneKind;
}

// System fonts only, so nothing is downloaded. Mac fonts first, Windows fallbacks after.
const SYSTEM = '"SF Pro Display", -apple-system, "Segoe UI", system-ui, sans-serif';
// "variable" fonts are built from overlapping shapes; an outline would trace the
// overlaps inside each digit, so glass clocks in these fonts use a soft rim instead.
const FONTS = {
  classic:   { name: 'Classic',   stack: SYSTEM, weight: 200, variable: true },
  soft:      { name: 'Soft',      stack: '"Avenir Next", Avenir, "Segoe UI", sans-serif', weight: 300 },
  heavy:     { name: 'Heavy',     stack: SYSTEM, weight: 700, variable: true },
  editorial: { name: 'Editorial', stack: 'Didot, "Bodoni 72", Georgia, serif', weight: 400 },
  mono:      { name: 'Mono',      stack: '"SF Mono", Menlo, Consolas, monospace', weight: 200, variable: true },
  tall:      { name: 'Tall',      stack: '"Avenir Next Condensed", Bahnschrift, "Arial Narrow", sans-serif', weight: 600 },
  geometric: { name: 'Geometric', stack: 'Futura, "Century Gothic", sans-serif', weight: 500 },
};
// The greeting can use the page's own font (as before) or any of the clock fonts.
const GREETING_FONTS = { page: { name: 'Standard', stack: '-apple-system, "SF Pro Text", "Segoe UI", system-ui, sans-serif', weight: 500 }, ...FONTS };
// What the greeting says. "part" is morning, afternoon or evening.
const GREETINGS = {
  time:    { name: 'Time of day', text: (part) => `Good ${part}` },
  short:   { name: 'Short',       text: (part) => part[0].toUpperCase() + part.slice(1) },
  hello:   { name: 'Hello',       text: () => 'Hello' },
  hey:     { name: 'Hey',         text: () => 'Hey' },
  welcome: { name: 'Welcome back', text: () => 'Welcome back' },
  custom:  { name: 'Your own',    text: () => S.greetingText || 'Hello' },
};
const dayPart = (hr = new Date().getHours()) => (hr < 5 ? 'evening' : hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening');
function greetingLine(part = dayPart()) {
  return `${(GREETINGS[S.greetingStyle] || GREETINGS.time).text(part)}${S.name ? `, ${S.name}` : ''}`;
}

// Soft tints only, so the clock never clashes with the wallpapers.
// Light mode uses deep ink tones instead, so the clock stays readable.
// Tints picked from the wallpapers, so there's a clock color for each family.
const CLOCK_COLORS = {
  white:    { name: 'White',  rgb: '255, 255, 255' },
  silver:   { name: 'Silver', rgb: '208, 213, 222' },
  rose:     { name: 'Pink',   rgb: '255, 168, 204' },
  warm:     { name: 'Peach',  rgb: '255, 194, 156' },
  mint:     { name: 'Aqua',   rgb: '140, 236, 226' },
  sky:      { name: 'Ice',    rgb: '166, 202, 255' },
  lavender: { name: 'Violet', rgb: '204, 172, 255' },
};
const LIGHT_CLOCK_COLORS = {
  ink:    { name: 'Ink',      rgb: '29, 29, 31' },
  slate:  { name: 'Graphite', rgb: '74, 76, 84' },
  plum:   { name: 'Berry',    rgb: '156, 34, 96' },
  cocoa:  { name: 'Ember',    rgb: '166, 64, 30' },
  forest: { name: 'Teal',     rgb: '14, 104, 112' },
  navy:   { name: 'Navy',     rgb: '34, 62, 124' },
  grape:  { name: 'Grape',    rgb: '92, 52, 156' },
};

// Clock colors the user adds are kept as hex ('#rrggbb'); a clock color key is either a
// preset's name or one of those.
const HEX = /^#[0-9a-f]{6}$/i;
const MAX_CLOCK_CUSTOM = 8;
const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ');

// Sizes: S = 1 cell, M = 2 cells wide, L = 2 x 2 cells, XL = 2 x 3 cells.
// A widget only offers sizes where it shows something different:
//   Weather  S now · M + 3 days · L + details, hourly and 5 days
//   To-do    S a short list · M a few tasks · L most lists · XL long lists
//   Focus    S timer only · M + length controls and today's count
//   Top sites and Pinned sites  S 4 icons · M 4 with names · L up to 12 with names
//   Recent tabs and Quote: M and L (they need the width for text)
//   Notes    S to XL, like the to-do list
//   Countdown S days left · M + the date and hours
//   Calendar S next event · M next few · L the coming week
//   World clocks S one city · M two · L up to six
const SIZE_NAMES = { S: 'Small', M: 'Medium', L: 'Large', XL: 'Extra large' };

// A tidy arrangement for a set of widgets. The grid is four columns and fills row by
// row, so it's built from blocks with no holes: a Large (left half, two rows) with two
// Mediums stacked beside it, two Larges side by side, or two Mediums in a row. List
// widgets get the Large spots, everything else is Medium. Just enough Larges shrink to
// Medium for every block (and the last row) to come out full.
const TIDY_BIG = ['todo', 'calendar', 'notes'];
const TIDY_ORDER = ['todo', 'weather', 'calendar', 'sites', 'pinned', 'notes', 'focus', 'clocks', 'countdown', 'recent', 'quote'];
function tidyLayout(keys) {
  const sorted = TIDY_ORDER.filter((k) => keys.includes(k));
  let big = sorted.filter((k) => TIDY_BIG.includes(k));
  const nSmall = sorted.length - big.length;
  // d = how many Larges to shrink: the fewest that work, preferring a full last row.
  const works = (d) => (big.length - d) % 2 === 0 || nSmall + d >= 2;
  const options = [...Array(big.length + 1).keys()].filter(works);
  const d = options.find((x) => (nSmall + x) % 2 === 0) ?? options[0];
  big = big.slice(0, big.length - d);
  const small = sorted.filter((k) => !big.includes(k));
  const L = (k) => ({ k, size: 'L' }), M = (k) => ({ k, size: 'M' });
  const out = [];
  if (big.length % 2) out.push(L(big.shift()), M(small.shift()), M(small.shift()));
  while (big.length) out.push(L(big.shift()), L(big.shift()));
  out.push(...small.map(M));
  return out;
}
// Turning a widget on or off: a layout that's still tidy stays tidy; one the user has
// arranged by hand only gains (or loses) that widget.
function setWidgetOn(k, on) {
  const keys = S.layout.map((w) => w.k);
  if (on === keys.includes(k)) return;
  const tidy = JSON.stringify(S.layout) === JSON.stringify(tidyLayout(keys));
  const next = on ? [...keys, k] : keys.filter((x) => x !== k);
  if (tidy) S.layout = tidyLayout(next);
  else if (on) S.layout.push({ k, size: WIDGETS[k].def });
  else S.layout = S.layout.filter((w) => w.k !== k);
}
const WIDGETS = {
  weather: { name: 'Weather',     sizes: ['S', 'M', 'L'],       def: 'S' },
  todo:    { name: 'To-do',       sizes: ['S', 'M', 'L', 'XL'], def: 'L' },
  focus:   { name: 'Focus timer', sizes: ['S', 'M'],            def: 'M' },
  sites:   { name: 'Top sites',   sizes: ['S', 'M', 'L'],       def: 'M' },
  pinned:  { name: 'Pinned sites', sizes: ['S', 'M', 'L'],      def: 'M' },
  recent:  { name: 'Recent tabs', sizes: ['M', 'L'],            def: 'M' },
  quote:   { name: 'Quote',       sizes: ['M', 'L'],            def: 'M' },
  notes:   { name: 'Notes',       sizes: ['S', 'M', 'L', 'XL'], def: 'M' },
  countdown: { name: 'Countdown', sizes: ['S', 'M'],            def: 'S' },
  calendar: { name: 'Calendar',   sizes: ['S', 'M', 'L'],       def: 'M' },
  clocks:  { name: 'World clocks', sizes: ['S', 'M', 'L'],      def: 'M' },
};

const QUOTES = [
  ['Simplicity is the ultimate sophistication.', 'Leonardo da Vinci'],
  ['Well begun is half done.', 'Aristotle'],
  ['Nothing is softer or more flexible than water, yet nothing can resist it.', 'Lao Tzu'],
  ['The secret of getting ahead is getting started.', 'Mark Twain'],
  ['What we think, we become.', 'Buddha'],
  ['Dwell on the beauty of life.', 'Marcus Aurelius'],
  ['Quality is not an act, it is a habit.', 'Aristotle'],
  ['The journey of a thousand miles begins with one step.', 'Lao Tzu'],
  ['Act as if what you do makes a difference. It does.', 'William James'],
  ['Little by little, one travels far.', 'J. R. R. Tolkien'],
  ['Do what you can, with what you have, where you are.', 'Theodore Roosevelt'],
  ['It always seems impossible until it is done.', 'Nelson Mandela'],
  ['Whatever you are, be a good one.', 'Abraham Lincoln'],
  ['Turn your face to the sun and the shadows fall behind you.', 'Maori proverb'],
  ['The best way out is always through.', 'Robert Frost'],
  ['Knowing is not enough; we must apply.', 'Johann Wolfgang von Goethe'],
  ['Begin anywhere.', 'John Cage'],
  ['In the middle of difficulty lies opportunity.', 'Albert Einstein'],
  ['The present moment always will have been.', 'Rainer Maria Rilke'],
  ['Waste no more time arguing what a good man should be. Be one.', 'Marcus Aurelius'],
  ['He who has a why to live can bear almost any how.', 'Friedrich Nietzsche'],
  ['Make each day your masterpiece.', 'John Wooden'],
  ['Simplicity is the keynote of all true elegance.', 'Coco Chanel'],
  ['What you seek is seeking you.', 'Rumi'],
  ['Done is better than perfect.', 'Sheryl Sandberg'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['The obstacle is the way.', 'Marcus Aurelius'],
];

const DEFAULTS = {
  appearance: 'auto', // 'auto' follows the system / Chrome setting
  wallpaper: 'lights', wallpaperLight: 'silk', animated: true, fps: 60, speed: 1,
  topBar: 'chrome', // 'chrome' | 'theme' | 'match' | 'own' | 'off' (see topBarColor)
  topColor: { dark: '#282828', light: '#eef2f9' }, // the 'own' color, per mode; starts as Chrome's
  blur: 18, tint: 10, liquid: true, solidGlass: false, clearGlass: false, tiles: true,
  clockStyle: 'clear', clockFont: 'tall', clockSize: 140, clockColor: 'white', clockColorLight: 'ink', hour24: false,
  searchStyle: 'standard', // 'standard' (follows Glass) | 'match' (the clock's style and color) | 'solid' | 'clear' | 'frost'
  editButton: true, // the Edit button in the corner; pressing and holding works either way
  name: '', greeting: true, greetingSize: 22,
  greetingStyle: 'time', greetingText: '', greetingFont: 'page', greetingColor: 'text', greetingColorLight: 'text', // 'text' follows the page's text color
  quote: 'caption', // 'off' | 'caption' | 'widget'
  layout: [{ k: 'todo', size: 'L' }, { k: 'weather', size: 'M' }, { k: 'sites', size: 'M' }], // = tidyLayout of these three
  city: '', units: 'c', useLocation: false, coords: null, coordsName: '',
  todos: [], focusMinutes: 30, notes: '', countdowns: [], // [{ title, date: 'yyyy-mm-dd', yearly }]
  wpColors: {}, // wallpaper key -> { from, to } for waves, { base, c: [3] } for glows (see wpColorKey)
  wpAuto: 'off', // 'off' | 'daily': a different wallpaper each day (see autoWallpaper)
  clocks: [], // World clocks: [{ name, tz }]
  clockCustom: { dark: [], light: [] }, // clock colors the user added, per mode, as '#rrggbb'
  pins: [], // sites the user added to Pinned sites: [{ url, title }]
  glassGoogle: false, // turned on on any computer; Chrome's permission for it is per computer
  // One-time moves (see migrate) that are already done. Listed here so a backup keeps them,
  // and importing it doesn't repeat them.
  defaults107: true, pinnedWidget: true,
};
const COUNTDOWN_MAX = 5;
const CLOCKS_MAX = 6, WP_AUTO = ['off', 'daily'], TOP_BARS = ['chrome', 'theme', 'match', 'own', 'off'];
const SEARCH_STYLES = { standard: 'Standard', match: 'Matches clock', solid: 'Solid', clear: 'Clear glass', frost: 'Frosted glass' };
const validZone = (tz) => { try { return typeof tz === 'string' && !!new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { return false; } };
// Where "Share an idea" and the page after uninstalling go. Keep in step with background.js.
const FEEDBACK_URL = 'https://github.com/KamaldeepGhotra/glass-tab/issues/new';
// Feedback typed in Customize is emailed by Web3Forms. The key only lets people send
// to the one inbox it was made for, so it's safe to ship in the extension.
const WEB3FORMS_KEY = '32e22d89-ef1b-4072-93f0-3b415ef0ee3d';
const STORE_REVIEWS ='https://chromewebstore.google.com/detail/fhjfmkjhchflbbgklhabbgomnkadcmlp/reviews';

const $ = (s) => document.querySelector(s);
const SHORTCUT = /Mac/i.test(navigator.platform) ? '⌘⇧K' : 'Ctrl+Shift+K';
const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage;
let S;
let editing = false;

// ---------- storage ----------
// Settings live in chrome.storage.sync. A copy in localStorage lets the page draw
// instantly with the right look, before the async sync storage answers.
function migrate(raw) {
  const s = { ...raw };
  // A setting removed from sync (cleared in Chrome) comes back as undefined: use the default.
  for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k];
  if (!s.layout && Array.isArray(s.widgets)) {
    s.layout = s.widgets.filter((k) => k !== 'quote' && WIDGETS[k]).map((k) => ({ k, size: WIDGETS[k].def }));
    if (s.widgets.includes('quote')) { s.quote = 'widget'; s.layout.push({ k: 'quote', size: 'M' }); }
  }
  delete s.widgets;
  // The defaults changed in 1.0.7. People still on the old ones move to the new ones once;
  // anyone who picked another wallpaper keeps theirs.
  if (!s.defaults107) {
    if (s.wallpaper === 'aurora') s.wallpaper = DEFAULTS.wallpaper;
    if (s.wallpaperLight === 'mist') s.wallpaperLight = DEFAULTS.wallpaperLight;
    // The old Sky wallpaper, retired in 1.0.7. "sky" is now the Weather wallpaper.
    if (s.wallpaperLight === 'sky') s.wallpaperLight = 'mist';
    s.defaults107 = true;
  }
  for (const k of ['wallpaper', 'wallpaperLight']) if (RETIRED[s[k]]) s[k] = RETIRED[s[k]];
  // 1.1.2 allows more than one countdown.
  if (!Array.isArray(s.countdowns) && s.countdown?.date) s.countdowns = [{ title: s.countdown.title || '', date: s.countdown.date, yearly: false }];
  delete s.countdown;
  // Pins used to show inside Top sites. People who pinned sites get the new Pinned sites
  // widget next to it once, so their sites don't disappear.
  if (!s.pinnedWidget) {
    const at = (s.layout || []).findIndex((w) => w.k === 'sites');
    if (s.pins?.length && at >= 0 && !s.layout.some((w) => w.k === 'pinned')) s.layout = [...s.layout.slice(0, at + 1), { k: 'pinned', size: 'M' }, ...s.layout.slice(at + 1)];
    s.pinnedWidget = true;
  }
  const merged = { ...DEFAULTS, ...s };
  merged.countdowns = (Array.isArray(merged.countdowns) ? merged.countdowns : [])
    .filter((c) => /^\d{4}-\d{2}-\d{2}$/.test(c?.date)).slice(0, COUNTDOWN_MAX)
    .map((c) => ({ title: String(c.title || '').slice(0, 40), date: c.date, yearly: !!c.yearly }));
  merged.clocks = (Array.isArray(merged.clocks) ? merged.clocks : [])
    .filter((c) => validZone(c?.tz)).slice(0, CLOCKS_MAX)
    .map((c) => ({ name: String(c.name || '').slice(0, 40), tz: c.tz }));
  if (!WP_AUTO.includes(merged.wpAuto)) merged.wpAuto = 'off';
  if (!TOP_BARS.includes(merged.topBar)) merged.topBar = 'chrome';
  if (!Object.hasOwn(SEARCH_STYLES, merged.searchStyle)) merged.searchStyle = 'standard';
  const top = (m) => (HEX.test(merged.topColor?.[m]) ? merged.topColor[m] : DEFAULTS.topColor[m]);
  merged.topColor = { dark: top('dark'), light: top('light') };
  const hexes = (a) => (Array.isArray(a) ? a.filter((x) => HEX.test(x)).slice(0, MAX_CLOCK_CUSTOM) : []);
  merged.clockCustom = { dark: hexes(merged.clockCustom?.dark), light: hexes(merged.clockCustom?.light) };
  merged.speed = Math.min(3, Math.max(0.25, Number(merged.speed) || 1));
  merged.layout = merged.layout.filter((w) => WIDGETS[w.k] && WIDGETS[w.k].sizes.includes(w.size));
  return merged;
}

function loadMirror() {
  try { return migrate(JSON.parse(localStorage.getItem('glassTab') || '{}')); } catch { return migrate({}); }
}
function mirror() { try { localStorage.setItem('glassTab', JSON.stringify(S)); } catch {} }

// Only settings that changed are sent, so a tab never writes over what another tab or
// computer just changed. Until Chrome confirms a setting reached sync, its key stays
// listed in localStorage ("glassTabUnsynced"). Closing the tab straight after typing, or
// going over Chrome's sync limits, then can't lose it: the next page keeps this computer's
// copy and sends it again. A setting too big for one sync item (long notes in some
// languages) stays on this computer, and the rest keep syncing.
const SYNC_ITEM_MAX = 8192; // chrome.storage.sync.QUOTA_BYTES_PER_ITEM
let synced = null;  // key → JSON of the value sync has, once it has loaded
const sent = {};    // key → JSON values this tab wrote, to recognise their echoes
const unsynced = new Set();
function storedUnsynced() {
  try { return JSON.parse(localStorage.getItem('glassTabUnsynced') || '[]'); } catch { return []; }
}
function keepUnsynced(confirmed = []) {
  const next = new Set([...storedUnsynced(), ...unsynced]);
  for (const k of confirmed) if (!unsynced.has(k)) next.delete(k);
  try { localStorage.setItem('glassTabUnsynced', JSON.stringify([...next])); } catch {}
}
const tooBigToSync = (k) => new Blob([k, JSON.stringify(S[k])]).size > SYNC_ITEM_MAX;

let saveTimer = 0, retryTimer = 0;
function save() {
  mirror();
  if (!hasChrome || !synced) return;
  // Settings still at their default and never synced aren't sent, so a new computer
  // doesn't overwrite the settings sync is about to bring.
  for (const k of Object.keys(S)) if (JSON.stringify(S[k]) !== (synced[k] ?? JSON.stringify(DEFAULTS[k]))) unsynced.add(k);
  keepUnsynced();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 1000);
}
async function flushSave() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  const out = {};
  for (const k of unsynced) if (k in S && !tooBigToSync(k)) out[k] = S[k];
  if (!Object.keys(out).length) return;
  for (const [k, v] of Object.entries(out)) sent[k] = [...(sent[k] || []), JSON.stringify(v)].slice(-5);
  try {
    await chrome.storage.sync.set(out);
    const confirmed = [];
    for (const [k, v] of Object.entries(out)) {
      synced[k] = JSON.stringify(v);
      if (JSON.stringify(S[k]) === synced[k]) { unsynced.delete(k); confirmed.push(k); }
    }
    keepUnsynced(confirmed);
  } catch {
    // Over Chrome's limit on writes per minute or per hour: try again in a minute.
    clearTimeout(retryTimer);
    retryTimer = setTimeout(flushSave, 60e3);
  }
}
// Leaving or hiding the page sends what's waiting straight away.
addEventListener('pagehide', () => { if (saveTimer) flushSave(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) flushSave(); });

async function cacheGet(key) {
  if (hasChrome) return (await chrome.storage.local.get(key))[key];
  try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
}
function cacheSet(key, value) {
  if (hasChrome) return chrome.storage.local.set({ [key]: value });
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// Your own wallpaper photo. It stays on this computer: chrome.storage.local holds it, and
// a copy in localStorage lets boot.js draw it before anything else loads. Never synced.
let photo = null; // { thumb, base, c: [3] }
let photoData = '';  // the picture itself, as a data URL
try { photo = JSON.parse(localStorage.getItem('glassTabPhoto') || 'null'); photoData = localStorage.getItem('glassTabPhotoData') || ''; } catch {}
if (!photoData) photo = null;
function mirrorPhoto() {
  try {
    if (!photo) { localStorage.removeItem('glassTabPhoto'); localStorage.removeItem('glassTabPhotoData'); return; }
    localStorage.setItem('glassTabPhoto', JSON.stringify(photo));
    localStorage.setItem('glassTabPhotoData', photoData);
  } catch { try { localStorage.removeItem('glassTabPhotoData'); } catch {} } // too big for the copy: it loads a moment later instead
}

// ---------- helpers ----------
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((k) => k != null));
  return e;
}

// ---------- undo toast ----------
// After deleting something, a short glass note with Undo shows for six seconds.
let toastTimer = 0, toastUndo = null, toastKind = '';
function toast(text, undo, kind = '') {
  clearTimeout(toastTimer);
  toastUndo = undo;
  toastKind = kind;
  $('#toastText').textContent = text;
  $('#toastUndo').hidden = !undo;
  $('#toast').hidden = false;
  toastTimer = setTimeout(closeToast, 6000);
}
function closeToast() {
  clearTimeout(toastTimer);
  toastUndo = null;
  toastKind = '';
  $('#toast').hidden = true;
}
$('#toastUndo').addEventListener('click', () => { const undo = toastUndo; closeToast(); undo?.(); });

function favicon(url) {
  return `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(url)}&size=32`;
}

// A new quote on every new tab, never the same one twice in a row.
const pageQuote = (() => {
  let last = -1;
  try { last = Number(localStorage.getItem('glassTabQuote') ?? -1); } catch {}
  let i = Math.floor(Math.random() * QUOTES.length);
  if (i === last) i = (i + 1) % QUOTES.length;
  try { localStorage.setItem('glassTabQuote', String(i)); } catch {}
  return QUOTES[i];
})();
function todaysQuote() {
  return pageQuote;
}

// ---------- look ----------
// ---------- appearance ----------
const lightQuery = matchMedia('(prefers-color-scheme: light)');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
function mode() {
  return S.appearance === 'auto' ? (lightQuery.matches ? 'light' : 'dark') : S.appearance;
}
// Per-mode choices: wallpaper list, saved wallpaper key, clock colors, saved clock color key.
function modeSet(m = mode()) {
  return m === 'light'
    ? { mode: 'light', presets: LIGHT_PRESETS, wpKey: 'wallpaperLight', colors: LIGHT_CLOCK_COLORS, colorKey: 'clockColorLight', greetKey: 'greetingColorLight' }
    : { mode: 'dark', presets: PRESETS, wpKey: 'wallpaper', colors: CLOCK_COLORS, colorKey: 'clockColor', greetKey: 'greetingColor' };
}
// "Match wallpaper": the most colorful of the wallpaper's colors, lifted toward white in
// dark mode and deepened toward ink in light mode, so the clock stays readable.
function matchRgb(m) {
  const p = presetFor(m);
  const rgbOf = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const vivid = p.c.map(rgbOf).sort((a, b) => (Math.max(...b) - Math.min(...b)) - (Math.max(...a) - Math.min(...a)))[0];
  // Start at a gentle mix, then go further only if the color is still hard to read.
  const light = lookMode(m) === 'light', to = light ? [29, 29, 31] : [255, 255, 255];
  const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
  let mix = vivid;
  for (let amount = light ? 0.45 : 0.5; amount <= 0.9; amount += 0.05) {
    mix = vivid.map((v, i) => Math.round(v + (to[i] - v) * amount));
    if (light ? lum(mix) <= 110 : lum(mix) >= 150) break;
  }
  return mix.join(', ');
}
// The clock color for a mode: a preset, one the user added, or matched to the wallpaper.
function clockRgb(m) {
  const set = modeSet(lookMode(m)), key = S[set.colorKey];
  if (key === 'match') return matchRgb(m);
  if (HEX.test(key)) return hexRgb(key);
  return (set.colors[key] || Object.values(set.colors)[0]).rgb;
}
// The search box's glass. Matching the clock takes its color too; solid then needs text
// that reads on that color.
const searchGlass = () => (S.searchStyle === 'match' ? S.clockStyle : S.searchStyle);
function searchVars(m) {
  if (S.searchStyle !== 'match') return { '--search-rgb': '255, 255, 255', '--search-solid': 'var(--solid-bg)', '--search-fg': 'var(--fg)' };
  const rgb = clockRgb(m), [r, g, b] = rgb.split(',').map(Number);
  const onColor = 0.299 * r + 0.587 * g + 0.114 * b > 140 ? '#111' : '#fff';
  return { '--search-rgb': rgb, '--search-solid': `rgb(${rgb})`, '--search-fg': S.clockStyle === 'solid' ? onColor : 'var(--fg)' };
}
// The greeting's color: the page's text color, the clock's, or one picked like the clock's.
function greetingColor(m) {
  const set = modeSet(lookMode(m)), key = S[set.greetKey];
  if (key === 'clock') return `rgb(${clockRgb(m)})`;
  if (key === 'match') return `rgb(${matchRgb(m)})`;
  if (HEX.test(key)) return key;
  return set.colors[key] ? `rgb(${set.colors[key].rgb})` : 'currentColor';
}
// The wallpaper can change by itself: a different one each day (the same on every
// computer, since it comes from the date), or one that suits the weather in the Weather
// widget's city. Picking a wallpaper turns this off. Returns null to use the saved pick.
const dayNumber = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60e3) / 864e5);
function autoWallpaper(m) {
  // The Weather wallpaper needs a city, so it isn't one of the daily picks.
  const keys = Object.keys(modeSet(m).presets).filter((k) => k !== 'sky');
  return S.wpAuto === 'daily' ? keys[(dayNumber() * 5) % keys.length] : null;
}
// The weather where the Weather widget is set, for the Weather wallpaper: { code, day }.
// Kept in localStorage so a new tab draws the right sky straight away.
let wx = null;
try { wx = JSON.parse(localStorage.getItem('glassTabWx')); if (typeof wx?.code !== 'number') wx = null; } catch {}
// Open-Meteo's weather code to what the Weather wallpaper draws.
function wxKind(w = wx) {
  if (!w || !(S.city || S.useLocation)) return 'sun';
  const c = w.code, night = w.day === 0;
  if (c <= 1) return night ? 'night' : 'sun';
  if (c === 2) return night ? 'night-partly' : 'partly';
  if (c === 3) return 'cloudy';
  if (c <= 48) return 'fog';
  if (c <= 67 || (c >= 80 && c <= 82)) return 'rain';
  if (c <= 86) return 'snow';
  return 'storm';
}
// The colors of SKY_SHADER's skies, measured from them, for the rest of the page (Glass
// Google, the toolbar fade, Match wallpaper): the average, then the horizon, the top of the
// sky and the top right corner. By day per mode, and dark mode's at night.
const SKY_TONES = {
  dark: {
    sun: ['#727c8e', '#70859b', '#767986', '#9f958f'], partly: ['#727b88', '#707d8d', '#707784', '#929397'],
    cloudy: ['#52575f', '#5f656c', '#41464e', '#3e424a'], fog: ['#4f555d', '#646a72', '#363b43', '#383c44'],
    rain: ['#3c3f44', '#404449', '#303338', '#2b2e32'], snow: ['#4f596c', '#545f74', '#454e61', '#424b5f'],
    storm: ['#2e3037', '#313338', '#26272e', '#212328'],
  },
  night: {
    sun: ['#20243c', '#181c38', '#24283c', '#333854'], partly: ['#24273b', '#1c1f32', '#262a3b', '#363b51'],
    cloudy: ['#171920', '#15171c', '#171a22', '#1a1d27'], fog: ['#14161b', '#14151a', '#14161e', '#181b26'],
    rain: ['#181a21', '#15171c', '#181b24', '#1b1e28'], snow: ['#17191e', '#16171c', '#171920', '#191b23'],
    storm: ['#191b22', '#17191e', '#1a1d25', '#1c1f29'],
  },
  light: {
    sun: ['#a6b9d8', '#c6daeb', '#94a7cb', '#b9c1d1'], partly: ['#b1bdd0', '#c7d3e0', '#a1adc6', '#c1c7d2'],
    cloudy: ['#b0b6c0', '#c6cbd4', '#a0a8b4', '#a1a9b5'], fog: ['#bec5cf', '#dde3eb', '#9fa6b3', '#a2a9b6'],
    rain: ['#959aa3', '#a9adb4', '#868c96', '#868c95'], snow: ['#b3bdd2', '#c0cade', '#a5b0c7', '#a6b1c8'],
    storm: ['#818593', '#9497a1', '#757987', '#747985'],
  },
};
// Colors for each kind of weather, per mode: background, then three (see skyParts).
const SKY_COLORS = {
  dark: {
    sun: ['#0b1a33', '#ffd27a', '#ff9f5a', '#5aa9ff'], night: ['#050914', '#e8ecff', '#7f8cff', '#2b3a7a'],
    cloudy: ['#151a22', '#5a6576', '#3c4656', '#7b879a'], fog: ['#14181d', '#8f9aa8', '#5f6a78', '#b7c0cc'],
    rain: ['#16222f', '#2c3f4a', '#0e1b18', '#1c2b21'], snow: ['#101826', '#ffffff', '#3d5277', '#a9c6ff'],
    storm: ['#0c1018', '#1b232d', '#080d0d', '#111914'],
  },
  light: {
    sun: ['#d6ebff', '#ffc95e', '#ffe7a8', '#8cc4ff'], night: ['#e3e7f7', '#6b74c9', '#a9b1ea', '#c9cff5'],
    cloudy: ['#e2e7ee', '#ffffff', '#c9d1dc', '#aab5c4'], fog: ['#eceff2', '#ffffff', '#d9dde2', '#c5ccd4'],
    rain: ['#bcc6d0', '#94a3aa', '#5f7462', '#879a78'], snow: ['#e9eff8', '#9fb5d6', '#cbd8ec', '#7f98c0'],
    storm: ['#808a99', '#66717c', '#3c4a44', '#55634f'],
  },
};
// The saved wallpaper key for a mode (the first one if the saved key is unknown).
function wallpaperKey(m) {
  const set = modeSet(m);
  const auto = autoWallpaper(m);
  if (auto) return auto;
  // "photo" synced from another computer, where the photo isn't: use the default.
  if (S[set.wpKey] === 'photo') return photo ? 'photo' : DEFAULTS[set.wpKey];
  return set.presets[S[set.wpKey]] ? S[set.wpKey] : Object.keys(set.presets)[0];
}
// Blends two colors into n tones, front to back, for a wave wallpaper.
function ramp(from, to, n) {
  const rgb = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const a = rgb(from), b = rgb(to);
  return Array.from({ length: n }, (_, i) => `#${a.map((v, j) => Math.round(v + (b[j] - v) * i / (n - 1)).toString(16).padStart(2, '0')).join('')}`);
}
// Where a wallpaper's own colors are saved. Wallpapers in both modes (like Dunes) keep
// separate colors per mode, so light mode's are saved as "light:dunes".
const wpColorKey = (m, key) => (m === 'light' && PRESETS[key] ? `light:${key}` : key);
// A wallpaper with the user's own colors, if they changed them in Customize.
// keepLight: the Weather wallpaper's pale light-mode night, for Glass Google (whose light
// mode has dark text) instead of the real night the new tab shows (see lookMode).
function presetOf(m, key, keepLight = false) {
  if (key === 'photo' && photo) return { name: 'Your photo', base: photo.base, c: photo.c, photo: true };
  const p = modeSet(m).presets[key], o = S.wpColors?.[wpColorKey(m, key)];
  if (p.scene === 'sky') {
    const kind = wxKind(), pal = { partly: 'sun', 'night-partly': 'night' }[kind] || kind;
    const gpu = skySupported('sky');
    const night = wx?.day === 0 && kind !== 'sun'; // no city: always the sunny day
    const pm = m === 'light' && !(night && !keepLight) ? 'light' : 'dark';
    const tone = { night: 'sun', 'night-partly': 'partly' }[kind] || kind;
    const [base, ...c] = gpu ? SKY_TONES[pm === 'light' ? 'light' : night ? 'night' : 'dark'][tone] : SKY_COLORS[pm][pal];
    return { ...p, wx: kind, night, light: pm === 'light', base, c };
  }
  if (!o) return p;
  if (p.tones && o.from && o.to) return { ...waves(p.name, ramp(o.from, o.to, p.tones.length)), scene: p.scene };
  if (!p.tones && o.base && o.c?.length === 3) return { ...p, base: o.base, c: o.c };
  return p;
}
function presetFor(m) {
  return presetOf(m, wallpaperKey(m));
}
// The mode the page looks like: light mode turns dark at night with the Weather wallpaper,
// so the clock and text are light on the night sky.
function lookMode(m) {
  const p = presetFor(m);
  return m === 'light' && p.scene === 'sky' && p.night ? 'dark' : m;
}
// The top of the page fades into Chrome's toolbar. Without a theme that's Chrome's
// own charcoal or pale gray (switching with the system); with one of the Glass Tab
// themes it's their navy or white.
const TOP_BAR = { chrome: { dark: '#282828', light: '#eef2f9' }, theme: { dark: '#161a26', light: '#ffffff' } };
// Or the user's own color, the wallpaper's, or no fade at all.
function topBarColor(m, p) {
  if (S.topBar === 'off') return 'transparent';
  if (S.topBar === 'own') return S.topColor[m];
  if (S.topBar === 'match') return wallpaperTop(p);
  return (TOP_BAR[S.topBar] || TOP_BAR.chrome)[m];
}
// The main color along the top of a wallpaper. Reading it from the picture takes a
// moment, so each is kept in localStorage; until a new one is read, its base color stands in.
const TOPS_MAX = 12;
let tops = {}, topBusy = false;
try { tops = JSON.parse(localStorage.getItem('glassTabTops')) || {}; } catch {}
function wallpaperTop(p) {
  const key = JSON.stringify([p.tones, p.scene, p.base, p.c, p.wx, p.night, p.light, p.photo && photoData.length]);
  if (tops[key]) return tops[key];
  // One at a time (dragging a color picker asks for many): applyLook asks again for the
  // one it needs by then.
  if (!topBusy) {
    topBusy = true;
    readTop(p).catch(() => p.base).then((hex) => {
      topBusy = false;
      tops = Object.fromEntries([...Object.entries(tops), [key, hex]].slice(-TOPS_MAX));
      try { localStorage.setItem('glassTabTops', JSON.stringify(tops)); } catch {}
      applyLook();
    });
  }
  return p.base;
}
// Draws the wallpaper small, as it sits on a 16:10 page, and reads the top 8%.
async function readTop(p) {
  const W = 160, H = 100;
  const ctx = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = p.base;
  ctx.fillRect(0, 0, W, H);
  const svg = layered(p) && !skyShader(p);
  const url = p.photo ? photoData : skyShader(p) ? skyURL(p) : svg ? waveURL(p) : p.scene === 'lamp' ? lampURL(p) : '';
  if (url) {
    const img = new Image();
    img.src = url.replace(/^url\("|"\)$/g, '');
    await img.decode();
    // SVG wallpapers fill #bg, which reaches 10vmax past the page on every side.
    const edge = svg ? W / 10 : 0, w = W + 2 * edge, hgt = H + 2 * edge;
    const k = Math.max(w / img.naturalWidth, hgt / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  } else {
    // Glow wallpapers: the two blobs that reach the top (.b1 and .b3 in newtab.css).
    ctx.globalAlpha = 0.85;
    for (const [x, y, r, color] of [[18.4, 14.8, 44, p.c[0]], [73.6, 16, 32, p.c[2]]]) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    }
  }
  const data = ctx.getImageData(0, 0, W, H * 0.08).data, px = [];
  for (let i = 0; i < data.length; i += 4) px.push([...data.slice(i, i + 3)]);
  return mainColor(px);
}
// The average, unless different colors (pink next to green) would cancel out to gray: then
// the average of the strongest hue alone.
function mainColor(px) {
  const avg = (list) => [0, 1, 2].map((i) => list.reduce((s, c) => s + c[i], 0) / list.length);
  const chroma = (c) => Math.max(...c) - Math.min(...c);
  let out = avg(px);
  if (chroma(out) < px.reduce((s, c) => s + chroma(c), 0) / px.length / 2) {
    const hues = Array.from({ length: 6 }, () => ({ list: [], sum: 0 }));
    for (const c of px) {
      const [r, g, b] = c, d = chroma(c);
      if (!d) continue;
      const top = Math.max(r, g, b);
      const hue = top === r ? (g - b) / d + 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
      const at = hues[Math.round(hue) % 6];
      at.list.push(c); at.sum += d;
    }
    out = avg(hues.sort((a, b) => b.sum - a.sum)[0].list);
  }
  return `#${out.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}
function varsFor(m) {
  const set = modeSet(m), p = presetFor(m);
  const f = FONTS[S.clockFont] || FONTS.tall;
  // Thin strokes leave no surface to show glass, so glass styles get a heavier weight.
  const weight = S.clockStyle !== 'solid' && f.weight < 400 ? 400 : f.weight;
  // Thin weights are hard to read at greeting sizes.
  const gf = GREETING_FONTS[S.greetingFont] || GREETING_FONTS.page;
  return {
    '--base': p.base, '--c1': p.c[0], '--c2': p.c[1], '--c3': p.c[2], '--bar': topBarColor(m, p),
    '--wave': skyShader(p) ? skyURL(p) : layered(p) ? waveURL(p) : p.scene === 'lamp' ? lampURL(p) : 'none', '--blob-display': layered(p) || p.photo || p.scene === 'lamp' ? 'none' : 'block', '--photo-display': p.photo ? 'block' : 'none',
    '--blur': `${S.blur}px`, '--blur-by': String(S.blur / 18), '--tint': String(S.tint / 100),
    '--clock-font': f.stack, '--clock-weight': String(weight), '--clock-size': `${S.clockSize}px`, '--greeting-size': `${S.greetingSize}px`,
    '--clock-rgb': clockRgb(m), ...searchVars(m),
    '--greeting-font': gf.stack, '--greeting-weight': String(Math.max(400, gf.weight)), '--greeting-color': greetingColor(m),
  };
}

let lookDay = 0;
function applyLook() {
  const m = mode();
  lookDay = dayNumber();
  // "animated" means the wallpaper is really moving: off with Reduce motion too, so widgets get liquid glass.
  const base = [moving() && 'animated', S.liquid && 'liquid', S.clearGlass && 'clearglass', S.solidGlass && 'solid', !S.tiles && 'notiles'].filter(Boolean).join(' ');
  const root = document.documentElement;
  for (const [k, v] of Object.entries(varsFor(m))) root.style.setProperty(k, v);
  // The photo is large, so it's set only when it changes.
  if (photoShown !== photoData) { photoShown = photoData; root.style.setProperty('--photo', photoData ? `url("${photoData}")` : 'none'); }
  root.className = `${base}${lookMode(m) === 'light' ? ' light' : ''}`;
  $('#clock').className = `${S.clockStyle}${(FONTS[S.clockFont] || FONTS.tall).variable ? ' rim' : ''}`;
  $('#search').dataset.glass = searchGlass();
  const p = presetFor(m);
  drawWaves(moving() && layered(p) && !skyShader(p) ? p : null);
  lava = p.scene === 'lava';
  showLamp(p);
  showSky(p);
  updateMotion();
  // boot.js applies this before the next page draws, for whichever mode is active then.
  try {
    localStorage.setItem('glassTabLook', JSON.stringify({ auto: S.appearance === 'auto', mode: m, cls: base, light: lookMode('light') === 'light', vars: { dark: varsFor('dark'), light: varsFor('light') } }));
  } catch {}
  // Shared with the Glass Google content script, which picks the mode Google is in.
  // When that isn't the new tab's mode, it shows the new tab's wallpaper in Google's mode
  // (darkAsLight, lightAsDark), or that mode's own pick if the wallpaper has no such version.
  const other = (from, m) => {
    const key = wallpaperKey(from);
    return presetOf(m, key === 'photo' || modeSet(m).presets[key] ? key : wallpaperKey(m), true);
  };
  const wave = (p) => (skyShader(p) ? skyURL(p) : layered(p) ? waveURL(p) : p.scene === 'lamp' ? lampURL(p) : null);
  const colors = (p) => ({ base: p.base, c: p.c, wave: wave(p) });
  const look = {
    appearance: S.appearance, dark: colors(presetFor('dark')), light: colors(presetOf('light', wallpaperKey('light'), true)),
    darkAsLight: colors(other('dark', 'light')), lightAsDark: colors(other('light', 'dark')),
    blur: S.blur, tint: S.tint, clear: S.clearGlass, solid: S.solidGlass, tiles: S.tiles,
  };
  if (hasChrome && JSON.stringify(look) !== lastLook) { lastLook = JSON.stringify(look); chrome.storage.local.set({ look }); }
}
lightQuery.addEventListener('change', () => { if (S.appearance === 'auto') { applyLook(); syncPanel(); } });
reduceMotion.addEventListener('change', applyLook);

// ---------- motion ----------
// Background motion runs here rather than in CSS so it can be held to the frame rate the
// user picked: fewer frames means less work and longer battery. Only transforms change,
// so each frame is cheap.
const BLOB_SECONDS = { b1: 22, b2: 28, b3: 34, b4: 18, b5: 26 };
const blobs = Object.keys(BLOB_SECONDS).map((k) => [document.querySelector(`.${k}`), BLOB_SECONDS[k]]);
let motionTimer = 0;
function moving() { return S.animated && !reduceMotion.matches; }
// The page sleeps until just before the next frame is due, then draws it in step with
// the screen, so lower rates really do less work.
function scheduleMotion(last = performance.now()) {
  const due = last + 1000 / S.fps;
  const frame = (now) => {
    if (!motionTimer) return;
    if (now < due - 3) { requestAnimationFrame(frame); return; }
    stepMotion(now);
    scheduleMotion(now);
  };
  motionTimer = setTimeout(() => requestAnimationFrame(frame), Math.max(0, due - performance.now() - 6));
}
// The wallpaper's own clock, in seconds. It runs at the speed the user picked, and only
// moves forward by the time since the last frame, so changing the speed never makes the
// wallpaper jump (and a long sleep doesn't either).
let motionClock = performance.now() / 1000, lastStep = 0;
function stepMotion(now) {
  if (lastStep) motionClock += Math.min(now - lastStep, 250) / 1000 * S.speed;
  lastStep = now;
  const t = motionClock, TAU = 2 * Math.PI;
  if (lampOn) paintLamp(t);
  if (skyOn) paintSky(t);
  // Blobs drift out and back. Lava's wander much further, each on its own loop, so they
  // melt into one another and pull apart.
  blobs.forEach(([el, sec], i) => {
    if (lava) {
      const a = TAU * t / (sec * 0.8);
      el.style.transform = `translate(${14 * Math.sin(a + i)}vmax, ${10 * Math.sin(a * 1.37 + i * 2)}vmax) scale(${1 + 0.22 * Math.sin(a * 0.71 + i)})`;
      return;
    }
    const d = (1 - Math.cos(TAU * t / sec)) / 2;
    el.style.transform = `translate(${6 * d}vmax, ${-4 * d}vmax) scale(${1 + 0.12 * d})`;
  });
  // Layers slide back and forth, each at its own pace (seconds per sweep, start offset).
  document.querySelectorAll('#waves svg').forEach((el, i) => {
    if (sceneKind === 'dunes') {
      // Far bands (near the top) drift slower, like distant hills.
      const v = Math.sin(TAU * t / (16 + i * 3) + i);
      el.style.transform = `translateX(${(7 - i * 0.7) * v}vmax)`;
    } else if (sceneKind === 'silk') {
      const sec = 22 + i * 5;
      el.style.transform = `translate(${7 * Math.sin(TAU * t / sec + i)}vmax, ${2.5 * Math.sin(TAU * t / (sec * 1.4) + i * 2)}vmax)`;
    } else if (sceneKind === 'lights') {
      // Curtains sway sideways and slowly stretch and shrink, like they're breathing.
      const sec = 16 + i * 5;
      el.style.transform = `translateX(${4 * Math.sin(TAU * t / sec + i * 2)}vmax) scaleY(${1 + 0.12 * Math.sin(TAU * t / (sec * 0.7) + i)})`;
    } else if (sceneKind === 'bokeh') {
      // Near lights (later layers) drift further, so the depth shows.
      const sec = 34 - i * 7;
      el.style.transform = `translate(${(1.5 + 1.5 * i) * Math.sin(TAU * t / sec + i)}vmax, ${(1.5 + 2 * i) * Math.sin(TAU * t / (sec * 1.3) + i * 2)}vmax)`;
    } else if (sceneKind === 'contours') {
      // The whole map drifts as one, like looking down from a slow plane.
      el.style.transform = `translate(${2.5 * Math.sin(TAU * t / 60)}vmax, ${1.8 * Math.sin(TAU * t / 75)}vmax) rotate(${1.5 * Math.sin(TAU * t / 90)}deg)`;
    } else if (sceneKind === 'sky') {
      skyMotion(el, sceneMoves[i] || {}, t);
    } else if (sceneKind === 'orbit') {
      // Inner rings go round faster, like planets.
      el.style.transform = `rotate(${(360 * t / [90, 160, 280][i]) % 360}deg)`;
    } else {
      const [sec, start] = (i + 1) % 3 === 0 ? [20, 9] : (i + 1) % 2 === 0 ? [16, 5] : [12, 0];
      const v = -Math.cos(Math.PI * (t + start) / sec);
      el.style.transform = `translate(${4.3 * v}vmax, ${2.5 * v}vmax)`;
    }
  });
}
// One Weather wallpaper layer. Falling layers move in screen pixels: the picture is scaled
// to cover the page, so one picture-height (1000) is scale × 1000 pixels.
function skyMotion(el, m, t) {
  const TAU = 2 * Math.PI, box = $('#waves'), W = box.clientWidth, H = box.clientHeight, k = Math.max(W / 1600, H / 1000);
  if (m.fall) {
    const y = (t * m.fall) % 1000;
    const sway = m.sway ? m.sway * Math.sin(TAU * t / 7) : 0;
    el.style.transform = `translate(${(-y * (m.slant || 0)) * k}px, ${y * k}px) translateX(${sway}vmax)`;
  } else if (m.spin) {
    el.style.transformOrigin = `${(W - 1600 * k) / 2 + m.at[0] * k}px ${(H - 1000 * k) / 2 + m.at[1] * k}px`;
    el.style.transform = `rotate(${(360 * t / m.spin) % 360}deg)`;
  } else if (m.pulse) {
    el.style.opacity = String(0.85 + 0.15 * Math.sin(TAU * t / m.pulse));
  } else if (m.twinkle) {
    el.style.opacity = String(0.8 + 0.2 * Math.sin(TAU * t / m.twinkle));
  } else if (m.drift) {
    el.style.transform = `translate(${m.drift * Math.sin(TAU * t / m.sec)}vmax, ${(m.bob || 0) * Math.sin(TAU * t / (m.sec * 0.6))}vmax)`;
  } else if (m.flash) {
    // A double flicker every few seconds.
    const s = t % m.flash;
    el.style.opacity = s < 0.08 || (s > 0.2 && s < 0.32) ? '1' : '0';
  }
}
function updateMotion() {
  clearTimeout(motionTimer);
  motionTimer = 0;
  lastStep = 0;
  if (moving()) scheduleMotion();
  else for (const [el] of blobs) el.style.transform = '';
}
let lastLook = '', photoShown = null;

// ---------- glass Google search (helpers in gg.js) ----------
async function setGlassGoogle(on, opts) {
  const box = $('#glassGoogle');
  if (!hasChrome) { box.checked = false; return; }
  try {
    if (on) {
      // ggTurnOn shows Chrome's prompt, so it must run straight from the click.
      if (await ggTurnOn(opts)) $('#googleNote').textContent = 'On. Reload any open Google search tabs to see it.';
    } else {
      await ggTurnOff();
    }
  } catch (err) {
    $('#googleNote').textContent = `Couldn't turn this on: ${err.message}`;
  }
  box.checked = googleOn = await ggIsOn();
  ggState = on ? (googleOn ? 'on' : ggState) : 'off';
  // Synced, so another computer can offer to turn it on there too.
  if (S.glassGoogle !== googleOn) { S.glassGoogle = googleOn; save(); }
  if (googleOn) $('#ggNudge').hidden = true;
  syncPanel();
  return googleOn;
}

// ---------- clock ----------
function updateClock() {
  const d = new Date();
  let hr = d.getHours();
  if (!S.hour24) hr = hr % 12 || 12;
  $('#clock').textContent = `${hr}:${String(d.getMinutes()).padStart(2, '0')}`;
  $('#date').textContent = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  $('#greeting').textContent = S.greeting ? greetingLine(dayPart(d.getHours())) : '';
  const [text, who] = todaysQuote();
  $('#quoteCaption').textContent = S.quote === 'caption' ? `"${text}" — ${who}` : '';
}
function tick() {
  updateClock();
  refreshWidgets(false);
  drawClocks();
  if (S.wpAuto === 'daily' && dayNumber() !== lookDay) { applyLook(); syncPanel(); }
  followSun();
  if (skyShown() && !document.hidden && Date.now() - wxCheckedAt > 15 * 60e3) checkWeatherWallpaper();
  setTimeout(tick, 1000 - (Date.now() % 1000));
}

// ---------- widgets ----------
// Simple text symbols (not emoji), so they take the widget's color like the text does.
// A clear hour at night gets the moon.
function wxIcon(code, night = false) {
  if (code <= 1) return night ? '☾\uFE0E' : '☀\uFE0E';
  if (code === 2) return '⛅\uFE0E';
  if (code <= 48) return '☁\uFE0E';
  if (code <= 67 || (code >= 80 && code <= 82)) return '☂\uFE0E';
  if (code <= 86) return '❄\uFE0E';
  return '⚡\uFE0E';
}
function wxLabel(code) {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Cloudy';
  if (code <= 48) return 'Fog';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorms';
}

// Finds a typed city. "London, ON", "London ON" or "Paris, France" pick the right
// one: the last part is matched against the region (name, start of it, or its
// initials, so ON = Ontario and BC = British Columbia) and the country.
// "San Francisco, CA, USA" checks each part; zip and postal codes are skipped.
async function findCity(text) {
  const search = async (name) => (await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=20`)).json()).results || [];
  const parts = text.includes(',') ? text.split(',').map((x) => x.trim()) : [text];
  let name = parts[0], regions = parts.slice(1);
  let results = await search(name);
  if (!results.length && !regions.length && /\s/.test(text)) {
    // "London ON": try the last word as the region.
    name = text.replace(/\s+\S+$/, '');
    regions = [text.split(/\s+/).pop()];
    results = await search(name);
  }
  const initials = (x = '') => x.split(/\s+/).map((w) => w[0]).join('').toLowerCase();
  for (const region of regions) {
    const want = region.toLowerCase().replace(/\./g, '').replace(/\s*\d[\d-]*$/, '').trim(); // "CA 94043" → "ca"
    if (!want) continue;
    const alias = { uk: 'gb', usa: 'us', 'united states of america': 'us' }[want] || want;
    const fits = (r) => [r.admin1, r.country].some((x) => x && (x.toLowerCase() === want || x.toLowerCase().startsWith(want) || initials(x) === want))
      || r.country_code?.toLowerCase() === alias;
    results = results.filter(fits);
  }
  const r = results[0];
  if (!r) throw new Error('City not found');
  return { lat: r.latitude, lon: r.longitude, place: r.admin1 && r.admin1 !== r.name ? `${r.name}, ${r.admin1}` : r.name, name: r.name, tz: r.timezone };
}

// Name for a spot on the map ("London, ON"), from BigDataCloud's free lookup.
async function placeName({ lat, lon }) {
  try {
    const j = await (await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)).json();
    const town = j.city || j.locality;
    const region = j.principalSubdivisionCode?.split('-')[1] || j.principalSubdivision;
    return town ? [town, region].filter(Boolean).join(', ') : '';
  } catch { return ''; }
}

function locate(options) {
  return new Promise((res, rej) => navigator.geolocation.getCurrentPosition(
    (p) => res({ lat: p.coords.latitude, lon: p.coords.longitude }), rej,
    { enableHighAccuracy: false, timeout: 20000, maximumAge: 10 * 60e3, ...options }));
}

// When you've moved since last time, follow you, quietly: only if location is
// already allowed, so this never shows a prompt.
async function refreshCoords() {
  try {
    if (!S.coordsName) { S.coordsName = await placeName(S.coords); save(); }
    if ((await navigator.permissions.query({ name: 'geolocation' })).state !== 'granted') return;
    const c = await locate({ timeout: 8000, maximumAge: 30 * 60e3 });
    const moved = Math.hypot(c.lat - S.coords.lat, c.lon - S.coords.lon) > 0.02; // about 2 km
    if (!moved) return;
    S.coords = c;
    S.coordsName = await placeName(c);
    save();
  } catch {}
}

// Every weather load also keeps the weather wallpaper up to date.
async function getWeather() {
  const data = await loadWeather();
  if (data.code !== wx?.code || data.isDay !== wx?.day || JSON.stringify(data.sun) !== JSON.stringify(wx?.sun)) {
    wx = { code: data.code, day: data.isDay, sun: data.sun };
    try { localStorage.setItem('glassTabWx', JSON.stringify(wx)); } catch {}
    if (skyShown()) { applyLook(); syncPanel(); }
  }
  return data;
}
// Between weather checks, day turns to night at sunset there (and back at sunrise), so
// the Weather wallpaper doesn't wait up to the next check to change.
function followSun() {
  if (!wx?.sun?.length || !skyShown()) return;
  const now = Date.now(), day = wx.sun.some(([rise, set]) => now >= rise && now < set) ? 1 : 0;
  if (day === wx.day) return;
  wx = { ...wx, day };
  try { localStorage.setItem('glassTabWx', JSON.stringify(wx)); } catch {}
  applyLook(); syncPanel();
}
const skyShown = () => S.wallpaper === 'sky' || S.wallpaperLight === 'sky';
// With the Weather wallpaper picked, the weather is checked even without the Weather widget.
let wxCheckedAt = 0;
function checkWeatherWallpaper() {
  wxCheckedAt = Date.now();
  if (S.city || S.useLocation) getWeather().catch(() => {});
}
async function loadWeather() {
  const here = S.useLocation && S.coords;
  if (here) {
    const cached = await cacheGet('weather');
    if (!cached || Date.now() - cached.at > 30 * 60e3 || !S.coordsName) await refreshCoords();
  }
  const key = `v8|${here ? `${S.coords.lat.toFixed(2)},${S.coords.lon.toFixed(2)},${S.coordsName}` : S.city}|${S.units}`;
  const cached = await cacheGet('weather');
  if (cached && cached.key === key && Date.now() - cached.at < 30 * 60e3) return cached.data;

  let lat, lon, place, j;
  try {
    if (here) {
      ({ lat, lon } = S.coords);
      place = S.coordsName || 'Your location';
    } else {
      ({ lat, lon, place } = await findCity(S.city));
    }
    const unit = S.units === 'f' ? '&temperature_unit=fahrenheit&wind_speed_unit=mph' : '';
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
      + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day'
      + '&hourly=temperature_2m,weather_code,precipitation_probability,is_day&forecast_hours=25'
      + `&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=5${unit}`);
    if (!r.ok) throw new Error(`Weather ${r.status}`);
    j = await r.json();
  } catch (err) {
    // Offline or the service is down: show the last weather for this place, marked as old.
    if (cached?.key === key && err.message !== 'City not found') return { ...cached.data, stale: cached.at };
    throw err;
  }
  const c = j.current;
  const data = {
    place,
    temp: c.temperature_2m,
    code: c.weather_code,
    isDay: c.is_day,
    label: wxLabel(c.weather_code),
    feels: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    wind: c.wind_speed_10m,
    windUnit: S.units === 'f' ? 'mph' : 'km/h',
    // Each hour's real moment too (its time is the city's clock), to skip hours gone by.
    hours: j.hourly.time.slice(1).map((t, i) => ({ t, at: Date.parse(`${t}Z`) - j.utc_offset_seconds * 1000, temp: j.hourly.temperature_2m[i + 1], code: j.hourly.weather_code[i + 1], rain: j.hourly.precipitation_probability?.[i + 1], day: j.hourly.is_day?.[i + 1] })),
    // Sunrise and sunset as real moments, for the Weather wallpaper (none near the poles).
    sun: j.daily.time.map((t, i) => [j.daily.sunrise?.[i], j.daily.sunset?.[i]].map((x) => Date.parse(`${x}Z`) - j.utc_offset_seconds * 1000))
      .filter(([rise, set]) => rise < set),
    days: j.daily.time.map((t, i) => ({ t, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], code: j.daily.weather_code[i], rain: j.daily.precipitation_probability_max?.[i] })),
  };
  cacheSet('weather', { key, at: Date.now(), data });
  return data;
}

function weatherWidget(size) {
  const body = h('div', { class: 'wx' }, S.city || S.useLocation ? 'Loading…' : null);
  if (!S.city && !S.useLocation) {
    // Empty state: one click takes you straight to the weather settings.
    body.append(h('button', { class: 'chip', onclick: (e) => { e.stopPropagation(); openWeatherSettings(); } }, 'Set your city'));
  }
  if (S.city || S.useLocation) {
    getWeather()
      .then((d) => {
        const deg = (t) => `${Math.round(t)}°`;
        const day = (t, i) => (i === 0 ? 'Today' : new Date(`${t}T12:00`).toLocaleDateString(undefined, { weekday: 'short' }));
        const hourAt = (t) => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', hour12: !S.hour24 });
        // Old weather (offline) says how old it is. Otherwise, warn about rain coming soon.
        // Weather kept from earlier (offline) can start hours ago: show only hours to come.
        const next = d.hours.filter((x) => !x.at || x.at > Date.now());
        const wet = next.slice(0, 12).find((x) => x.rain >= 50);
        const heads = d.stale ? `Offline · as of ${new Date(d.stale).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: !S.hour24 })}`
          : wet && next[0].rain < 50 && size !== 'S' ? `Rain likely around ${hourAt(wet.t)}` : '';
        const now = h('div', {},
          h('div', { class: 'wx-temp' }, deg(d.temp)),
          h('div', {}, d.label),
          h('div', { class: 'muted' }, d.place),
          heads ? h('div', { class: 'muted wx-note' }, heads) : null);
        if (size === 'S') { body.replaceChildren(now); return; }
        if (size === 'M') {
          body.replaceChildren(now, h('div', { class: 'wx-days' }, ...d.days.slice(0, 3).flatMap((x, i) => [
            h('span', {}, day(x.t, i)), h('span', {}, `${deg(x.max)} / ${deg(x.min)}`)])));
          return;
        }
        // Large: current details, the next 24 hours (scroll sideways) and five days.
        const hours = h('div', { class: 'wx-strip wx-hours', 'aria-label': 'Next 24 hours' }, ...next.map((x) => h('div', {},
          h('span', { class: 'muted' }, hourAt(x.t)), h('b', {}, wxIcon(x.code, x.day === 0)), h('span', {}, deg(x.temp)),
          h('span', { class: 'wx-rain' }, x.rain >= 20 ? `${x.rain}%` : ''))));
        // A mouse wheel scrolls the hours sideways.
        hours.addEventListener('wheel', (e) => {
          if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
          e.preventDefault();
          hours.scrollLeft += e.deltaY;
        }, { passive: false });
        body.className = 'wx wx-l';
        body.replaceChildren(
          h('div', { class: 'wx-now' }, now, h('div', { class: 'wx-facts' },
            h('span', {}, `Feels like ${deg(d.feels)}`),
            h('span', {}, `Humidity ${Math.round(d.humidity)}%`),
            h('span', {}, `Wind ${Math.round(d.wind)} ${d.windUnit}`),
            h('span', {}, `High ${deg(d.days[0].max)} · Low ${deg(d.days[0].min)}`))),
          hours,
          h('div', { class: 'wx-strip' }, ...d.days.map((x, i) => h('div', {}, h('span', { class: 'muted' }, day(x.t, i)), h('b', {}, wxIcon(x.code)), h('span', {}, `${deg(x.max)} ${deg(x.min)}`)))),
        );
      })
      .catch((err) => {
        body.textContent = err.message === 'City not found' ? "Couldn't find that city. Check the name in Customize." : "Couldn't load weather. Check you're online.";
      });
  }
  return h('div', {}, h('h3', {}, 'Weather'), body);
}

// Chrome's synced storage allows 8 KB per setting, so lists and notes are capped to fit.
const TODO_MAX = 50, NOTES_MAX = 6000;

// ---------- to-do sync ----------
// Optional: the to-do widget can show a list from Todoist, Microsoft To Do or Google
// Tasks instead of the list kept in Chrome. Sign-in details and the copy of the tasks
// stay on this computer (chrome.storage.local); none of it goes into synced settings.
// Changes show at once and are sent to the service in the background.
//
// Microsoft and Google sign in through Chrome's sign-in window (chrome.identity) with
// Glass Tab's own app registration; their client IDs go in SYNC_CLIENT_IDS. A service
// whose ID is empty isn't offered. See docs/todo-sync.md.
const SYNC_CLIENT_IDS = { microsoft: '', google: '544432589627-msj23kilqev2gkv59cjf64b6i5gqirpj.apps.googleusercontent.com' };

const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const randomString = () => b64url(crypto.getRandomValues(new Uint8Array(32)));
const syncError = (status, msg) => Object.assign(new Error(msg || `The service answered ${status}`), { status });
async function jsonFetch(url, { method = 'GET', body, form, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  if (form) headers['Content-Type'] = 'application/x-www-form-urlencoded';
  const r = await fetch(url, { method, headers, body: form ? new URLSearchParams(form) : body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw syncError(r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}
// Opens Chrome's sign-in window and returns the page it came back to.
// Closing the window, or a quiet sign-in that needs the user, counts as "not signed in".
async function webAuth(url, interactive) {
  let back;
  try { back = await chrome.identity.launchWebAuthFlow({ url, interactive }); } catch (e) { throw syncError(401, e.message); }
  if (!back) throw syncError(401, 'Sign-in was closed');
  return new URL(back);
}

// Each service: how to sign in, keep the sign-in fresh, and work with one list.
// tasks() returns the list's open, top-level tasks in the service's own order.
const SYNC = {
  todoist: {
    name: 'Todoist',
    origins: ['https://api.todoist.com/*'],
    api: 'https://api.todoist.com/api/v1',
    async signIn(token) { return { token }; },
    async token(auth) { return auth.token; },
    async pages(path) {
      const out = [];
      let cursor = null;
      for (let i = 0; i < 5; i++) {
        const r = await syncFetch(`${this.api}${path}${path.includes('?') ? '&' : '?'}limit=200${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
        out.push(...r.results);
        cursor = r.next_cursor;
        if (!cursor) break;
      }
      return out;
    },
    async lists() {
      return (await this.pages('/projects')).filter((p) => !p.is_archived && !p.is_deleted)
        .map((p) => ({ id: p.id, name: p.name, main: !!p.inbox_project }));
    },
    async tasks(list) {
      return (await this.pages(`/tasks?project_id=${encodeURIComponent(list)}`))
        .filter((t) => !t.parent_id && !t.checked && !t.is_deleted)
        .sort((a, b) => a.child_order - b.child_order).map((t) => ({ id: t.id, text: t.content }));
    },
    async add(list, text) { return (await syncFetch(`${this.api}/tasks`, { method: 'POST', body: { content: text, project_id: list } })).id; },
    done(list, id, done) { return syncFetch(`${this.api}/tasks/${id}/${done ? 'close' : 'reopen'}`, { method: 'POST' }); },
    edit(list, id, text) { return syncFetch(`${this.api}/tasks/${id}`, { method: 'POST', body: { content: text } }); },
    remove(list, id) { return syncFetch(`${this.api}/tasks/${id}`, { method: 'DELETE' }); },
  },

  // Microsoft To Do through Microsoft Graph. Sign-in uses the code flow with PKCE;
  // the refresh token keeps it signed in, and a quiet sign-in covers it if that lapses.
  microsoft: {
    name: 'Microsoft To Do',
    origins: ['https://graph.microsoft.com/*', 'https://login.microsoftonline.com/*'],
    api: 'https://graph.microsoft.com/v1.0/me/todo',
    login: 'https://login.microsoftonline.com/common/oauth2/v2.0',
    scope: 'Tasks.ReadWrite offline_access',
    async signIn(_, interactive = true) {
      const verifier = randomString(), state = randomString();
      const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
      const redirect = chrome.identity.getRedirectURL('microsoft');
      const q = new URLSearchParams({ client_id: SYNC_CLIENT_IDS.microsoft, response_type: 'code', redirect_uri: redirect, scope: this.scope,
        code_challenge: challenge, code_challenge_method: 'S256', state, ...(interactive ? { prompt: 'select_account' } : { prompt: 'none' }) });
      const back = await webAuth(`${this.login}/authorize?${q}`, interactive);
      if (back.searchParams.get('state') !== state || !back.searchParams.get('code')) throw syncError(401, back.searchParams.get('error_description') || 'Sign-in failed');
      return this.tokens({ grant_type: 'authorization_code', code: back.searchParams.get('code'), redirect_uri: redirect, code_verifier: verifier });
    },
    async tokens(grant) {
      const r = await jsonFetch(`${this.login}/token`, { method: 'POST', form: { client_id: SYNC_CLIENT_IDS.microsoft, scope: this.scope, ...grant } });
      return { access: r.access_token, refresh: r.refresh_token || grant.refresh_token, expires: Date.now() + (r.expires_in - 60) * 1000 };
    },
    async token(auth, force) {
      if (!force && auth.access && Date.now() < auth.expires) return auth.access;
      let next;
      try { next = await this.tokens({ grant_type: 'refresh_token', refresh_token: auth.refresh }); } catch { next = await this.signIn(null, false); }
      Object.assign(auth, next);
      this.save();
      return auth.access;
    },
    save() { saveSyncConfig(); },
    async pages(url) {
      const out = [];
      for (let i = 0; url && i < 10; i++) { const r = await syncFetch(url); out.push(...r.value); url = r['@odata.nextLink']; }
      return out;
    },
    async lists() {
      return (await this.pages(`${this.api}/lists`)).map((l) => ({ id: l.id, name: l.displayName, main: l.wellknownListName === 'defaultList' }));
    },
    async tasks(list) {
      return (await this.pages(`${this.api}/lists/${list}/tasks?$filter=${encodeURIComponent("status ne 'completed'")}&$top=100`))
        .map((t) => ({ id: t.id, text: t.title }));
    },
    async add(list, text) { return (await syncFetch(`${this.api}/lists/${list}/tasks`, { method: 'POST', body: { title: text } })).id; },
    done(list, id, done) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'PATCH', body: { status: done ? 'completed' : 'notStarted' } }); },
    edit(list, id, text) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'PATCH', body: { title: text } }); },
    remove(list, id) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'DELETE' }); },
  },

  // Google Tasks. Google's sign-in gives an access token for an hour; after that a quiet
  // sign-in gets a new one without showing anything, while the user is signed in to Google.
  google: {
    name: 'Google Tasks',
    origins: ['https://tasks.googleapis.com/*'],
    api: 'https://tasks.googleapis.com/tasks/v1',
    scope: 'https://www.googleapis.com/auth/tasks',
    async signIn(_, interactive = true) {
      const state = randomString();
      const q = new URLSearchParams({ client_id: SYNC_CLIENT_IDS.google, response_type: 'token', redirect_uri: chrome.identity.getRedirectURL('google'),
        scope: this.scope, state, ...(interactive ? { prompt: 'select_account' } : { prompt: 'none' }) });
      const back = await webAuth(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, interactive);
      const p = new URLSearchParams(back.hash.slice(1));
      if (p.get('state') !== state || !p.get('access_token')) throw syncError(401, p.get('error') || 'Sign-in failed');
      return { access: p.get('access_token'), expires: Date.now() + (Number(p.get('expires_in') || 3600) - 60) * 1000 };
    },
    async token(auth, force) {
      if (!force && auth.access && Date.now() < auth.expires) return auth.access;
      Object.assign(auth, await this.signIn(null, false));
      this.save();
      return auth.access;
    },
    save() { saveSyncConfig(); },
    async pages(url) {
      const out = [];
      let page = null;
      for (let i = 0; i < 10; i++) {
        const r = await syncFetch(`${url}${url.includes('?') ? '&' : '?'}maxResults=100${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`);
        out.push(...(r.items || []));
        page = r.nextPageToken;
        if (!page) break;
      }
      return out;
    },
    async lists() {
      return (await this.pages(`${this.api}/users/@me/lists`)).map((l, i) => ({ id: l.id, name: l.title, main: i === 0 }));
    },
    async tasks(list) {
      return (await this.pages(`${this.api}/lists/${list}/tasks?showCompleted=false&showHidden=false`))
        .filter((t) => !t.parent && t.status !== 'completed' && !t.deleted)
        .sort((a, b) => (a.position < b.position ? -1 : 1)).map((t) => ({ id: t.id, text: t.title }));
    },
    async add(list, text) { return (await syncFetch(`${this.api}/lists/${list}/tasks`, { method: 'POST', body: { title: text } })).id; },
    done(list, id, done) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'PATCH', body: done ? { status: 'completed' } : { status: 'needsAction', completed: null } }); },
    edit(list, id, text) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'PATCH', body: { title: text } }); },
    remove(list, id) { return syncFetch(`${this.api}/lists/${list}/tasks/${id}`, { method: 'DELETE' }); },
  },
};
// Services still in testing with Microsoft or Google (only their test users can sign in)
// are offered only in an unpacked copy. A copy installed from the Chrome Web Store has
// an update_url in its manifest; an unpacked one doesn't. Set to false once approved.
const SYNC_TESTING = { microsoft: true, google: true };
const fromStore = hasChrome && !!chrome.runtime.getManifest?.().update_url;
const syncOffered = (k) => k === 'todoist' || (!!SYNC_CLIENT_IDS[k] && !(SYNC_TESTING[k] && fromStore));

let todoSync = null;     // { provider, auth, list, listName, lists } while connected
let syncTasks = [];      // [{ id, text, done }]; done ones stay until "Clear done"
let syncProblem = '';     // 'signin' (needs signing in again) or 'offline'
const todoViews = new Set(); // redraw functions of the to-do widgets on the page
const drawTodos = () => todoViews.forEach((f) => f());
const usingSync = () => !!todoSync && syncProblem !== 'signin';
const provider = () => SYNC[todoSync.provider];
function saveSyncConfig() { if (todoSync) cacheSet('todoSync', todoSync); }

// A request to the connected service, signed in. A rejected sign-in is refreshed once.
async function syncFetch(url, opts = {}) {
  const p = provider(), auth = todoSync.auth;
  try {
    return await jsonFetch(url, { ...opts, token: await p.token(auth) });
  } catch (e) {
    if (e.status !== 401 || todoSync.provider === 'todoist') throw e;
    return jsonFetch(url, { ...opts, token: await p.token(auth, true) });
  }
}
const failure = (e) => (e.status === 401 || e.status === 403 ? 'signin' : 'offline');

function setSyncTasks(tasks) {
  syncTasks = tasks;
  cacheSet('todoSyncCache', { key: `${todoSync?.provider}:${todoSync?.list}`, tasks });
  drawTodos();
}
let syncAt = 0, syncing = null;
// Fetches the list's open tasks. Ticked ones from this computer stay listed as done
// until cleared, and new ones still being sent stay too.
function syncRefresh() {
  if (!todoSync) return Promise.resolve();
  if (syncing) return syncing;
  const for_ = `${todoSync.provider}:${todoSync.list}`;
  syncing = provider().tasks(todoSync.list).then((open) => {
    if (!todoSync || `${todoSync.provider}:${todoSync.list}` !== for_) return;
    const ids = new Set(open.map((t) => t.id));
    syncProblem = '';
    syncAt = Date.now();
    setSyncTasks([...open.map((t) => ({ ...t, done: false })), ...syncTasks.filter((t) => (t.done || t.pending) && !ids.has(t.id))]);
  }).catch((e) => { syncProblem = failure(e); drawTodos(); }).finally(() => { syncing = null; syncPanel(); });
  return syncing;
}
// Sends one change. If the service refuses it, the list is fetched again so it shows the truth.
function syncSend(task, fn) {
  if (task.pending) { task.after = [...(task.after || []), fn]; return; } // wait for its id
  fn(task.id).then(() => { if (syncProblem === 'offline') { syncProblem = ''; drawTodos(); } })
    .catch((e) => { syncProblem = failure(e); syncRefresh(); drawTodos(); });
}

// The to-do list's actions, on whichever list is in use.
const todoList = () => (usingSync() ? syncTasks : S.todos);
function todoAdd(text) {
  if (!usingSync()) {
    if (S.todos.length >= TODO_MAX) return null;
    const t = { text, done: false };
    S.todos.push(t); save(); drawTodos(); return t;
  }
  const t = { id: `new-${randomString()}`, text, done: false, pending: true };
  setSyncTasks([...syncTasks.filter((x) => !x.done), t, ...syncTasks.filter((x) => x.done)]);
  const { list } = todoSync;
  provider().add(list, text).then((id) => {
    t.id = id; delete t.pending;
    setSyncTasks(syncTasks);
    for (const fn of t.after || []) syncSend(t, fn);
    delete t.after;
  }).catch((e) => { setSyncTasks(syncTasks.filter((x) => x !== t)); syncProblem = failure(e); drawTodos(); });
  return t;
}
function todoToggle(t) {
  t.done = !t.done;
  if (!usingSync()) { save(); drawTodos(); return; }
  setSyncTasks(syncTasks);
  const { list } = todoSync, done = t.done;
  syncSend(t, (id) => provider().done(list, id, done));
}
function todoEdit(t, text) {
  if (!text) { todoRemove(t); return; }
  t.text = text.slice(0, usingSync() ? 500 : 120);
  if (!usingSync()) { save(); drawTodos(); return; }
  setSyncTasks(syncTasks);
  const { list } = todoSync, value = t.text;
  syncSend(t, (id) => provider().edit(list, id, value));
}
function todoRemove(t) {
  toast('Task deleted', undoRemove(t));
  if (!usingSync()) { S.todos.splice(S.todos.indexOf(t), 1); save(); drawTodos(); return; }
  setSyncTasks(syncTasks.filter((x) => x !== t));
  const { list } = todoSync;
  syncSend(t, (id) => provider().remove(list, id));
}
// Undo for a deleted task: back in its place on this computer's list. A connected
// service has deleted it already, so it's added there again.
function undoRemove(t) {
  const local = !usingSync(), at = todoList().indexOf(t);
  return () => {
    if (local !== !usingSync()) return; // the list changed since
    if (local) { S.todos.splice(Math.min(at, S.todos.length), 0, t); save(); drawTodos(); return; }
    const again = todoAdd(t.text);
    if (again && t.done) todoToggle(again);
  };
}
function todoClearDone() {
  // Done tasks are already completed in the service; this only tidies the widget.
  // Undo puts them back at the end, where done tasks sit anyway.
  const local = !usingSync(), cleared = todoList().filter((t) => t.done);
  toast(`Cleared ${cleared.length} done`, () => {
    if (local !== !usingSync()) return;
    if (local) { S.todos = [...S.todos, ...cleared].slice(0, TODO_MAX); save(); drawTodos(); } else setSyncTasks([...syncTasks, ...cleared]);
  });
  if (local) { S.todos = S.todos.filter((t) => !t.done); save(); drawTodos(); return; }
  setSyncTasks(syncTasks.filter((t) => !t.done));
}

// Connecting from Customize. Chrome's permission prompt has to come straight from the
// click, so it's asked for before anything else.
async function connectSync(key) {
  const p = SYNC[key], note = $('#syncNote');
  const token = key === 'todoist' ? $('#todoistToken').value.trim() : null;
  if (key === 'todoist' && !token) { note.textContent = 'Paste your Todoist API token first.'; return; }
  const allowed = await chrome.permissions.request({ origins: p.origins, ...(key === 'todoist' ? {} : { permissions: ['identity'] }) }).catch(() => false);
  if (!allowed) { note.textContent = `Glass Tab needs permission to reach ${p.name}.`; return; }
  note.textContent = key === 'todoist' ? 'Connecting…' : 'Signing in…';
  const before = todoSync;
  try {
    todoSync = { provider: key, auth: await p.signIn(token), list: '', listName: '', lists: [] };
    const lists = await p.lists();
    // Signing in again keeps the list that was showing.
    const main = (before?.provider === key && lists.find((l) => l.id === before.list)) || lists.find((l) => l.main) || lists[0];
    if (!main) throw syncError(0, 'No lists');
    Object.assign(todoSync, { list: main.id, listName: main.name, lists: lists.map(({ id, name }) => ({ id, name })) });
    if (!(before?.provider === key && before.list === main.id)) syncTasks = [];
    syncProblem = '';
    syncPick = 'local';
    saveSyncConfig();
    await syncRefresh();
    note.textContent = syncProblem ? "Connected, but your tasks didn't load. They'll appear once the service answers." : `Connected. Showing ${main.name}.`;
    if (!S.layout.some((w) => w.k === 'todo')) { setWidgetOn('todo', true); update(); }
  } catch (e) {
    todoSync = before;
    note.textContent = e.status === 401 || e.status === 403
      ? key === 'todoist' ? "Todoist didn't accept that token. Copy it again from Todoist › Settings › Integrations › Developer." : `${p.name} sign-in didn't finish. Try again.`
      : `Couldn't reach ${p.name}. Check your connection and try again.`;
  }
  syncPanel();
  renderWidgets();
}
async function disconnectSync() {
  const was = todoSync;
  todoSync = null; syncTasks = []; syncProblem = '';
  await chrome.storage.local.remove(['todoSync', 'todoSyncCache']).catch(() => {});
  if (was) chrome.permissions.remove({ origins: SYNC[was.provider].origins }).catch(() => {});
  $('#todoistToken').value = '';
  $('#syncNote').textContent = was ? `Disconnected from ${SYNC[was.provider].name}. Your list on this computer is back.` : '';
  syncPanel();
  renderWidgets();
}
function setSyncList(id) {
  const l = todoSync.lists.find((x) => x.id === id);
  if (!l) return;
  Object.assign(todoSync, { list: l.id, listName: l.name });
  saveSyncConfig();
  setSyncTasks([]);
  syncPanel();
  syncRefresh();
}
// Loads the saved connection and its last copy of the tasks, then checks for changes:
// now, every five minutes, and whenever the tab comes back into view.
async function startSync() {
  if (!hasChrome) return;
  const saved = await cacheGet('todoSync');
  if (!saved || !SYNC[saved.provider] || !syncOffered(saved.provider)) return;
  todoSync = saved;
  const cache = await cacheGet('todoSyncCache');
  if (cache?.key === `${saved.provider}:${saved.list}`) syncTasks = cache.tasks.filter((t) => !t.pending);
  drawTodos();
  syncPanel();
  syncRefresh();
  setInterval(() => { if (document.visibilityState === 'visible') syncRefresh(); }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - syncAt > 60 * 1000) syncRefresh(); });
}
// Connecting, disconnecting or switching lists in another tab.
if (hasChrome) chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.todoSync) return;
  const next = changes.todoSync.newValue;
  if (!next) { if (todoSync) { todoSync = null; syncTasks = []; syncProblem = ''; syncPanel(); renderWidgets(); } return; }
  if (todoSync && next.provider === todoSync.provider && next.list === todoSync.list) return;
  todoSync = next; syncTasks = []; syncProblem = '';
  syncPanel(); renderWidgets(); syncRefresh();
});

// To-do: unfinished tasks stay on top, finished ones sink to the bottom and can be
// cleared in one go. Click a task to edit it; empty it to delete. Enter keeps adding.
function todoWidget(size) {
  const list = h('ul', { class: 'todo' });
  const left = h('span', { class: 'muted' });
  const clear = h('button', { class: 'linkish', onclick: todoClearDone });
  const status = h('div', { class: 'muted todo-status' });
  const title = h('h3', {}, 'Today');
  const draw = () => {
    const items = todoList();
    const open = items.filter((t) => !t.done), done = items.filter((t) => t.done);
    // With a service connected, the title is the list's name, like it is there.
    title.textContent = usingSync() ? todoSync.listName : 'Today';
    status.textContent = !todoSync ? '' : syncProblem === 'signin'
      ? `${provider().name} needs you to sign in again, so this is the list on this computer. Open Customize › Widgets › To-do list.`
      : syncProblem === 'offline' ? `Can't reach ${provider().name} right now. Changes will show once it's back.` : '';
    left.textContent = items.length ? (open.length ? `${open.length} left` : 'All done') : '';
    clear.textContent = `Clear ${done.length} done`;
    clear.hidden = !done.length;
    list.replaceChildren(...[...open, ...done].map((t) => {
      const text = h('span', { tabindex: '0', title: 'Click to edit' }, t.text);
      text.addEventListener('click', () => {
        if (text.isContentEditable) return;
        text.contentEditable = 'plaintext-only';
        text.focus();
        getSelection().selectAllChildren(text);
      });
      text.addEventListener('keydown', (e) => {
        if (e.isComposing) return; // Enter picks a word in a Japanese, Chinese or Korean keyboard
        // Enter on a task reached with Tab starts editing it, like a click.
        if (e.key === 'Enter' && !text.isContentEditable) { e.preventDefault(); text.click(); return; }
        if (e.key === 'Enter') { e.preventDefault(); text.blur(); }
        if (e.key === 'Escape') { text.textContent = t.text; text.blur(); }
      });
      text.addEventListener('blur', () => {
        text.contentEditable = 'false';
        const v = text.textContent.trim();
        if (v === t.text) return;
        todoEdit(t, v);
      });
      return h('li', { class: t.done ? 'done' : '' },
        h('button', { class: 'check', 'aria-label': t.done ? 'Mark not done' : 'Mark done', onclick: () => todoToggle(t) }),
        text,
        h('button', { class: 'del', 'aria-label': 'Delete task', onclick: () => todoRemove(t) }, '×'));
    }));
  };
  todoViews.add(draw);
  draw();
  const input = h('input', { placeholder: size === 'S' ? 'Add a task' : 'Add a task and press Enter', maxlength: '120', 'aria-label': 'Add a task' });
  const form = h('form', { onsubmit: (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || !todoAdd(text)) return;
    input.value = '';
    [...list.children].filter((li) => !li.classList.contains('done')).pop()?.scrollIntoView({ block: 'nearest' });
  } }, input);
  return h('div', { class: 'todo-w' }, h('div', { class: 'whead' }, title, left, clear), status, list, form);
}

// Focus timer state lives in chrome.storage.local so every tab shows the same timer.
// The background worker fires the "done" notification even if no tab is open.
// Lengths to choose from: 15-minute steps up to an hour, then 30-minute steps.
const FOCUS_LENGTHS = [15, 30, 45, 60, 90, 120];
const focusSeconds = () => S.focusMinutes * 60;
let focusState = null;
const focusViews = new Set();

function freshFocus(f) {
  const today = new Date().toDateString();
  const s = { endAt: null, left: focusSeconds(), len: focusSeconds(), day: today, done: 0, ...f };
  if (s.day !== today) { s.day = today; s.done = 0; }
  return s;
}
function focusLeft(f) {
  return f.endAt ? Math.max(0, Math.ceil((f.endAt - Date.now()) / 1000)) : f.left;
}
async function setFocus(next) {
  focusState = next;
  await cacheSet('focus', next);
  if (hasChrome && chrome.alarms) {
    if (next.endAt) chrome.alarms.create('focus', { when: next.endAt });
    else chrome.alarms.clear('focus');
  }
  drawFocus();
}
function drawFocus() { focusViews.forEach((draw) => draw()); }

// A short break after a session. Keep in step with BREAK_SECONDS in background.js.
const BREAK_SECONDS = 5 * 60;
function focusWidget(size) {
  const time = h('div', { class: 'focus-time' });
  const start = h('button', { class: 'chip' });
  const reset = h('button', { class: 'chip', onclick: () => setFocus({ ...focusState, brk: false, endAt: null, left: focusSeconds(), len: focusSeconds() }) }, 'Reset');
  const brk = h('button', { class: 'chip', onclick: () => setFocus({ ...focusState, brk: true, back: focusSeconds(), endAt: Date.now() + BREAK_SECONDS * 1000, left: BREAK_SECONDS, len: BREAK_SECONDS }) }, 'Break');
  const title = h('h3', {}, 'Focus');
  // − and + pick the session length while the timer isn't running.
  const step = (dir) => {
    const i = FOCUS_LENGTHS.indexOf(S.focusMinutes);
    const next = FOCUS_LENGTHS[Math.min(FOCUS_LENGTHS.length - 1, Math.max(0, (i < 0 ? 1 : i) + dir))];
    if (next === S.focusMinutes) return;
    S.focusMinutes = next;
    save();
    setFocus({ ...focusState, brk: false, endAt: null, left: focusSeconds(), len: focusSeconds() });
  };
  const less = h('button', { class: 'adj', 'aria-label': 'Shorter session', onclick: () => step(-1) }, '−');
  const more = h('button', { class: 'adj', 'aria-label': 'Longer session', onclick: () => step(1) }, '+');
  const count = h('div', { class: 'muted' });
  start.onclick = () => {
    const f = focusState;
    if (f.endAt) setFocus({ ...f, endAt: null, left: focusLeft(f) });
    else setFocus({ ...f, endAt: Date.now() + f.left * 1000 });
  };
  const el = h('div', { class: 'center' }, title, h('div', { class: 'focus-set' }, size === 'S' ? null : less, time, size === 'S' ? null : more), h('div', { class: 'row' }, start, reset, size === 'M' ? brk : null), size === 'M' ? count : null);
  const draw = () => {
    if (!el.isConnected && focusViews.has(draw) && el.dataset.drawn) { focusViews.delete(draw); return; }
    el.dataset.drawn = '1';
    if (!focusState) return;
    let left = focusLeft(focusState);
    // Without Chrome (preview), finish the session here instead of in the background worker.
    if (!hasChrome && focusState.endAt && left === 0) {
      focusState = freshFocus({ ...focusState, brk: false, endAt: null, left: focusSeconds(), len: focusSeconds(), done: focusState.done + (focusState.brk ? 0 : 1) });
      left = focusSeconds();
    }
    const hrs = Math.floor(left / 3600), mins = Math.floor(left / 60) % 60, secs = String(left % 60).padStart(2, '0');
    time.textContent = hrs ? `${hrs}:${String(mins).padStart(2, '0')}:${secs}` : `${mins}:${secs}`;
    // Lengths can only change before a session starts or after Reset.
    const idle = !focusState.endAt && left === (focusState.len || focusSeconds());
    less.hidden = more.hidden = !idle;
    brk.hidden = !idle;
    title.textContent = focusState.brk ? 'Break' : 'Focus';
    less.disabled = S.focusMinutes <= FOCUS_LENGTHS[0];
    more.disabled = S.focusMinutes >= FOCUS_LENGTHS[FOCUS_LENGTHS.length - 1];
    start.textContent = focusState.endAt ? 'Pause' : 'Start';
    // A tab left open past midnight: yesterday's sessions don't count today.
    const done = focusState.day === new Date().toDateString() ? focusState.done : 0;
    count.textContent = `${done} ${done === 1 ? 'session' : 'sessions'} today`;
  };
  focusViews.add(draw);
  draw();
  return el;
}
setInterval(drawFocus, 1000);

// Large fits three rows of four; the rows spread out to fill the widget, so a shorter
// list (Chrome only knows the sites you visit often) doesn't leave a gap at the bottom.
// Top sites shows Chrome's most visited; Pinned sites shows the ones you added yourself.
const PIN_MAX = 12;
const siteName = (url) => new URL(url).hostname.replace(/^www\./, '');
const sameSite = (a, b) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
const pinnedWidget = (size) => sitesWidget(size, true);
function sitesWidget(size, pinnedOnly = false) {
  const limit = size === 'L' ? 12 : 4;
  const grid = h('div', { class: 'sites' });
  const el = h('div', { class: 'sites-w' });
  const tile = (s, pinned) => {
    const name = s.title || siteName(s.url);
    const a = h('a', { class: 'site', href: s.url, title: name }, h('img', { src: hasChrome ? favicon(s.url) : '', alt: '' }), h('span', {}, name));
    if (!pinned) return a;
    return h('div', { class: 'site-box' }, a, h('button', { class: 'unpin', 'aria-label': `Remove ${name}`, title: 'Remove', onclick: (e) => { e.stopPropagation(); unpinSite(s); } }, '×'));
  };
  const draw = (top) => {
    const pins = pinnedOnly ? S.pins.slice(0, limit) : [];
    const rest = pinnedOnly ? [] : top.slice(0, limit);
    if (!pins.length && !rest.length) {
      grid.className = 'muted';
      grid.textContent = pinnedOnly ? 'Add the sites you use most, and they stay right here.'
        : hasChrome ? 'Sites you visit often show up here.' : 'Available when installed in Chrome.';
      return;
    }
    grid.className = 'sites';
    grid.replaceChildren(...pins.map((p) => tile(p, true)), ...rest.map((s) => tile(s, false)));
  };
  const show = () => {
    refill(el, h('div', { class: 'whead' }, h('h3', {}, pinnedOnly ? 'Pinned sites' : 'Top sites'),
      pinnedOnly && S.pins.length < PIN_MAX ? h('button', { class: 'linkish', onclick: (e) => { e.stopPropagation(); edit(); } }, 'Add site') : null), grid);
    if (!pinnedOnly && hasChrome && chrome.topSites) chrome.topSites.get(draw); else draw([]);
  };
  // Adding a site: its address, and in bigger sizes a name for it.
  const edit = () => {
    const url = h('input', { placeholder: 'Website, like example.com', maxlength: '300', 'aria-label': 'Website' });
    const name = h('input', { placeholder: 'Name (optional)', maxlength: '40', 'aria-label': 'Name' });
    const note = h('div', { class: 'muted' });
    refill(el, h('form', { class: 'pin-form', onsubmit: (e) => {
      e.preventDefault();
      const added = pinSite(url.value, name.value);
      if (added === true) { show(); return; }
      note.textContent = added;
    } }, h('h3', {}, 'Add a site'), url, size === 'S' ? null : name, note,
    h('div', { class: 'row' }, h('button', { class: 'chip' }, 'Add'), h('button', { class: 'chip', type: 'button', onclick: show }, 'Cancel'))));
    url.focus();
  };
  show();
  return el;
}
// Returns true, or what's wrong.
function pinSite(text, title) {
  let v = text.trim();
  if (!v) return 'Type a website first.';
  // "localhost:3000" and "example.com:8080" are sites with a port, not a scheme.
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(v)) v = urlFor(v);
  let u;
  try { u = new URL(v); } catch { return "That doesn't look like a website."; }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || !u.hostname.includes('.') && u.hostname !== 'localhost') return "That doesn't look like a website.";
  if (S.pins.some((p) => sameSite(p.url, u.href))) return 'That site is already pinned.';
  if (S.pins.length >= PIN_MAX) return `You can pin up to ${PIN_MAX} sites.`;
  S.pins = [...S.pins, { url: u.href, title: title.trim().slice(0, 40) }];
  save();
  renderWidgets();
  return true;
}
function unpinSite(s) {
  const before = S.pins;
  S.pins = S.pins.filter((p) => p !== s);
  save();
  renderWidgets();
  toast(`${s.title || siteName(s.url)} removed`, () => { S.pins = before; save(); renderWidgets(); });
}

function recentWidget(size) {
  const list = h('div', {});
  if (hasChrome && chrome.sessions) {
    chrome.sessions.getRecentlyClosed({ maxResults: 10 }, (items) => {
      // Skip closed new tab pages: they're not worth reopening. A closed window shows
      // as one line and reopens with all its tabs.
      const web = (t) => /^https?:/.test(t?.url || '');
      const shown = items.filter((i) => web(i.tab) || i.window?.tabs?.some(web)).slice(0, size === 'L' ? 7 : 3);
      if (!shown.length) { list.textContent = 'Nothing closed yet.'; return; }
      list.replaceChildren(...shown.map(({ tab, window: w }) => {
        if (tab) return h('button', { class: 'recent', title: tab.url, onclick: () => chrome.sessions.restore(tab.sessionId) },
          h('img', { src: favicon(tab.url), alt: '' }), h('span', {}, tab.title || tab.url));
        const first = w.tabs.find(web), n = w.tabs.length;
        return h('button', { class: 'recent', title: w.tabs.map((t) => t.title || t.url).join('\n'), onclick: () => chrome.sessions.restore(w.sessionId) },
          h('img', { src: favicon(first.url), alt: '' }), h('span', {}, `Window · ${n} ${n === 1 ? 'tab' : 'tabs'} · ${first.title || first.url}`));
      }));
    });
  } else list.textContent = 'Available when installed in Chrome.';
  return h('div', {}, h('h3', {}, 'Recently closed'), list);
}

function quoteWidget() {
  const [text, who] = todaysQuote();
  return h('div', { class: 'quote-w' }, h('div', { class: 'quote' }, `"${text}"`), h('div', { class: 'muted' }, who));
}

// Notes: one free-form page, saved as you type.
function notesWidget(size) {
  const area = h('textarea', { placeholder: 'Jot something down…', maxlength: String(NOTES_MAX), 'aria-label': 'Notes', spellcheck: 'true' });
  area.value = S.notes;
  const count = h('span', { class: 'muted' });
  const showCount = () => {
    count.textContent = hasChrome && tooBigToSync('notes') ? 'Saved on this computer only (too long to sync)'
      : S.notes.length > NOTES_MAX - 500 ? `${NOTES_MAX - S.notes.length} left` : '';
  };
  area.addEventListener('input', () => {
    const was = S.notes;
    S.notes = area.value; showCount(); save();
    // Deleting a good chunk at once (or clearing it) offers Undo; typing on puts it away.
    if (was.length - S.notes.length >= 20) {
      toast('Deleted from notes', () => { S.notes = was; area.value = was; showCount(); save(); }, 'notes');
    } else if (toastKind === 'notes') closeToast();
  });
  showCount();
  return h('div', { class: 'notes-w' }, h('div', { class: 'whead' }, h('h3', {}, 'Notes'), count), area);
}

// Countdowns to dates the user picks, like an exam, a trip or a birthday. Up to
// COUNTDOWN_MAX; one that repeats every year (a birthday) counts to the next one.
function countdownDays(c) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let target = new Date(`${c.date}T00:00`);
  if (c.yearly) {
    // Built from the month and day each time, so February 29 lands on the next leap day
    // (and on March 1 in other years).
    const on = (y) => new Date(y, target.getMonth(), target.getDate());
    target = on(today.getFullYear()) < today ? on(today.getFullYear() + 1) : on(today.getFullYear());
  }
  return { target, days: Math.round((target - today) / 864e5) };
}
function countdownWidget(size) {
  const el = h('div', { class: 'cd-w' });
  const editBtn = (text) => h('button', { class: text === 'Edit' ? 'linkish' : 'chip', onclick: (e) => { e.stopPropagation(); edit(); } }, text);
  const draw = () => {
    // Soonest first; dates that have passed go after the ones still coming.
    const list = S.countdowns.filter((c) => c.date).map((c) => ({ ...c, ...countdownDays(c) }))
      .sort((x, y) => (x.days < 0) - (y.days < 0) || Math.abs(x.days) - Math.abs(y.days));
    if (!list.length) { refill(el, h('h3', {}, 'Countdown'), editBtn('Set a date')); return; }
    const say = (days) => (days === 0 ? 'Today' : `${Math.abs(days)} ${Math.abs(days) === 1 ? 'day' : 'days'}${days < 0 ? ' ago' : ''}`);
    if (size === 'M' && list.length > 1) {
      refill(el, h('div', { class: 'whead' }, h('h3', {}, 'Countdowns'), editBtn('Edit')),
        h('div', { class: 'cd-list' }, ...list.slice(0, 3).flatMap((c) => [h('span', {}, c.title || 'Countdown'), h('b', {}, say(c.days))])));
      return;
    }
    const { title, target, days } = list[0];
    const today = new Date();
    const big = days === 0 ? 'Today' : String(Math.abs(days));
    const unit = days === 0 ? '' : `${Math.abs(days) === 1 ? 'day' : 'days'}${days < 0 ? ' ago' : ''}`;
    const when = target.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: target.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
    const weeks = days > 13 ? `${Math.floor(days / 7)} weeks${days % 7 ? `, ${days % 7} ${days % 7 === 1 ? 'day' : 'days'}` : ''}` : null;
    refill(el,
      h('div', { class: 'whead' }, h('h3', {}, title || 'Countdown'), editBtn('Edit')),
      h('div', { class: 'cd-num' }, big, h('span', {}, ` ${unit}`)),
      ...(size === 'M' ? [h('div', { class: 'muted' }, [when, weeks].filter(Boolean).join(' · '))] : []));
  };
  const edit = () => {
    const rows = h('div', { class: 'cd-rows' });
    const addRow = (c = { title: '', date: '', yearly: false }) => {
      const row = h('div', { class: 'cd-row' },
        h('input', { placeholder: 'What for?', maxlength: '40', value: c.title, 'aria-label': 'What for?' }),
        h('div', { class: 'row' },
          h('input', { type: 'date', value: c.date, 'aria-label': 'Date' }),
          h('label', { class: 'cd-yearly', title: 'Repeats every year, like a birthday' }, h('input', { type: 'checkbox', ...(c.yearly ? { checked: '' } : {}) }), 'Yearly'),
          h('button', { type: 'button', class: 'linkish', 'aria-label': 'Remove', onclick: () => { row.remove(); more.hidden = false; } }, '×')));
      rows.append(row);
      more.hidden = rows.children.length >= COUNTDOWN_MAX;
      return row;
    };
    const more = h('button', { class: 'linkish', type: 'button', onclick: () => addRow().querySelector('input').focus() }, 'Add another');
    refill(el, h('form', { class: 'cd-form', onsubmit: (e) => {
      e.preventDefault();
      S.countdowns = [...rows.children].map((r) => {
        const [title, date, yearly] = r.querySelectorAll('input');
        return { title: title.value.trim(), date: date.value, yearly: yearly.checked };
      }).filter((c) => c.date);
      save();
      draw();
    } }, rows, more, h('div', { class: 'row' }, h('button', { class: 'chip' }, 'Save'), h('button', { class: 'chip', type: 'button', onclick: draw }, 'Cancel'))));
    (S.countdowns.length ? S.countdowns : [undefined]).forEach((c) => addRow(c));
    rows.querySelector('input').focus();
  };
  draw();
  return el;
}

// ---------- world clocks ----------
// The time in other cities. Cities are found with the same lookup as Weather, which also
// gives each one's time zone; a time zone name like "Asia/Tokyo" works offline too.
const clockViews = new Set();
let clocksMinute = '';
function drawClocks() {
  const m = `${Math.floor(Date.now() / 60e3)}${S.hour24}`; // and at once when 24-hour time is switched
  if (m === clocksMinute) return;
  clocksMinute = m;
  clockViews.forEach((f) => f());
}
// Hours ahead of (or behind) this computer, and whether it's already tomorrow there.
function zoneInfo(tz, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(now).map((x) => [x.type, +x.value]));
  const there = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  const here = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes());
  const mins = Math.round((there - here) / 60e3);
  const days = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  const off = Math.abs(mins), hm = `${Math.floor(off / 60)}${off % 60 ? `:${String(off % 60).padStart(2, '0')}` : ''}h`;
  return {
    time: now.toLocaleTimeString(undefined, { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: !S.hour24 }),
    day: days > 0 ? 'Tomorrow' : days < 0 ? 'Yesterday' : 'Today',
    diff: mins === 0 ? 'Same time' : `${mins > 0 ? '+' : '−'}${hm}`,
  };
}
const ZONES = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
async function findZone(text) {
  const t = text.trim(), want = t.toLowerCase().replace(/\s+/g, '_');
  // A time zone name typed in full ("Asia/Tokyo"), even one Chrome lists under an older name.
  if (t.includes('/') && validZone(t)) return { name: t.split('/').pop().replace(/_/g, ' '), tz: t };
  const zone = ZONES.find((z) => z.split('/').pop().toLowerCase() === want);
  if (zone) return { name: zone.split('/').pop().replace(/_/g, ' '), tz: zone };
  const c = await findCity(t);
  if (!validZone(c.tz)) throw new Error('No time zone');
  return { name: c.name, tz: c.tz };
}
function clocksWidget(size) {
  const el = h('div', { class: 'wc-w' });
  const editBtn = (text) => h('button', { class: text === 'Edit' ? 'linkish' : 'chip', onclick: (e) => { e.stopPropagation(); edit(); } }, text);
  const draw = () => {
    if (el.querySelector('form')) return; // never under someone typing
    if (!S.clocks.length) { refill(el, h('h3', {}, 'World clocks'), editBtn('Add a city')); return; }
    if (size === 'S') {
      const c = S.clocks[0], z = zoneInfo(c.tz);
      refill(el, h('div', { class: 'whead' }, h('h3', {}, c.name), editBtn('Edit')),
        h('div', { class: 'cd-num wc-big' }, z.time), h('div', { class: 'muted' }, `${z.day} · ${z.diff}`));
      return;
    }
    refill(el, h('div', { class: 'whead' }, h('h3', {}, 'World clocks'), editBtn('Edit')),
      h('div', { class: 'wc-list' }, ...S.clocks.slice(0, size === 'M' ? 2 : 6).flatMap((c) => {
        const z = zoneInfo(c.tz);
        return [h('div', { class: 'wc-name' }, h('span', {}, c.name), h('small', {}, `${z.day} · ${z.diff}`)), h('b', {}, z.time)];
      })));
  };
  // Editing: the cities so far, each with ×, and a box that suggests places as you type.
  // Picking a suggestion adds it straight away; Enter adds the best match.
  const edit = () => {
    const rows = h('div', { class: 'wc-rows' });
    const note = h('p', { class: 'note', 'aria-live': 'polite' });
    const list = h('datalist', { id: 'wcList' });
    const input = h('input', { placeholder: 'Add a city, like Tokyo', maxlength: '60', list: 'wcList', autocomplete: 'off', 'aria-label': 'Add a city' });
    const picks = new Map(); // suggestion text → { name, tz }
    let picksFor = ''; // what was typed when the suggestions came
    const drawRows = () => {
      rows.replaceChildren(...S.clocks.map((c, i) => h('div', { class: 'row wc-row' }, h('span', {}, c.name),
        h('button', { type: 'button', class: 'linkish', 'aria-label': `Remove ${c.name}`, onclick: () => { S.clocks = S.clocks.filter((_, j) => j !== i); save(); drawRows(); } }, '×'))));
      const full = S.clocks.length >= CLOCKS_MAX;
      input.disabled = full;
      input.placeholder = full ? `${CLOCKS_MAX} cities is the most` : S.clocks.length ? 'Add another city' : 'Add a city, like Tokyo';
    };
    const add = (c) => {
      if (!S.clocks.some((x) => x.tz === c.tz && x.name === c.name)) S.clocks = [...S.clocks, { name: c.name.slice(0, 40), tz: c.tz }].slice(0, CLOCKS_MAX);
      save();
      input.value = '';
      picks.clear();
      list.replaceChildren();
      note.textContent = `Added ${c.name}.`;
      drawRows();
      input.focus();
    };
    let timer;
    input.addEventListener('input', () => {
      const q = input.value.trim();
      if (picks.has(q)) { add(picks.get(q)); return; } // a suggestion was picked
      clearTimeout(timer);
      note.textContent = '';
      if (q.length < 2) return;
      timer = setTimeout(async () => {
        const found = [];
        try {
          const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.split(',')[0])}&count=8`)).json();
          for (const r of j.results || []) if (validZone(r.timezone)) found.push([[r.name, r.admin1, r.country].filter(Boolean).join(', '), { name: r.name, tz: r.timezone }]);
        } catch {} // offline: time zone names still work
        const want = q.toLowerCase().replace(/\s+/g, '_');
        for (const z of ZONES.filter((z) => z.includes('/') && (z.toLowerCase().startsWith(want) || z.split('/').pop().toLowerCase().startsWith(want))).slice(0, 4)) {
          found.push([z.replace(/_/g, ' '), { name: z.split('/').pop().replace(/_/g, ' '), tz: z }]);
        }
        if (input.value.trim() !== q) return; // typed more since
        picks.clear();
        picksFor = q;
        for (const [label, c] of found) if (!picks.has(label)) picks.set(label, c);
        list.replaceChildren(...[...picks.keys()].map((label) => h('option', { value: label })));
      }, 200);
    });
    const done = () => { clearTimeout(timer); refill(el); draw(); };
    refill(el, h('form', { class: 'cd-form', onsubmit: async (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) { done(); return; }
      if (picks.size && picksFor === q) { add(picks.values().next().value); return; }
      note.textContent = 'Finding…';
      try { add(await findZone(q)); } catch { note.textContent = `Couldn't find ${q}. Check the spelling, or add the country.`; }
    } }, rows, input, list, note, h('div', { class: 'row' }, h('button', { class: 'chip', type: 'button', onclick: done }, 'Done'))));
    drawRows();
    input.focus();
  };
  clockViews.add(draw);
  draw();
  return el;
}

// ---------- calendar ----------
// Reads Google Calendar or iCloud through the calendar's private iCal link, so no
// sign-in is needed and nothing leaves this computer. The link is kept in local
// storage only (not synced), because anyone with it can read the calendar.
// Each calendar service Glass Tab can read, by the address its links use.
const CAL_SERVICES = [
  { cal: 'google', origin: 'https://calendar.google.com/*', host: /^calendar\.google\.com$/ },
  { cal: 'icloud', origin: 'https://*.icloud.com/*', host: /(^|\.)icloud\.com$/ },
  { cal: 'office', origin: 'https://outlook.office365.com/*', host: /^outlook\.office365\.com$/ },
  { cal: 'outlook', origin: 'https://outlook.live.com/*', host: /^outlook\.live\.com$/ },
];
const calService = (u) => { try { const host = new URL(u).hostname; return CAL_SERVICES.find((x) => x.host.test(host)); } catch { return null; } };

// Minimal iCal reader: events, all-day events, time zones, moved or cancelled single
// events in a series, and the common repeat rules (daily, weekly by weekday, monthly by
// date or by weekday like "2nd Tuesday", yearly; count/until/except).
const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const WINDOWS_ZONES = {
  'Eastern Standard Time': 'America/New_York', 'Central Standard Time': 'America/Chicago', 'Mountain Standard Time': 'America/Denver',
  'US Mountain Standard Time': 'America/Phoenix', 'Pacific Standard Time': 'America/Los_Angeles', 'Alaskan Standard Time': 'America/Anchorage',
  'Hawaiian Standard Time': 'Pacific/Honolulu', 'Atlantic Standard Time': 'America/Halifax', 'Newfoundland Standard Time': 'America/St_Johns',
  'Canada Central Standard Time': 'America/Regina', 'Mexico Standard Time': 'America/Mexico_City', 'SA Pacific Standard Time': 'America/Bogota',
  'E. South America Standard Time': 'America/Sao_Paulo', 'Argentina Standard Time': 'America/Argentina/Buenos_Aires',
  'GMT Standard Time': 'Europe/London', 'Greenwich Standard Time': 'Atlantic/Reykjavik', 'UTC': 'UTC', 'W. Europe Standard Time': 'Europe/Berlin',
  'Romance Standard Time': 'Europe/Paris', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw',
  'GTB Standard Time': 'Europe/Bucharest', 'FLE Standard Time': 'Europe/Kiev', 'E. Europe Standard Time': 'Europe/Chisinau',
  'Russian Standard Time': 'Europe/Moscow', 'Turkey Standard Time': 'Europe/Istanbul', 'Israel Standard Time': 'Asia/Jerusalem',
  'South Africa Standard Time': 'Africa/Johannesburg', 'Egypt Standard Time': 'Africa/Cairo', 'Arabian Standard Time': 'Asia/Dubai',
  'India Standard Time': 'Asia/Kolkata', 'Pakistan Standard Time': 'Asia/Karachi', 'Bangladesh Standard Time': 'Asia/Dhaka',
  'SE Asia Standard Time': 'Asia/Bangkok', 'Singapore Standard Time': 'Asia/Singapore', 'China Standard Time': 'Asia/Shanghai',
  'Taipei Standard Time': 'Asia/Taipei', 'Tokyo Standard Time': 'Asia/Tokyo', 'Korea Standard Time': 'Asia/Seoul',
  'AUS Eastern Standard Time': 'Australia/Sydney', 'E. Australia Standard Time': 'Australia/Brisbane', 'Cen. Australia Standard Time': 'Australia/Adelaide',
  'W. Australia Standard Time': 'Australia/Perth', 'New Zealand Standard Time': 'Pacific/Auckland',
};
function parseICS(text, from, to) {
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
  const out = [], events = [];
  let ev = null;
  // A wall-clock time in a named time zone, as the real moment. Outlook uses Windows
  // names for the common zones; a zone Chrome still doesn't know falls back to this
  // computer's time.
  const zoned = (y, mo, d, hh, mm, ss, tz) => {
    const wall = Date.UTC(y, mo, d, hh, mm, ss);
    tz = WINDOWS_ZONES[tz] || tz;
    try {
      const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      const offset = (t) => { const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t; };
      return new Date(wall - offset(wall - offset(wall)));
    } catch { return new Date(y, mo, d, hh, mm, ss); }
  };
  const toDate = (v, params) => {
    const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
    if (!m) return null;
    const [, y, mo, d, hh, mm, ss, z] = m;
    if (!hh) return { date: new Date(+y, mo - 1, +d), allDay: true };
    const tz = params.match(/TZID="?([^";:]+)/)?.[1];
    const date = z ? new Date(Date.UTC(+y, mo - 1, +d, +hh, +mm, +ss)) : tz ? zoned(+y, mo - 1, +d, +hh, +mm, +ss, tz) : new Date(+y, mo - 1, +d, +hh, +mm, +ss);
    return { date, allDay: /VALUE=DATE(;|$)/.test(params) };
  };
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { ev = { ex: [] }; continue; }
    if (line === 'END:VEVENT') { if (ev?.start) events.push(ev); ev = null; continue; }
    if (!ev) continue;
    const i = line.indexOf(':');
    const [name, ...rest] = line.slice(0, i).split(';');
    const params = rest.join(';'), value = line.slice(i + 1);
    if (name === 'SUMMARY') ev.title = value.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ');
    else if (name === 'DTSTART') ev.start = toDate(value, params);
    else if (name === 'DTEND') ev.end = toDate(value, params)?.date;
    else if (name === 'RRULE') ev.rule = Object.fromEntries(value.split(';').map((kv) => kv.split('=')));
    else if (name === 'EXDATE') value.split(',').forEach((v) => { const d = toDate(v, params); if (d) ev.ex.push(d.date.getTime()); });
    else if (name === 'UID') ev.uid = value;
    else if (name === 'RECURRENCE-ID') ev.moved = toDate(value, params)?.date.getTime();
    else if (name === 'STATUS' && value === 'CANCELLED') ev.cancelled = true;
    else if (name === 'URL' && /^https?:\/\//i.test(value)) ev.url = value;
  }
  // One meeting in a series that was moved or cancelled comes as its own event. It
  // replaces that day's meeting from the series.
  const moved = new Map();
  for (const e of events) if (e.moved != null && e.uid) moved.set(e.uid, [...(moved.get(e.uid) || []), e.moved]);
  for (const e of events) {
    if (e.moved != null) { delete e.rule; expand(e); } else expand({ ...e, ex: [...e.ex, ...(moved.get(e.uid) || [])] });
  }
  function expand(e) {
    if (e.cancelled) return;
    const len = (e.end || e.start.date) - e.start.date;
    const add = (d) => { if (d >= from - len && d < to && !e.ex.includes(d.getTime())) out.push({ title: e.title || '(No title)', start: d, end: new Date(+d + len), allDay: e.start.allDay, ...(e.url ? { url: e.url } : {}) }); };
    const r = e.rule;
    if (!r) { add(e.start.date); return; }
    const step = +(r.INTERVAL || 1), until = r.UNTIL ? toDate(r.UNTIL, '').date : null;
    let left = r.COUNT ? +r.COUNT : Infinity;
    if (r.FREQ === 'MONTHLY') { monthly(e, r, step, until, left, add); return; }
    const days = r.BYDAY ? r.BYDAY.split(',').map((x) => WEEKDAYS.indexOf(x.slice(-2))) : null;
    let d = new Date(e.start.date);
    // Old daily or weekly repeats with no count: jump straight to the coming week.
    const period = { DAILY: 1, WEEKLY: 7 }[r.FREQ] * step;
    if (period && left === Infinity && d < from) d.setDate(d.getDate() + Math.floor((from - d) / (period * 864e5)) * period);
    for (let n = 0; n < 5000 && left > 0; n++) {
      if (until && d > until) break;
      if (d >= to) break;
      if (r.FREQ === 'WEEKLY' && days) {
        // Walk each day of this week, then jump ahead by the interval.
        const weekStart = new Date(d); weekStart.setDate(d.getDate() - d.getDay());
        for (let k = 0; k < 7 && left > 0; k++) {
          const day = new Date(weekStart); day.setDate(weekStart.getDate() + k);
          if (day < e.start.date || !days.includes(k)) continue;
          if ((until && day > until) || day >= to) break;
          add(day); left--;
        }
        d = new Date(weekStart);
        d.setDate(weekStart.getDate() + 7 * step);
        continue;
      }
      add(new Date(d)); left--;
      if (r.FREQ === 'DAILY') d.setDate(d.getDate() + step);
      else if (r.FREQ === 'WEEKLY') d.setDate(d.getDate() + 7 * step);
      else if (r.FREQ === 'YEARLY') d.setFullYear(d.getFullYear() + step);
      else break;
    }
  }
  // Monthly repeats, month by month: on a date ("the 15th", "the last day") or on a
  // weekday ("2nd Tuesday", "last Friday"). Months without that day are skipped.
  function monthly(e, r, step, until, left, add) {
    const s = e.start.date;
    const byDay = r.BYDAY?.split(',').map((x) => ({ nth: parseInt(x, 10) || 0, wd: WEEKDAYS.indexOf(x.slice(-2)) }));
    const byDate = r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : [s.getDate()];
    for (let m = 0; m < 5000 * step && left > 0; m += step) {
      const y = s.getFullYear(), mo = s.getMonth() + m, last = new Date(y, mo + 1, 0).getDate();
      const first = new Date(y, mo, 1);
      if (first >= to || (until && first > until)) return;
      let dates;
      if (byDay) {
        dates = byDay.flatMap(({ nth, wd }) => {
          const all = [];
          for (let d = 1; d <= last; d++) if (new Date(y, mo, d).getDay() === wd) all.push(d);
          return nth ? [all[nth > 0 ? nth - 1 : all.length + nth]] : all;
        });
      } else dates = byDate.map((d) => (d < 0 ? last + d + 1 : d));
      dates = [...new Set(dates.filter((d) => d >= 1 && d <= last))].sort((a, b) => a - b);
      if (r.BYSETPOS) dates = r.BYSETPOS.split(',').map((p) => dates[+p > 0 ? +p - 1 : dates.length + +p]).filter(Boolean);
      for (const day of dates) {
        const d = new Date(y, mo, day, s.getHours(), s.getMinutes(), s.getSeconds());
        if (d < s) continue;
        if ((until && d > until) || d >= to) return;
        add(d);
        if (--left <= 0) return;
      }
    }
  }
  return out;
}

// Signing in instead of pasting links: every calendar on a Google or Microsoft account,
// read only. It reuses the to-do sync sign-in (same app registrations) with a calendar
// permission instead of a tasks one. Sign-in details stay in local storage (calSignIn).
// iCloud has no sign-in for apps, so it still needs links.
const localDay = (s) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const CAL_ACCOUNTS = {
  google: Object.assign(Object.create(SYNC.google), {
    name: 'Google Calendar',
    origins: ['https://www.googleapis.com/*'],
    scope: 'https://www.googleapis.com/auth/calendar.readonly',
    api: 'https://www.googleapis.com/calendar/v3',
    save() { cacheSet('calSignIn', calSignIn); },
    // The calendars ticked in Google Calendar's sidebar, repeats already expanded by Google.
    async events(from, to) {
      const cals = (await calFetch('google', `${this.api}/users/me/calendarList?maxResults=250`)).items || [];
      const q = new URLSearchParams({ timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
      const lists = await Promise.all(cals.filter((c) => c.selected).map((c) => calFetch('google', `${this.api}/calendars/${encodeURIComponent(c.id)}/events?${q}`)));
      return lists.flatMap((r) => r.items || []).filter((e) => e.status !== 'cancelled' && e.start).map((e) => ({
        title: e.summary || '(No title)', allDay: !!e.start.date, cal: 'google',
        start: e.start.date ? localDay(e.start.date) : new Date(e.start.dateTime),
        end: e.end.date ? localDay(e.end.date) : new Date(e.end.dateTime),
        ...(e.htmlLink ? { url: e.htmlLink } : {}),
      }));
    },
  }),
  // Outlook and Office 365 calendars through Microsoft Graph. Graph gives times in UTC.
  microsoft: Object.assign(Object.create(SYNC.microsoft), {
    name: 'Outlook',
    origins: ['https://graph.microsoft.com/*', 'https://login.microsoftonline.com/*'],
    scope: 'Calendars.Read offline_access',
    graph: 'https://graph.microsoft.com/v1.0/me',
    save() { cacheSet('calSignIn', calSignIn); },
    async events(from, to) {
      const all = async (url) => {
        const out = [];
        for (let i = 0; url && i < 10; i++) { const r = await calFetch('microsoft', url); out.push(...r.value); url = r['@odata.nextLink']; }
        return out;
      };
      const cals = await all(`${this.graph}/calendars?$select=id`);
      const q = `startDateTime=${from.toISOString()}&endDateTime=${to.toISOString()}&$top=100&$select=subject,start,end,isAllDay,isCancelled,webLink`;
      const lists = await Promise.all(cals.map((c) => all(`${this.graph}/calendars/${encodeURIComponent(c.id)}/calendarView?${q}`)));
      return lists.flat().filter((e) => !e.isCancelled).map((e) => ({
        title: e.subject || '(No title)', allDay: !!e.isAllDay, cal: 'outlook',
        start: e.isAllDay ? localDay(e.start.dateTime) : new Date(`${e.start.dateTime.replace(/Z$/, '')}Z`),
        end: e.isAllDay ? localDay(e.end.dateTime) : new Date(`${e.end.dateTime.replace(/Z$/, '')}Z`),
        ...(e.webLink ? { url: e.webLink } : {}),
      }));
    },
  }),
};
let calSignIn = {};          // { google: auth, microsoft: auth } for the accounts signed in
const calProblem = new Set(); // accounts whose sign-in needs the user again
// A request to a signed-in calendar account. A rejected sign-in is refreshed once.
async function calFetch(k, url) {
  const p = CAL_ACCOUNTS[k], auth = calSignIn[k];
  try { return await jsonFetch(url, { token: await p.token(auth) }); } catch (e) {
    if (e.status !== 401) throw e;
    return jsonFetch(url, { token: await p.token(auth, true) });
  }
}
const calAccounts = () => Object.keys(calSignIn).filter((k) => CAL_ACCOUNTS[k] && syncOffered(k));

const calLink = (u) => u.trim().replace(/^webcal:/i, 'https:');
// Each link and account loads on its own, so one broken one doesn't hide the others.
// Offline, the last events Glass Tab saw are shown instead, marked as not up to date.
async function getCalendar() {
  const links = ((await cacheGet('calLinks')) || []).map(calLink).filter(Boolean);
  calSignIn = (await cacheGet('calSignIn')) || {};
  const accounts = calAccounts();
  if (!links.length && !accounts.length) return null;
  const cached = await cacheGet('calCache'), key = `v4|${accounts.join()}|${links.join()}`;
  const fromCache = (c) => ({ events: c.events.map((x) => ({ ...x, start: new Date(x.start), end: new Date(x.end) })).filter((x) => +x.end > Date.now() || x.allDay), failed: c.failed || 0, at: c.at });
  if (cached && cached.key === key && Date.now() - cached.at < 15 * 60e3) return fromCache(cached);
  const from = new Date(); from.setHours(0, 0, 0, 0);
  const to = new Date(+from + 8 * 864e5);
  // Each event remembers which service it came from, so a click can open it there.
  const lists = await Promise.allSettled(links.map(async (u) => {
    const r = await fetch(u, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const cal = calService(u)?.cal || 'google';
    return parseICS(await r.text(), from, to).map((x) => ({ ...x, cal }));
  }).concat(accounts.map((k) => CAL_ACCOUNTS[k].events(from, to).then((list) => { calProblem.delete(k); return list; }, (e) => {
    if (e.status === 401 || e.status === 403) calProblem.add(k);
    throw e;
  }))));
  if (accounts.length) syncPanel();
  const failed = lists.filter((x) => x.status === 'rejected').length;
  if (failed === lists.length) {
    if (cached?.key === key) return { ...fromCache(cached), stale: true };
    throw new Error('Calendar not loaded');
  }
  const now = Date.now();
  const events = lists.flatMap((x) => x.value || []).filter((x) => +x.end > now || x.allDay).sort((a, b) => a.start - b.start || a.allDay - b.allDay);
  // Chrome storage can't hold dates (they come back empty), so store them as numbers.
  cacheSet('calCache', { key, at: now, failed, events: events.map((x) => ({ ...x, start: +x.start, end: +x.end })) });
  return { events, failed, at: now };
}

function calendarWidget(size) {
  const body = h('div', { class: 'cal' }, 'Loading…');
  const today = new Date();
  const head = h('div', { class: 'whead' }, h('h3', {}, 'Calendar'), h('span', { class: 'muted' }, today.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })));
  const time = (e) => (e.allDay ? 'All day' : e.start.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
  const dayName = (d) => {
    const t = new Date(); t.setHours(0, 0, 0, 0);
    const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - t) / 864e5);
    return diff <= 0 ? 'Today' : diff === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  };
  const row = (e) => h('a', { class: 'cal-ev', href: eventLink(e), title: e.title }, h('span', { class: 'cal-t' }, time(e)), h('span', { class: 'cal-n' }, e.title));
  getCalendar().then((got) => {
    if (!got) {
      body.replaceChildren(h('button', { class: 'chip', onclick: (e) => { e.stopPropagation(); openCalendarSettings(); } }, 'Link a calendar'));
      return;
    }
    const { events, failed, stale, at } = got;
    // Say when some of it is missing or not up to date, under the title.
    const note = stale ? `Offline · as of ${new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
      : failed ? `${failed} ${failed === 1 ? "calendar couldn't" : "calendars couldn't"} load` : '';
    if (note) head.after(h('div', { class: 'muted cal-note', title: failed && !stale ? 'Check the links in Customize › Widgets › Calendar' : '' }, note));
    if (!events.length) { body.textContent = 'Nothing coming up this week.'; return; }
    if (size === 'S') { body.replaceChildren(h('a', { class: 'cal-ev cal-one', href: eventLink(events[0]), title: events[0].title }, h('div', { class: 'muted' }, `Next · ${dayName(events[0].start)}`), h('div', { class: 'cal-next' }, events[0].title), h('div', { class: 'muted' }, time(events[0])))); return; }
    // Medium: the next three events; Large: the coming week. Both grouped by day.
    const groups = new Map();
    for (const e of size === 'M' ? events.slice(0, 3) : events) { const k = dayName(e.start); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
    body.className = 'cal cal-l';
    body.replaceChildren(...[...groups].flatMap(([k, list]) => [h('div', { class: 'cal-day' }, k), ...list.map((e) => row(e))]));
  }).catch(() => { body.textContent = "Couldn't load your calendar. Check the link in Customize."; });
  return h('div', { class: 'cal-w' }, head, body);
}

// Clicking an event opens it: the event's own link if the calendar gives one, otherwise
// that day in the calendar it came from.
function eventLink(e) {
  if (e.url) return e.url;
  if (e.cal === 'icloud') return 'https://www.icloud.com/calendar/';
  if (e.cal === 'outlook') return 'https://outlook.live.com/calendar/';
  if (e.cal === 'office') return 'https://outlook.office.com/calendar/';
  const d = e.start;
  return `https://calendar.google.com/calendar/r/day/${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

// Customize › Calendar: sign in to (or out of) Google or Outlook. Chrome's permission
// prompt has to come straight from the click, so it's asked for first.
async function calAccountClick(k) {
  const p = CAL_ACCOUNTS[k], note = $('#calNote');
  if (calSignIn[k] && !calProblem.has(k)) {
    delete calSignIn[k];
    await cacheSet('calSignIn', calSignIn);
    note.textContent = `Signed out of ${p.name}.`;
  } else {
    const ok = await chrome.permissions.request({ origins: p.origins, permissions: ['identity'] }).catch(() => false);
    if (!ok) { note.textContent = `Glass Tab needs permission to reach ${p.name}.`; return; }
    note.textContent = 'Signing in…';
    try { calSignIn[k] = await p.signIn(null); } catch { note.textContent = `${p.name} sign-in didn't finish. Try again.`; return; }
    calProblem.delete(k);
    await cacheSet('calSignIn', calSignIn);
    if (!S.layout.some((w) => w.k === 'calendar')) { setWidgetOn('calendar', true); update(); }
    note.textContent = `Signed in. Showing your ${p.name} calendars.`;
  }
  await cacheSet('calCache', null);
  syncPanel();
  renderWidgets();
}
// Signing in or out in another tab.
if (hasChrome) chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.calSignIn) { calSignIn = changes.calSignIn.newValue || {}; syncPanel(); }
});
function drawCalAccounts() {
  let any = false;
  document.querySelectorAll('#calAccounts button').forEach((b) => {
    const k = b.dataset.cal, p = CAL_ACCOUNTS[k];
    b.hidden = !syncOffered(k);
    any ||= !b.hidden;
    b.textContent = calProblem.has(k) ? `Sign in to ${p.name} again` : calSignIn[k] ? `Signed in to ${p.name} · Sign out` : `Sign in with ${k === 'google' ? 'Google' : 'Microsoft'}`;
  });
  $('#calAccounts').hidden = !any;
}

function openCalendarSettings() {
  openPanelAt('calendar', '#calLinks');
}

// Saving the link asks Chrome for access to that calendar service (it has to come
// straight from the click), then shows the widget.
async function saveCalendarLinks() {
  const links = $('#calLinks').value.split(/\s+/).map(calLink).filter((u) => /^https:\/\//.test(u));
  const note = $('#calNote');
  if (!links.length) {
    await cacheSet('calLinks', []);
    note.textContent = 'Calendar unlinked.';
    calCount = 0;
    syncPanel();
    renderWidgets();
    return;
  }
  // Ask only for the services these links are on.
  const services = links.map(calService);
  if (services.includes(undefined)) { note.textContent = 'Glass Tab can read Google Calendar, iCloud and Outlook links. Check each link is one of those.'; return; }
  const ok = await chrome.permissions.request({ origins: [...new Set(services.map((x) => x.origin))] }).catch(() => false);
  if (!ok) { note.textContent = 'Glass Tab needs permission to read your calendar link.'; return; }
  await cacheSet('calLinks', links);
  await cacheSet('calCache', null);
  if (!S.layout.some((w) => w.k === 'calendar')) { setWidgetOn('calendar', true); update(); }
  note.textContent = `Linked ${links.length} ${links.length === 1 ? 'calendar' : 'calendars'}.`;
  calCount = links.length;
  syncPanel();
  renderWidgets();
}

const RENDER = { weather: weatherWidget, todo: todoWidget, focus: focusWidget, sites: sitesWidget, pinned: pinnedWidget, recent: recentWidget, quote: quoteWidget, notes: notesWidget, countdown: countdownWidget, calendar: calendarWidget, clocks: clocksWidget };

// ---------- layout and edit mode ----------
// Widgets are identified by key (each widget appears at most once).
function removeWidget(k) {
  const before = { layout: S.layout.map((w) => ({ ...w })), quote: S.quote };
  S.layout = S.layout.filter((w) => w.k !== k);
  if (k === 'quote') S.quote = 'off';
  update();
  renderWidgets();
  toast(`${WIDGETS[k].name} removed`, () => { Object.assign(S, before); update(); renderWidgets(); });
}
function setSize(k, size) {
  const w = S.layout.find((x) => x.k === k);
  if (!w || w.size === size) return;
  w.size = size;
  update();
  renderWidgets();
}

// One row of size buttons, used on the widget in edit mode and in Customize.
function sizePicker(k, current, long) {
  return h('div', { class: 'sizes', role: 'group', 'aria-label': `${WIDGETS[k].name} size` },
    ...WIDGETS[k].sizes.map((z) => h('button', {
      class: z === current ? 'on' : '', title: SIZE_NAMES[z], 'aria-pressed': String(z === current),
      onclick: (e) => { e.stopPropagation(); setSize(k, z); },
    }, long ? SIZE_NAMES[z] : z)));
}

// Redraws a widget's content but keeps the edit-mode size and remove buttons.
function refill(el, ...kids) {
  el.replaceChildren(...kids, ...el.querySelectorAll(':scope > .wctl'));
}

function buildWidget({ k, size }) {
  const el = RENDER[k](size);
  el.classList.add('widget', 'glass', `size-${size}`);
  liquid(el);
  el.dataset.k = k;
  const ctl = h('div', { class: 'wctl' });
  if (WIDGETS[k].sizes.length > 1) ctl.append(sizePicker(k, size));
  ctl.append(h('button', { class: 'wdel', 'aria-label': `Remove ${WIDGETS[k].name}`, onclick: () => removeWidget(k) }, '×'));
  el.append(ctl);
  return el;
}

// Liquid glass: each .liquid surface gets an SVG filter made to its size. It bends the
// backdrop near the rounded edges, like light through the rim of a thick lens, and leaves
// the middle straight. Red, green and blue bend by slightly different amounts, which gives
// the rim a faint rainbow. Chrome applies SVG filters to backdrop-filter. Widgets only get
// it while motion is off (see newtab.css): with a moving wallpaper behind every widget, a 4K
// screen drops to 30 frames a second.
const lqObserver = new ResizeObserver((entries) => entries.forEach((e) => lqBuild(e.target)));
function liquid(el) { lqObserver.observe(el); }
function lqBuild(el) {
  // Widgets are rebuilt often: stop watching ones that left the page.
  if (!el.isConnected) { lqObserver.unobserve(el); return; }
  const w = el.offsetWidth, ht = el.offsetHeight;
  if (!w || !ht) return;
  const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, ht / 2);
  // Surfaces of the same size share a filter, so widgets redrawn often don't add new ones.
  const id = `lq-${w}-${ht}-${Math.round(r)}`;
  el.style.setProperty('--lq', `url(#${id})`);
  if (document.getElementById(id)) return;
  // How far in from the edge the bending reaches, and how strong it is.
  const band = Math.min(w, ht) * 0.22, scale = Math.min(w, ht) * 0.45;
  // The map: red runs left to right and blue top to bottom (the direction of the shift),
  // under a blurred mid-gray shape that means "no shift" everywhere but the rim.
  const map = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${ht}">`
    + '<defs><linearGradient id="x" x1="1" x2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>'
    + '<linearGradient id="y" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#00f"/></linearGradient></defs>'
    + `<rect width="${w}" height="${ht}" fill="url(#x)"/>`
    + `<rect width="${w}" height="${ht}" fill="url(#y)" style="mix-blend-mode:screen"/>`
    + `<rect x="${band / 2}" y="${band / 2}" width="${w - band}" height="${ht - band}" rx="${Math.max(0, r - band / 2)}" fill="#808080" style="filter:blur(${band / 3}px)"/></svg>`;
  const pass = (s, keep) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="B"/>`
    + `<feColorMatrix type="matrix" values="${keep.map((k, i) => [0, 1, 2, 3].map((j) => (j === i ? k : 0)).join(' ') + ' 0').join(' ')} 0 0 0 1 0" result="c${keep.indexOf(1)}"/>`;
  const f = document.getElementById('lqDefs').appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'filter'));
  f.id = id;
  f.setAttribute('filterUnits', 'userSpaceOnUse');
  f.setAttribute('color-interpolation-filters', 'sRGB');
  for (const [a, v] of Object.entries({ x: 0, y: 0, width: w, height: ht })) f.setAttribute(a, v);
  f.innerHTML = `<feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="0" y="0" width="${w}" height="${ht}" result="map"/>`
    + pass(scale, [1, 0, 0]) + pass(scale * 0.93, [0, 1, 0]) + pass(scale * 0.86, [0, 0, 1])
    + '<feBlend in="c0" in2="c1" mode="screen" result="rg"/><feBlend in="rg" in2="c2" mode="screen"/>';
}
liquid($('#search'));

// Dragging uses pointer events (not HTML drag and drop): the widget follows the
// pointer and the others move out of the way live, like the iOS home screen.
let drag = null;
let dragMoved = false; // the click that ends a drag (or the hold that started editing) isn't a click on the widget

function place(e) {
  // Widgets sit in <main>, which is zoomed on big screens; a transform there is zoomed too.
  const z = drag.el.currentCSSZoom || 1;
  drag.el.style.transform = `translate(${(e.clientX - drag.offX - drag.base.left) / z}px, ${(e.clientY - drag.offY - drag.base.top) / z}px) scale(1.04)`;
}
function startDrag(el, e) {
  const base = el.getBoundingClientRect();
  drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, offX: e.clientX - base.left, offY: e.clientY - base.top, base, last: null };
  el.classList.add('dragging');
  try { el.setPointerCapture(e.pointerId); } catch {}
  place(e);
}
function moveDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { el } = drag;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) dragMoved = true;
  place(e);
  el.style.pointerEvents = 'none';
  const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.widget');
  el.style.pointerEvents = '';
  // Only swap once per widget entered, so neighbours don't flip back and forth.
  if (!over || over === el) { drag.last = null; return; }
  if (over === drag.last) return;
  drag.last = over;
  const grid = $('#widgets');
  const kids = [...grid.children];
  grid.insertBefore(el, kids.indexOf(el) < kids.indexOf(over) ? over.nextSibling : over);
  // The grid reflowed: measure the new slot so the widget stays under the pointer.
  el.style.transform = 'none';
  drag.base = el.getBoundingClientRect();
  place(e);
}
function endDrag(e) {
  if (!drag || e.pointerId !== drag.id) return;
  drag.el.classList.remove('dragging');
  drag.el.style.transform = '';
  S.layout = [...$('#widgets').children].map((c) => S.layout.find((w) => w.k === c.dataset.k));
  save();
  drag = null;
}

let renderedAt = 0, renderedDay = '';
function renderWidgets() {
  focusViews.clear();
  todoViews.clear();
  clockViews.clear();
  $('#widgets').replaceChildren(...S.layout.map(buildWidget));
  if (editing) markEditable();
  renderedAt = Date.now();
  renderedDay = new Date().toDateString();
}
// A new tab left open goes stale: countdowns and "Today" in the calendar after midnight,
// weather after a while. Redraw after midnight, or on coming back after half an hour,
// but never under someone typing in or arranging the widgets.
function refreshWidgets(afterAway) {
  if (document.hidden || editing || drag || $('#widgets').contains(document.activeElement)) return;
  if (new Date().toDateString() !== renderedDay || (afterAway && Date.now() - renderedAt > 30 * 60e3)) renderWidgets();
}
document.addEventListener('visibilitychange', () => refreshWidgets(true));

function setEditing(on) {
  editing = on;
  document.body.classList.toggle('editing', on);
  $('#doneEdit').hidden = !on;
  if (on) { setPanel(false); if ($('main').contains(document.activeElement)) document.activeElement.blur(); }
  else closeEditor();
  markEditable();
}

// ---------- click to edit ----------
// While editing, clicking something on the page opens its settings beside it. They are the
// same controls as in Customize: the section moves into the popover, and goes back after.
const EDITABLE = [
  { sel: '#clock', group: 'clock' },
  { sel: '#greeting', group: 'greeting' },
  { sel: '#date', group: 'greeting' },
  { sel: '#quoteCaption', group: 'greeting' },
  { sel: '#search', group: 'search' },
  { sel: '#widgets [data-k="quote"]', group: 'greeting' },
  ...['todo', 'calendar', 'weather'].map((k) => ({ sel: `#widgets [data-k="${k}"]`, group: k })),
];
let edited = null; // { group, sel or point, el: the section, home: where it goes back, open, more }
// Lets the keyboard reach what can be edited, and shows which one is selected.
function markEditable() {
  for (const { sel, group } of EDITABLE) {
    const el = $(sel);
    if (!el) continue;
    el.classList.toggle('editable', editing);
    el.classList.toggle('selected', edited?.sel === sel);
    if (editing) el.setAttribute('tabindex', '0'); else el.removeAttribute('tabindex');
    if (editing) el.setAttribute('aria-label', `Edit ${groupName($(`.group[data-group="${group}"]`)).toLowerCase()}`); else el.removeAttribute('aria-label');
  }
  $('#q').tabIndex = editing ? -1 : 0;
  // Its widget was just removed, so there's nothing left to set up.
  if (edited?.sel && WIDGETS[edited.group] && !$(edited.sel)) closeEditor();
}
function openEditor(group, { sel, point }) {
  if (edited?.group !== group) {
    closeEditor();
    const el = $(`#panel .group[data-group="${group}"]`), home = document.createComment(group);
    const more = ['clock', 'greeting'].includes(group) ? el.querySelector('.more') : null;
    edited = { group, el, home, open: el.open, more };
    el.replaceWith(home);
    $('#editorBody').replaceChildren(el);
    el.open = true;
    if (more) more.open = true; // the popover is only about this, so nothing is folded away
    $('#editorTitle').textContent = groupName(el);
  }
  Object.assign(edited, { sel, point });
  $('#editor').hidden = false;
  $('#editorBody').scrollTop = 0;
  markEditable();
  placeEditor();
}
function closeEditor() {
  if (!edited) return;
  const { el, home, open, more, sel } = edited;
  const hadFocus = $('#editor').contains(document.activeElement);
  if (hadFocus) document.activeElement.blur(); // saves a field still being typed in
  edited = null;
  el.open = open;
  if (more) more.open = false;
  home.replaceWith(el);
  $('#editor').hidden = true;
  markEditable();
  if (hadFocus && editing && sel) $(sel)?.focus({ preventScroll: true });
}
// Beside the page's middle column if there's room, so it covers nothing; otherwise right beside
// what's being edited, or under or over it.
function placeEditor() {
  if (!edited) return;
  const box = edited.sel ? $(edited.sel)?.getBoundingClientRect() : new DOMRect(...edited.point, 0, 0);
  if (!box || (edited.sel && !box.height)) return; // just hidden from the popover itself: stay put
  const pop = $('#editor'), w = pop.offsetWidth, ht = pop.offsetHeight, gap = 16;
  const inX = (x) => Math.max(gap, Math.min(innerWidth - w - gap, x)), inY = (y) => Math.max(gap, Math.min(innerHeight - ht - gap, y));
  let left = inX(box.left + box.width / 2 - w / 2), top;
  const col = edited.sel && $('#search').getBoundingClientRect(), onLeft = col && box.left + box.width / 2 < col.left + col.width / 2 - 1;
  if (col && onLeft && col.left - gap - w >= gap) { left = col.left - gap - w; top = inY(box.top); }
  else if (col && col.right + gap + w + gap <= innerWidth) { left = col.right + gap; top = inY(box.top); }
  else if (box.right + gap + w + gap <= innerWidth) { left = box.right + gap; top = inY(box.top); }
  else if (box.left - gap - w >= gap) { left = box.left - gap - w; top = inY(box.top); }
  else if (box.bottom + gap + ht + gap <= innerHeight) top = box.bottom + gap;
  else top = inY(box.top - gap - ht);
  Object.assign(pop.style, { left: `${left}px`, top: `${top}px` });
}
// A drag that ends over something else has no click, so each press starts fresh.
document.addEventListener('pointerdown', () => { dragMoved = false; }, true);
$('#editorClose').addEventListener('click', closeEditor);
// Not on every step of a slider: the popover would slide out from under the pointer.
$('#editor').addEventListener('change', placeEditor);
new ResizeObserver(placeEditor).observe($('#editor'));
addEventListener('resize', placeEditor);
$('main').addEventListener('scroll', placeEditor);
// Capture, so it looks at what was clicked before the click redraws it.
document.addEventListener('click', (e) => {
  if (!editing || e.target.closest('#editor, .wctl, #doneEdit, #toast')) return;
  if (dragMoved) { dragMoved = false; return; }
  const hit = EDITABLE.find(({ sel }) => e.target.closest(sel));
  if (hit) { openEditor(hit.group, hit); return; }
  const wasOpen = !!edited;
  closeEditor();
  // A click on the empty wallpaper first puts away an open popover, then edits the wallpaper.
  if (!wasOpen && e.target.matches('html, body, main, #widgets')) openEditor('wallpaper', { point: [e.clientX, e.clientY] });
}, true);
document.addEventListener('keydown', (e) => {
  if (!editing || (e.key !== 'Enter' && e.key !== ' ')) return;
  const hit = EDITABLE.find(({ sel }) => e.target.matches(sel));
  if (!hit) return;
  e.preventDefault();
  openEditor(hit.group, hit);
  $('#editor').focus();
});
$('#editBtn').addEventListener('click', () => setEditing(true));

// Press and hold the clock, greeting or search box to start editing it. Widgets have their own below.
let hold = null;
const endHold = () => { clearTimeout(hold?.timer); hold = null; };
$('main').addEventListener('pointerdown', (e) => {
  if (editing || e.button !== 0) return;
  const hit = EDITABLE.find(({ sel }) => !sel.startsWith('#widgets') && e.target.closest(sel));
  if (!hit || (hit.group === 'search' && $('#q').value)) return; // holding on typed text is for the text
  hold = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { hold = null; getSelection().removeAllRanges(); setEditing(true); openEditor(hit.group, hit); }, 500) };
});
addEventListener('pointermove', (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 8) endHold(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, endHold);

// Press and hold a widget to start editing, then keep holding to drag it, like iOS.
// While editing, any widget can be dragged straight away.
let press = null;
const grid = $('#widgets');
grid.addEventListener('pointerdown', (e) => {
  const w = e.target.closest('.widget');
  if (!w || e.button !== 0) return;
  if (editing) {
    if (e.target.closest('.wctl')) return;
    e.preventDefault();
    startDrag(w, e);
    return;
  }
  if (e.target.closest('input, button')) return;
  press = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { press = null; setEditing(true); startDrag(w, e); dragMoved = true; }, 500) };
});
grid.addEventListener('pointermove', (e) => {
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) { clearTimeout(press.timer); press = null; }
  moveDrag(e);
});
for (const t of ['pointerup', 'pointercancel']) grid.addEventListener(t, (e) => {
  if (press) { clearTimeout(press.timer); press = null; }
  endDrag(e);
});
// No browser drag of links or icons (that was the stray globe), and while editing,
// clicks only reach the size and remove buttons.
grid.addEventListener('dragstart', (e) => e.preventDefault());
grid.addEventListener('click', (e) => { if (editing && !e.target.closest('.wctl')) e.preventDefault(); }, true);
$('#doneEdit').addEventListener('click', () => setEditing(false));

// ---------- search ----------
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
$('#search').addEventListener('submit', (e) => {
  e.preventDefault();
  const q = $('#q').value.trim();
  if (!q) return;
  if (looksLikeUrl(q)) { location.href = urlFor(q); return; }
  if (hasChrome && chrome.search) chrome.search.query({ text: q, disposition: 'CURRENT_TAB' });
  else location.href = `https://www.google.com/search?q=${encodeURIComponent(q)}`;
});

// Chrome won't inject the glass bar into this page, so the page loads it itself.
// Every open new tab hears the message: only the one the shortcut was pressed on opens it.
function toggleGlassBar() {
  if (window.__glassBar) window.__glassBar.toggle();
  else document.head.append(Object.assign(document.createElement('script'), { src: 'bar.js' }));
}
// Opens it on its tutorial.
function openBarTips() {
  if (window.__glassBar) window.__glassBar.learn();
  else document.head.append(Object.assign(document.createElement('script'), { src: 'bar.js', onload: () => window.__glassBar.learn() }));
}
if (hasChrome) chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.type !== 'open-bar' || (await chrome.tabs.getCurrent())?.id !== msg.tabId) return;
  toggleGlassBar();
});
// Opened by the shortcut on a page where Chrome doesn't allow the bar (see background.js).
if (location.hash === '#bar') {
  history.replaceState(null, '', location.pathname);
  toggleGlassBar();
}

// ---------- settings panel ----------
// Opens Customize on one group, with a field in it focused.
function setPanel(open) {
  if (open && editing) setEditing(false); // gives back the section the popover borrowed
  if (open && $('#panelFilter').value) { $('#panelFilter').value = ''; filterPanel(''); }
  $('#panel').hidden = !open;
  $('#gear').setAttribute('aria-expanded', String(open));
}
// The panel's three tabs: Look, Widgets and More.
function setTab(tab) {
  document.querySelectorAll('#panel .tab').forEach((t) => { t.hidden = t.dataset.tab !== tab; });
  document.querySelectorAll('#panelTabs button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  $('#panel .panel-body').scrollTop = 0;
}
function openPanelAt(group, field) {
  setPanel(true);
  const g = $(`#panel .group[data-group="${group}"]`);
  setTab(g.closest('.tab').dataset.tab);
  g.open = true;
  $(field).scrollIntoView({ block: 'center' });
  $(field).focus();
}
function openWeatherSettings() {
  openPanelAt('weather', '#city');
}
let ggChecked = Promise.resolve(); // settles once Glass Google's state is known
let calCount = 0, googleOn = false, ggState = ''; // ggState: 'off' once turned off in Customize on this computer

// Chrome shows its normal location prompt for the new tab page; no manifest
// permission (and no install warning) needed. If finding you fails, the city you
// had stays, and the note says why.
const LOCATION_ERRORS = {
  1: 'Location is blocked. Allow it when Chrome asks, and check System Settings › Privacy & Security › Location Services is on for Chrome.',
  2: "Your computer couldn't work out where you are. Check Wi-Fi is on, then try again.",
  3: 'Finding your location took too long. Try again.',
};
async function useMyLocation() {
  const btn = $('#useLocation'), note = $('#locNote');
  if (S.useLocation) { // already on: tapping again turns it off
    S.useLocation = false;
    note.textContent = S.city ? `Showing ${S.city}.` : 'Type a city to see its weather.';
    update();
    renderWidgets();
    return;
  }
  btn.textContent = 'Finding you…';
  btn.disabled = true;
  note.textContent = '';
  try {
    let c;
    // Macs often fail the first quick try, so give it one more, slower one.
    try { c = await locate(); } catch (e) { if (e.code === 1) throw e; c = await locate({ maximumAge: 0, timeout: 30000 }); }
    S.coords = c;
    S.coordsName = await placeName(c);
    S.useLocation = true;
    S.city = '';
    note.textContent = S.coordsName ? `Found you in ${S.coordsName}.` : '';
    update();
    renderWidgets();
  } catch (e) {
    note.textContent = `${LOCATION_ERRORS[e.code] || "Couldn't get your location."}${S.city ? ` Still showing ${S.city}.` : ''}`;
    syncPanel();
  } finally {
    btn.disabled = false;
    syncPanel();
  }
}

function setQuoteMode(mode) {
  S.quote = mode;
  setWidgetOn('quote', mode === 'widget');
  update();
  renderWidgets();
}

// Customize > Widgets: each widget on its own row, with an on/off switch and its sizes.
// To-do, Calendar and Weather have their setup under the row; it stays put while the rows
// are redrawn, so a field being typed in keeps its focus.
function buildWidgetRows() {
  $('#widgetRows').replaceChildren(...Object.keys(WIDGETS).map((key) => h('div', { class: 'wslot', 'data-k': key },
    h('div', { class: 'wrow' }), $(`#panel .setup[data-group="${key}"]`))));
}
function drawWidgetRows() {
  for (const [key, w] of Object.entries(WIDGETS)) {
    const placed = S.layout.find((x) => x.k === key);
    const toggle = () => {
      if (key === 'quote') { setQuoteMode(placed ? 'caption' : 'widget'); return; }
      setWidgetOn(key, !placed);
      update();
      renderWidgets();
    };
    const row = h('div', { class: `wrow${placed ? ' on' : ''}` },
      h('label', { class: 'toggle' }, h('input', { type: 'checkbox', ...(placed ? { checked: '' } : {}), onchange: toggle }), ` ${w.name}`),
      placed && w.sizes.length > 1 ? sizePicker(key, placed.size) : null);
    $(`#widgetRows [data-k="${key}"] > .wrow`).replaceWith(row);
  }
}

function buildPanel() {
  // Groups open and close on their own; the panel scrolls when several are open. Which
  // ones are open is remembered for next time.
  buildWidgetRows();
  document.querySelectorAll('#panelTabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
  const groups = document.querySelectorAll('#panel .group');
  let open = ['wallpaper'];
  try { open = JSON.parse(localStorage.getItem('glassTabGroups')) || open; } catch {}
  groups.forEach((d) => {
    d.open = open.includes(d.dataset.group);
    d.addEventListener('toggle', () => {
      if (filterOpen || edited?.el === d) return; // searching opens sections for a moment; don't remember those
      const now = [...groups].filter((g) => g.open).map((g) => g.dataset.group);
      try { localStorage.setItem('glassTabGroups', JSON.stringify(now)); } catch {}
    });
  });
  buildColorEditor();
  buildSyncSettings();
  $('#calSave').addEventListener('click', saveCalendarLinks);
  cacheGet('calLinks').then((l) => { if (l?.length) { $('#calLinks').value = l.join('\n'); calCount = l.length; syncPanel(); } });
  cacheGet('calSignIn').then((a) => { calSignIn = a || {}; syncPanel(); });
  document.querySelectorAll('#calAccounts button').forEach((b) => b.addEventListener('click', () => calAccountClick(b.dataset.cal)));
  $('#appearance').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.appearance = b.dataset.mode; update(); }));
  for (const [key, f] of Object.entries(FONTS)) {
    $('#fonts').append(h('button', { 'data-key': key, style: `font-family: ${f.stack.replaceAll('"', "'")}`, onclick: () => { S.clockFont = key; update(); } }, f.name));
  }
  $('#styles').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.clockStyle = b.dataset.style; update(); }));
  $('#searchStyles').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S.searchStyle = b.dataset.style; update(); }));
  for (const key of Object.keys(GREETINGS)) {
    $('#greetingStyles').append(h('button', { 'data-key': key, onclick: () => { S.greetingStyle = key; update(); if (key === 'custom') $('#greetingText').focus(); } }));
  }
  for (const [key, f] of Object.entries(GREETING_FONTS)) {
    $('#greetingFonts').append(h('button', { 'data-key': key, style: `font-family: ${f.stack.replaceAll('"', "'")}`, onclick: () => { S.greetingFont = key; update(); } }, f.name));
  }
  $('#greetingMatch').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { S[modeSet().greetKey] = b.dataset.key; update(); }));
  $('#quoteModes').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => setQuoteMode(b.dataset.mode)));

  const bind = (id, key, prop, cast = (v) => v) => $(id).addEventListener('input', (e) => { S[key] = cast(e.target[prop]); update(); });
  $('#topBar').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    S.topBar = b.dataset.bar;
    update();
    if (S.topBar === 'own') $('#topColor').click(); // opens Chrome's color picker
  }));
  $('#topColor').addEventListener('input', (e) => { S.topColor = { ...S.topColor, [mode()]: e.target.value }; update(); });
  $('#wpAuto').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    S.wpAuto = b.dataset.auto;
    update();
  }));
  $('#motion').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    const fps = Number(b.dataset.fps);
    S.animated = fps > 0;
    if (fps) S.fps = fps;
    update();
  }));
  bind('#liquid', 'liquid', 'checked');
  bind('#clearGlass', 'clearGlass', 'checked');
  bind('#solid', 'solidGlass', 'checked');
  bind('#tiles', 'tiles', 'checked');
  bind('#hour24', 'hour24', 'checked');
  bind('#editButton', 'editButton', 'checked');
  bind('#blur', 'blur', 'value', Number);
  bind('#speed', 'speed', 'value', Number);
  $('#clockMatch button').addEventListener('click', () => { S[modeSet().colorKey] = 'match'; update(); });
  bind('#tint', 'tint', 'value', Number);
  bind('#size', 'clockSize', 'value', Number);
  bind('#greetingOn', 'greeting', 'checked');
  bind('#greetingSize', 'greetingSize', 'value', Number);
  bind('#name', 'name', 'value', (v) => v.trim());
  bind('#greetingText', 'greetingText', 'value', (v) => v.trim());
  $('#city').addEventListener('change', (e) => { S.city = e.target.value.trim(); S.useLocation = false; update(); renderWidgets(); });
  // Suggest places while typing ("Fresno, California, United States"); picking one uses it straight away.
  let cityTimer;
  $('#city').addEventListener('input', (e) => {
    const q = e.target.value.trim(), list = $('#cityList');
    if ([...list.options].some((o) => o.value === q)) { e.target.dispatchEvent(new Event('change')); return; }
    clearTimeout(cityTimer);
    if (q.length < 2) return;
    cityTimer = setTimeout(async () => {
      try {
        const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.split(',')[0])}&count=8`)).json();
        if ($('#city').value.trim() !== q) return; // you've typed more since
        const names = [...new Set((j.results || []).map((r) => [r.name, r.admin1, r.country].filter(Boolean).join(', ')))];
        list.replaceChildren(...names.map((n) => h('option', { value: n })));
      } catch {}
    }, 250);
  });
  $('#units').addEventListener('change', (e) => { S.units = e.target.value; update(); renderWidgets(); });
  $('#useLocation').addEventListener('click', useMyLocation);
  $('#glassGoogle').addEventListener('change', (e) => setGlassGoogle(e.target.checked));
  // Bookmarks and history in the search bar: Chrome's permission is the setting, per computer.
  const BAR_MORE = { permissions: ['bookmarks', 'history'] };
  if (hasChrome) chrome.permissions.contains(BAR_MORE).then((on) => { $('#barMore').checked = on; });
  else $('#barMore').disabled = true;
  $('#barMore').addEventListener('change', async (e) => {
    const on = e.target.checked;
    const ok = await (on ? chrome.permissions.request(BAR_MORE) : chrome.permissions.remove(BAR_MORE)).catch(() => false);
    e.target.checked = on ? ok : !ok;
  });
  if (hasChrome) ggChecked = Promise.all([ggIsOn(), ggGet()]).then(([on, gg]) => { $('#glassGoogle').checked = googleOn = on; ggState = gg.state || ''; if (on && !S.glassGoogle) { S.glassGoogle = true; save(); } syncPanel(); });
  $('#editLayout').addEventListener('click', () => setEditing(true));
  $('#tidyLayout').addEventListener('click', () => { S.layout = tidyLayout(S.layout.map((w) => w.k)); update(); renderWidgets(); });

  $('#panelFilter').addEventListener('input', (e) => filterPanel(e.target.value));
  for (const g of groups) {
    if (RESETS[g.dataset.group]) g.append(h('button', { class: 'linkish reset', onclick: () => resetGroup(g.dataset.group) }, 'Reset to default'));
  }
  buildPhotoSettings();
  $('#exportSettings').addEventListener('click', exportSettings);
  $('#importSettings').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) importSettings(f); });
  $('#fbSend').addEventListener('click', sendFeedback);

  const panel = $('#panel'), gear = $('#gear');
  gear.addEventListener('click', () => setPanel(panel.hidden));
  // Esc closes whatever is open; / jumps to the search box (unless you're typing).
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (edited) { closeEditor(); return; }
      if (editing) setEditing(false);
      setPanel(false);
      closeToast();
      if (!$('#rate').hidden) closeRate('later');
      if (!$('#ideas').hidden && !$('#ideasText').value.trim()) closeIdeas('later'); // never throw away a half-written idea
      if (!$('#ggNudge').hidden) $('#ggNudgeLater').click();
      return;
    }
    const t = e.target;
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && tourStep < 0 && !editing && !t.isContentEditable && !t.closest?.('input, textarea, select')) {
      e.preventDefault();
      $('#q').focus();
    }
  });
  // Tour and news buttons can open Customize themselves, so a click there doesn't count as outside;
  // nor does Undo on a reset done from the panel.
  document.addEventListener('click', (e) => { if (!panel.hidden && !panel.contains(e.target) && !gear.contains(e.target) && !e.target.closest('#tour, #toast, #newsTip, #ideas')) setPanel(false); });
}

// Customize search: typing looks through all three tabs, keeps only the sections that match,
// opens them, and lights up the matching rows. Clearing it puts the sections back the way they were.
const FILTER_ROWS = 'h3, label, .chips button, .swatches button, .wrow, .note, .linkish, .chip, .help summary';
const groupName = (g) => (g.dataset.group === 'widgets' ? 'Widgets' : g.querySelector('summary span').dataset.name || g.querySelector('summary span').textContent);
let filterOpen = null; // which sections were open before searching
function filterPanel(text) {
  const q = text.trim().toLowerCase();
  const groups = [...document.querySelectorAll('#panel .group')];
  document.querySelectorAll('#panel .hit').forEach((e) => e.classList.remove('hit'));
  if (!q) {
    if (filterOpen) {
      groups.forEach((g) => { g.hidden = false; g.open = filterOpen.includes(g.dataset.group); });
      document.querySelectorAll('#panel .wslot').forEach((s) => { s.hidden = false; });
      document.querySelectorAll('#panel .more').forEach((d) => { d.open = false; });
      $('#panelTabs').hidden = false;
      setTab($('#panelTabs [aria-current]').dataset.tab);
    }
    filterOpen = null;
    $('#filterNone').hidden = true;
    return;
  }
  if (!filterOpen) filterOpen = groups.filter((g) => g.open).map((g) => g.dataset.group);
  const has = (x) => !!x && x.toLowerCase().includes(q);
  $('#panelTabs').hidden = true;
  document.querySelectorAll('#panel .tab').forEach((t) => { t.hidden = false; });
  let any = false;
  for (const g of groups) {
    const rows = [...g.querySelectorAll(FILTER_ROWS)].filter((r) => has(r.textContent) || has(r.title) || has(r.getAttribute('aria-label')));
    // Light up the smallest matching row, not the box around it too.
    rows.filter((r) => !rows.some((o) => o !== r && r.contains(o))).forEach((r) => r.classList.add('hit'));
    const match = has(groupName(g)) || has(g.dataset.words) || rows.length > 0;
    g.hidden = !match;
    g.open = match;
    any ||= match;
  }
  // A widget's setup is inside the Widgets section, so a match there shows that too.
  if ($('#panel .setup:not([hidden])')) $('#panel .group.flat').hidden = false;
  document.querySelectorAll('#panel .more').forEach((d) => { d.open = !!d.querySelector('.hit'); });
  // Of the widgets, only the rows that match, or whose setup does.
  const slots = [...document.querySelectorAll('#panel .wslot')];
  const hits = slots.filter((s) => s.querySelector('.hit, .setup:not([hidden])'));
  slots.forEach((s) => { s.hidden = hits.length > 0 && !hits.includes(s); });
  $('#filterNone').hidden = any;
}

// Reset to default, one Customize section at a time. Undo puts it back.
const RESETS = {
  wallpaper: ['appearance', 'wallpaper', 'wallpaperLight', 'animated', 'fps', 'speed', 'wpColors', 'wpAuto', 'topBar', 'topColor'],
  glass: ['blur', 'tint', 'liquid', 'clearGlass', 'solidGlass', 'tiles'],
  clock: ['clockStyle', 'clockFont', 'clockSize', 'clockColor', 'clockColorLight', 'clockCustom', 'hour24'],
  search: ['searchStyle'],
  edit: ['editButton'],
  greeting: ['greeting', 'name', 'greetingSize', 'greetingStyle', 'greetingText', 'greetingFont', 'greetingColor', 'greetingColorLight', 'quote'],
  widgets: ['layout'],
  weather: ['city', 'units', 'useLocation', 'coords', 'coordsName'],
  chrome: [], // Glass Google, see resetGroup
};
function resetGroup(g) {
  const before = JSON.parse(JSON.stringify(Object.fromEntries([...RESETS[g], 'layout', 'quote'].map((k) => [k, S[k]]))));
  for (const k of RESETS[g]) S[k] = JSON.parse(JSON.stringify(DEFAULTS[k]));
  // The quote can be a widget, so its setting and the layout move together.
  if (g === 'greeting') setWidgetOn('quote', S.quote === 'widget');
  if (g === 'widgets' && S.quote === 'widget') S.quote = 'caption';
  // Glass Google goes back to how a new install starts: off, with the card offering it.
  const hadGoogle = g === 'chrome' && googleOn;
  if (hadGoogle) setGlassGoogle(false).then(async () => { ggState = ''; if (hasChrome) await ggSet({ state: '' }); });
  colorEditorFor = '';
  update();
  renderWidgets();
  const name = groupName($(`.group[data-group="${g}"]`));
  toast(`${name} reset`, () => {
    if (hadGoogle) setGlassGoogle(true); // first, so Chrome's prompt comes straight from the click
    Object.assign(S, before); colorEditorFor = ''; update(); renderWidgets();
  });
}

// ---------- your own wallpaper ----------
// The photo is shrunk to the screen's size and saved as a JPEG. Its colors tint the
// page underneath and Glass Google, like a built-in wallpaper's do.
async function readPhoto(file) {
  const img = await createImageBitmap(file);
  const dpr = devicePixelRatio || 1;
  const sw = Math.min(3840, screen.width * dpr), sh = Math.min(2400, screen.height * dpr);
  const scale = Math.min(1, Math.max(sw / img.width, sh / img.height));
  const canvas = (w, hgt) => Object.assign(document.createElement('canvas'), { width: w, height: hgt });
  const big = canvas(Math.round(img.width * scale), Math.round(img.height * scale));
  big.getContext('2d').drawImage(img, 0, 0, big.width, big.height);
  let data, q = 0.86;
  do { data = big.toDataURL('image/jpeg', q); q -= 0.12; } while (data.length > 3e6 && q > 0.4);
  // A small square for the wallpaper picker.
  const side = Math.min(img.width, img.height), thumb = canvas(64, 64);
  thumb.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 64, 64);
  // Colors: the whole picture for the background, three corners for the glows.
  const px = canvas(3, 3), ctx = px.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 3, 3);
  const hex = (x, y) => `#${[...ctx.getImageData(x, y, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const one = canvas(1, 1), c1 = one.getContext('2d', { willReadFrequently: true });
  c1.drawImage(img, 0, 0, 1, 1);
  const base = `#${[...c1.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  img.close();
  return { data, meta: { thumb: thumb.toDataURL('image/jpeg', 0.7), base, c: [hex(0, 0), hex(1, 1), hex(2, 2)] } };
}
async function setPhoto(next, data) {
  photo = next; photoData = next ? data : '';
  mirrorPhoto();
  if (hasChrome) await (next ? chrome.storage.local.set({ photo: { ...next, data } }) : chrome.storage.local.remove('photo'));
}
function buildPhotoSettings() {
  $('#photoPick').addEventListener('click', () => $('#photoFile').click());
  $('#photoFile').addEventListener('change', (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) usePhoto(file);
  });
  // A photo dropped anywhere on the page becomes the wallpaper too. Any other file is
  // stopped, so Chrome doesn't leave the new tab to open it.
  document.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    const file = [...e.dataTransfer.files].find((f) => f.type.startsWith('image/'));
    if (file) usePhoto(file, true);
    else toast('Drop a photo to make it your wallpaper.');
  });
}
// A new photo shows in both light and dark mode; pick another wallpaper per mode any time.
// Dropped on the page, it says so with Undo, since Customize (and its note) isn't open.
async function usePhoto(file, dropped = false) {
  const note = $('#photoNote');
  const was = { photo, photoData, wallpaper: S.wallpaper, wallpaperLight: S.wallpaperLight };
  note.textContent = 'Getting it ready…';
  try {
    const { data, meta } = await readPhoto(file);
    await setPhoto(meta, data);
    S.wallpaper = S.wallpaperLight = 'photo';
    note.textContent = 'Your photo is the wallpaper now. It stays on this computer.';
    swatchMode = '';
    update();
    if (dropped) toast('Your photo is the wallpaper now', async () => {
      await setPhoto(was.photo, was.photoData);
      Object.assign(S, { wallpaper: was.wallpaper, wallpaperLight: was.wallpaperLight });
      note.textContent = '';
      swatchMode = '';
      update();
    });
  } catch {
    note.textContent = "Glass Tab couldn't open that file. Try a JPEG or PNG photo.";
    if (dropped) toast(note.textContent);
  }
}
// The × on your photo in the wallpaper picker. Built-in wallpapers have none.
async function removePhoto() {
  const was = { photo, photoData, wallpaper: S.wallpaper, wallpaperLight: S.wallpaperLight };
  await setPhoto(null);
  if (S.wallpaper === 'photo') S.wallpaper = DEFAULTS.wallpaper;
  if (S.wallpaperLight === 'photo') S.wallpaperLight = DEFAULTS.wallpaperLight;
  $('#photoNote').textContent = '';
  swatchMode = '';
  update();
  toast('Photo removed', async () => {
    await setPhoto(was.photo, was.photoData);
    Object.assign(S, { wallpaper: was.wallpaper, wallpaperLight: was.wallpaperLight });
    swatchMode = '';
    update();
  });
}
// The photo from storage: on a page that had no copy of it, and when another tab changes it.
async function loadPhoto() {
  if (!hasChrome) return;
  const p = (await chrome.storage.local.get('photo')).photo;
  const data = p?.data || '';
  if (data === photoData) return;
  photo = p ? { thumb: p.thumb, base: p.base, c: p.c } : null;
  photoData = data;
  mirrorPhoto();
  swatchMode = '';
  applyLook();
  syncPanel();
}

// ---------- updates ----------
// Chrome downloads updates by itself, but waits to install one while a new tab is open.
// Once one is waiting (see background.js), Update now installs it straight away.
const VERSION = hasChrome ? chrome.runtime.getManifest().version : '';
let updateReady = ''; // the version that's waiting
function drawUpdate() {
  $('#updateBtn').hidden = !updateReady;
  $('#updateCheck').textContent = updateReady ? 'Update now' : 'Check for updates';
  $('#sumUpdates').textContent = updateReady ? `${updateReady} is ready` : VERSION;
}
function setUpdateReady(v) {
  updateReady = v && v.localeCompare(VERSION, 'en', { numeric: true }) > 0 ? v : '';
  if (updateReady) $('#updateNote').textContent = 'It takes a moment, and your settings stay as they are.';
  drawUpdate();
}
async function updateNow() {
  document.activeElement?.blur(); // saves a field still being typed in
  if (saveTimer) await flushSave();
  const tabs = await chrome.tabs.query({ url: 'chrome://newtab/' });
  await chrome.storage.local.set({ updateTabs: tabs.map((t) => t.id) });
  chrome.runtime.reload();
}
async function checkForUpdate() {
  const note = $('#updateNote'), btn = $('#updateCheck');
  btn.disabled = true;
  note.textContent = 'Checking…';
  let status = '';
  try { ({ status } = await chrome.runtime.requestUpdateCheck()); } catch {}
  btn.disabled = false;
  if (updateReady) return; // it finished downloading meanwhile
  note.textContent = status === 'no_update' ? 'You have the latest version.'
    : status === 'update_available' ? 'Found one. Update now shows here once Chrome has downloaded it.'
    : status === 'throttled' ? 'Chrome limits how often it checks. Try again later.'
    : "Couldn't check. Try again later.";
}
$('#updateBtn').addEventListener('click', updateNow);
$('#updateCheck').addEventListener('click', () => (updateReady ? updateNow() : checkForUpdate()));
drawUpdate();
if (hasChrome) {
  cacheGet('updateReady').then(setUpdateReady);
  chrome.storage.local.onChanged.addListener((c) => { if (c.updateReady) setUpdateReady(c.updateReady.newValue); });
} else $('#updateCheck').disabled = true;

// ---------- settings backup ----------
// Export saves the settings as a file; Import reads one back. Sign-ins, calendar links
// and the photo stay on this computer and aren't in the file.
// Technical details that help with a bug report. Only the kind of setting, never what's in
// it: no name, city, notes, tasks, sites or links.
function diagnostics() {
  const ua = navigator.userAgentData;
  const chromeVersion = ua?.brands?.find((b) => /Chrome/.test(b.brand))?.version || navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1] || '?';
  const m = mode(), key = wallpaperKey(m);
  return [
    `Glass Tab ${hasChrome ? chrome.runtime.getManifest().version : '?'} · Chrome ${chromeVersion} · ${ua?.platform || navigator.platform} · ${navigator.language}`,
    `Screen ${screen.width}×${screen.height} @${devicePixelRatio}x · window ${innerWidth}×${innerHeight}`,
    `Look: ${S.appearance} (${m}) · wallpaper ${key}${S.wpColors[wpColorKey(m, key)] ? ' (own colors)' : ''} · ${S.animated ? `${S.fps} fps ×${S.speed}` : 'still'}${reduceMotion.matches ? ' · reduce motion' : ''}${lampOn ? ` · lamp ${lampDraw ? 'GPU' : 'fallback'}` : ''}`,
    `Glass: blur ${S.blur} · tint ${S.tint}${S.liquid ? ' · liquid' : ''}${S.clearGlass ? ' · clear' : ''}${S.solidGlass ? ' · solid' : ''}${S.tiles ? '' : ' · no tiles'} · clock ${S.clockFont}/${S.clockStyle}`,
    `Widgets: ${S.layout.map((w) => `${w.k} ${w.size}`).join(', ') || 'none'}`,
    `Weather: ${S.useLocation ? 'location' : S.city ? 'city' : 'not set'} · calendars ${calCount} · to-do ${todoSync ? `${todoSync.provider}${syncProblem ? ` (${syncProblem})` : ''}` : 'local'}`,
    `Glass Google ${googleOn ? 'on' : 'off'} · settings waiting to sync: ${[...unsynced].join(', ') || 'none'}`,
  ].join('\n');
}
// Sends what someone typed (and their email, only if they add one) as an email to the
// developer. The subject is always the same so it can be filtered into its own folder.
// Used by Customize › Feedback and the ideas card. Returns true once it's sent.
async function postFeedback({ text, emailInput, btn, note, details, from }) {
  const email = emailInput.value.trim();
  if (!text) { note.textContent = 'Write something first.'; return false; }
  if (email && !emailInput.checkValidity()) { note.textContent = "That email doesn't look right."; return false; }
  const form = new FormData();
  form.append('access_key', WEB3FORMS_KEY);
  form.append('subject', '[Glass Tab] Feedback');
  form.append('from_name', 'Glass Tab');
  form.append('message', text);
  if (email) form.append('email', email);
  form.append('version', hasChrome ? chrome.runtime.getManifest().version : '');
  form.append('sent from', from);
  if (details) form.append('details', diagnostics());
  const label = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Sending…';
  note.textContent = '';
  let ok = false;
  try {
    const j = await (await fetch('https://api.web3forms.com/submit', { method: 'POST', body: form, headers: { Accept: 'application/json' } })).json();
    if (!j.success) throw new Error(j.message);
    note.textContent = 'Sent. Thank you!';
    ok = true;
  } catch {
    note.textContent = "Couldn't send. Check you're online and try again.";
  }
  btn.disabled = false;
  btn.textContent = label;
  return ok;
}
async function sendFeedback() {
  const sent = await postFeedback({ text: $('#fbText').value.trim(), emailInput: $('#fbEmail'), btn: $('#fbSend'), note: $('#fbNote'), details: $('#fbDiag').checked, from: 'Customize' });
  if (sent) $('#fbText').value = '';
}

function exportSettings() {
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const file = { app: 'Glass Tab', version: hasChrome ? chrome.runtime.getManifest().version : '', saved: new Date().toISOString(), settings: S };
  const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }));
  h('a', { href: url, download: `glass-tab-settings-${day}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('#backupNote').textContent = 'Settings exported.';
}
async function importSettings(file) {
  const note = $('#backupNote');
  let got = null;
  try { got = JSON.parse(await file.text()); } catch {}
  const s = got?.app === 'Glass Tab' && got.settings;
  if (!s || typeof s !== 'object' || Array.isArray(s)) { note.textContent = "That isn't a Glass Tab settings file."; return; }
  // Backups from before 1.1.2 have one countdown.
  if (!s.countdowns && s.countdown?.date) s.countdowns = [{ title: s.countdown.title || '', date: s.countdown.date }];
  // Only known settings, each the same kind as its default, and within the sync limits.
  const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
  const clean = Object.fromEntries(Object.entries(s).filter(([k, v]) => k in DEFAULTS
    && (kind(v) === kind(DEFAULTS[k]) || (k === 'coords' && (v === null || (typeof v?.lat === 'number' && typeof v?.lon === 'number'))))));
  if (clean.todos) clean.todos = clean.todos.filter((t) => typeof t?.text === 'string').slice(0, TODO_MAX).map((t) => ({ text: t.text.slice(0, 120), done: !!t.done }));
  if (clean.pins) clean.pins = clean.pins.filter((p) => typeof p?.url === 'string' && /^https?:\/\//.test(p.url)).slice(0, PIN_MAX).map((p) => ({ url: p.url.slice(0, 300), title: String(p.title || '').slice(0, 40) }));
  if (clean.layout) clean.layout = clean.layout.filter((w) => w && typeof w === 'object');
  if (clean.notes) clean.notes = clean.notes.slice(0, NOTES_MAX);
  const before = S;
  S = migrate(clean);
  colorEditorFor = '';
  renderAll();
  save();
  note.textContent = 'Settings imported.';
  toast('Settings imported', () => { S = before; colorEditorFor = ''; renderAll(); save(); note.textContent = ''; });
}

// Wallpaper and clock color swatches depend on the mode (and the user's own wallpaper
// colors), so rebuild them when those change.
let swatchMode = '';
const swatchBg = (p) => (skyShader(p) ? `center / cover ${skyURL(p)}` : layered(p) ? `center / cover ${waveURL(p)}` : p.scene === 'lamp' ? `center / cover ${lampURL(p)}` : `conic-gradient(${p.c[0]}, ${p.c[1]}, ${p.c[2]}, ${p.c[0]})`);
function buildSwatches() {
  const m = mode();
  const sig = `${m}${JSON.stringify(S.wpColors)}${photo?.thumb.length || 0}${JSON.stringify(S.clockCustom)}${S[modeSet(m).greetKey]}`;
  if (sig === swatchMode) return;
  swatchMode = sig;
  const set = modeSet(m);
  $('#swatches').replaceChildren(...Object.keys(set.presets).map((key) => {
    const p = presetOf(m, key), custom = !!S.wpColors?.[wpColorKey(m, key)];
    return h('button', {
      'data-key': key, title: custom ? `${p.name} (your colors)` : p.name, 'aria-label': p.name,
      class: custom ? 'custom' : '', style: `background: ${swatchBg(p)}`,
      onclick: () => { S[modeSet().wpKey] = key; S.wpAuto = 'off'; if (key === 'sky') checkWeatherWallpaper(); update(); },
    });
  }), ...(photo ? [h('span', { class: 'swatch-wrap' }, h('button', {
    'data-key': 'photo', title: 'Your photo', 'aria-label': 'Your photo', class: 'photo',
    style: `background: center / cover url("${photo.thumb}")`, onclick: () => { S[modeSet().wpKey] = 'photo'; S.wpAuto = 'off'; update(); },
  }), h('button', { class: 'swatch-x', title: 'Remove your photo', 'aria-label': 'Remove your photo', onclick: (e) => { e.stopPropagation(); removePhoto(); } }))] : []));
  $('#clockColors').replaceChildren(...Object.entries(set.colors).map(([key, c]) => h('button', {
    'data-key': key, title: c.name, 'aria-label': `${c.name} clock`,
    style: `background: rgb(${c.rgb})`,
    onclick: () => { S[modeSet().colorKey] = key; update(); },
  })), ...S.clockCustom[set.mode].map((hex) => h('span', { class: 'swatch-wrap' }, h('button', {
    'data-key': hex, title: `Your color ${hex}`, 'aria-label': `Your color ${hex} clock`, class: 'own',
    style: `background: ${hex}`,
    onclick: () => { S[modeSet().colorKey] = hex; update(); },
  }), h('button', { class: 'swatch-x', title: 'Remove this color', 'aria-label': `Remove your color ${hex}`, onclick: (e) => { e.stopPropagation(); removeClockColor(set.mode, hex); } }))),
  ...(S.clockCustom[set.mode].length < MAX_CLOCK_CUSTOM ? [addClockColor(set)] : []));
  // The greeting picks from the same colors as the clock, the clock's own included.
  const own = S[set.greetKey];
  const picker = h('input', { type: 'color', value: HEX.test(own) ? own : '#ffffff', 'aria-label': 'Pick your own greeting color' });
  picker.addEventListener('input', () => document.documentElement.style.setProperty('--greeting-color', picker.value));
  picker.addEventListener('change', () => { S[set.greetKey] = picker.value.toLowerCase(); update(); });
  const ownHexes = [...new Set([...S.clockCustom[set.mode], ...(HEX.test(own) ? [own] : [])])];
  $('#greetingColors').replaceChildren(...Object.entries(set.colors).map(([key, c]) => h('button', {
    'data-key': key, title: c.name, 'aria-label': `${c.name} greeting`, style: `background: rgb(${c.rgb})`,
    onclick: () => { S[modeSet().greetKey] = key; update(); },
  })), ...ownHexes.map((hex) => h('button', {
    'data-key': hex, title: `Your color ${hex}`, 'aria-label': `Your color ${hex} greeting`, class: 'own', style: `background: ${hex}`,
    onclick: () => { S[modeSet().greetKey] = hex; update(); },
  })), h('label', { class: 'add-color', title: 'Pick your own color' }, picker));
}
// "+" opens Chrome's color picker. The clock follows the picker while it's open; closing
// it keeps the color as one of yours and picks it.
function addClockColor(set) {
  const input = h('input', { type: 'color', value: `#${clockRgb(set.mode).split(', ').map((v) => (+v).toString(16).padStart(2, '0')).join('')}`, 'aria-label': 'Add your own clock color' });
  input.addEventListener('input', () => document.documentElement.style.setProperty('--clock-rgb', hexRgb(input.value)));
  input.addEventListener('change', () => {
    const hex = input.value.toLowerCase(), list = S.clockCustom[set.mode];
    if (!list.includes(hex)) S.clockCustom = { ...S.clockCustom, [set.mode]: [...list, hex].slice(-MAX_CLOCK_CUSTOM) };
    S[set.colorKey] = hex;
    update();
  });
  return h('label', { class: 'add-color', title: 'Add your own color' }, input);
}
function removeClockColor(m, hex) {
  const before = { list: S.clockCustom[m], key: S[modeSet(m).colorKey] };
  S.clockCustom = { ...S.clockCustom, [m]: before.list.filter((x) => x !== hex) };
  if (before.key === hex) S[modeSet(m).colorKey] = DEFAULTS[modeSet(m).colorKey];
  update();
  toast('Color removed', () => { S.clockCustom = { ...S.clockCustom, [m]: before.list }; S[modeSet(m).colorKey] = before.key; update(); });
}

// Customize > Wallpaper > colors: a wave wallpaper has a front and a back color (the
// bands blend between them); a glow wallpaper has a background and three glows.
const WAVE_FIELDS = [['from', 'Front'], ['to', 'Back']];
const GLOW_FIELDS = [['base', 'Background'], [0, 'Glow 1'], [1, 'Glow 2'], [2, 'Glow 3']];
let colorEditorFor = '';
function currentColors(p) {
  return p.tones ? { from: p.tones[0], to: p.tones[p.tones.length - 1] } : { base: p.base, c: [...p.c] };
}
function buildColorEditor() {
  $('#wpReset').addEventListener('click', () => {
    const { [wpColorKey(mode(), wallpaperKey(mode()))]: _, ...rest } = S.wpColors;
    S.wpColors = rest;
    colorEditorFor = '';
    update();
  });
}
function drawColorEditor() {
  const m = mode(), key = wallpaperKey(m), p = presetFor(m);
  const sig = `${m}:${key}`;
  // A photo keeps its own colors.
  $('.colors-box').hidden = key === 'photo' || key === 'sky'; // the Weather wallpaper's colors come from the weather
  $('#wpColorsFor').textContent = key === 'photo' ? '' : `· ${presetOf(m, key).name}`;
  $('#wpReset').hidden = !S.wpColors[wpColorKey(m, key)];
  if (sig === colorEditorFor) return; // don't rebuild under a picker that's being dragged
  colorEditorFor = sig;
  const now = currentColors(p);
  const fields = p.tones ? WAVE_FIELDS : GLOW_FIELDS;
  $('#wpColors').replaceChildren(...fields.map(([f, label]) => {
    const input = h('input', { type: 'color', value: typeof f === 'number' ? now.c[f] : now[f], 'aria-label': `${p.name} ${label.toLowerCase()} color` });
    input.addEventListener('input', () => {
      const next = currentColors(presetFor(m));
      if (typeof f === 'number') next.c[f] = input.value; else next[f] = input.value;
      S.wpColors = { ...S.wpColors, [wpColorKey(m, key)]: next };
      update();
    });
    return h('label', {}, input, label);
  }));
}

// Customize > To-do list: pick where the tasks live. Picking a service shows how to
// connect it; once connected, which of its lists to show.
let syncPick = 'local';
function buildSyncSettings() {
  $('#todoSource').querySelectorAll('button').forEach((b) => {
    if (b.dataset.src !== 'local' && !syncOffered(b.dataset.src)) { b.remove(); return; }
    b.addEventListener('click', () => {
      const src = b.dataset.src;
      $('#syncNote').textContent = '';
      if (src === 'local') { syncPick = 'local'; if (todoSync) disconnectSync(); else syncPanel(); return; }
      syncPick = src;
      syncPanel();
      if (src === 'todoist' && !todoSync) $('#todoistToken').focus();
    });
  });
  $('#syncConnect').addEventListener('click', () => connectSync(syncPick));
  $('#todoistToken').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); connectSync('todoist'); } });
  $('#syncList').addEventListener('change', (e) => setSyncList(e.target.value));
  $('#syncDisconnect').addEventListener('click', disconnectSync);
}
function drawSyncSettings() {
  const on = todoSync?.provider || 'local';
  // The lit chip is the one just picked, or else where the tasks live now. Picking a
  // service that isn't connected (even while another is) shows how to connect it.
  const shown = syncPick === 'local' ? on : syncPick;
  const again = shown === on && syncProblem === 'signin'; // connected, but signed out
  const setup = shown !== on || again;
  document.querySelectorAll('#todoSource button').forEach((b) => b.classList.toggle('on', b.dataset.src === shown));
  $('#syncSetup').hidden = !setup;
  $('#todoistSetup').hidden = shown !== 'todoist';
  const who = { todoist: 'Todoist', microsoft: 'Microsoft', google: 'Google' }[shown];
  if (setup) $('#syncConnect').textContent = shown === 'todoist' ? (again ? 'Connect Todoist again' : 'Connect Todoist') : `Sign in ${again ? 'again ' : ''}with ${who}`;
  $('#syncConnected').hidden = on === 'local' || setup;
  if (on !== 'local') {
    const sel = $('#syncList');
    const sig = todoSync.lists.map((l) => l.id).join();
    if (sel.dataset.sig !== sig) { sel.replaceChildren(...todoSync.lists.map((l) => h('option', { value: l.id }, l.name))); sel.dataset.sig = sig; }
    sel.value = todoSync.list;
  }
}

// What each closed group in Customize shows on its row.
function drawSummaries() {
  const m = mode(), p = presetFor(m);
  const fps = S.animated ? `${S.fps} fps${S.speed !== 1 ? ` · ${S.speed}× speed` : ''}` : 'still';
  const set = (id, text) => { $(id).textContent = text; };
  set('#sumWallpaper', `${p.name}${S.wpColors[wpColorKey(m, wallpaperKey(m))] ? ' (yours)' : ''} · ${S.appearance === 'auto' ? 'auto' : S.appearance} · ${fps}`);
  set('#sumGlass', `${S.solidGlass ? 'Less transparent' : S.clearGlass ? `Clear${S.liquid ? ' · liquid' : ''}` : S.liquid ? 'Liquid' : 'Frosted'}${S.tiles ? '' : ' · no widget tiles'}`);
  set('#sumClock', `${(FONTS[S.clockFont] || FONTS.tall).name} · ${{ solid: 'solid', clear: 'clear glass', frost: 'frosted' }[S.clockStyle]}`);
  set('#sumSearch', SEARCH_STYLES[S.searchStyle]);
  set('#sumGreeting', `${S.greeting ? `"${greetingLine()}"` : 'Greeting off'} · quote ${{ off: 'off', caption: 'under clock', widget: 'widget' }[S.quote]}`);
  set('#sumTodo', todoSync ? `${SYNC[todoSync.provider].name}${syncProblem === 'signin' ? ' · sign in again' : ''}` : 'On this computer');
  const signedIn = calAccounts().map((k) => CAL_ACCOUNTS[k].name);
  set('#sumCalendar', [...signedIn, ...(calCount ? [`${calCount} linked`] : [])].join(' · ') || 'Not linked');
  set('#sumWeather', S.useLocation ? S.coordsName || 'Your location' : S.city || 'No city yet');
  set('#sumChrome', `Glass results ${googleOn ? 'on' : 'off'}`);
  set('#sumEdit', S.editButton ? 'Button shown' : 'Press and hold');
  set('#sumBar', SHORTCUT);
  set('#sumBackup', 'Export or import');
  set('#sumFeedback', 'Ideas and bugs');
}

function syncPanel() {
  buildSwatches();
  drawColorEditor();
  drawSyncSettings();
  drawCalAccounts();
  $('#wallpaperTitle').textContent = mode() === 'light' ? 'Light mode wallpaper' : 'Dark mode wallpaper';
  drawSummaries();
  const set = modeSet();
  const mark = (sel, active) => document.querySelectorAll(`${sel} button`).forEach((b) => b.classList.toggle('on', active(b)));
  mark('#swatches', (b) => b.dataset.key === wallpaperKey(set.mode));
  mark('#wpAuto', (b) => b.dataset.auto === S.wpAuto);
  $('#wpAutoNote').textContent = S.wpAuto === 'daily' ? 'A different wallpaper each day. Picking one turns this off.'
    : wallpaperKey(mode()) !== 'sky' ? ''
    : !(S.city || S.useLocation) ? 'The Weather wallpaper shows the weather in your Weather city. Set one under Widgets › Weather.'
    : `The Weather wallpaper shows the weather in ${S.useLocation ? S.coordsName || 'your location' : S.city}${wx ? `: ${wxLabel(wx.code).toLowerCase()}${wx.day === 0 ? ' tonight' : ' now'}` : ''}. It changes when the weather does.`;
  mark('#clockColors', (b) => b.dataset.key === S[set.colorKey]);
  mark('#clockMatch', (b) => b.dataset.key === S[set.colorKey]);
  mark('#appearance', (b) => b.dataset.mode === S.appearance);
  mark('#fonts', (b) => b.dataset.key === S.clockFont);
  mark('#greetingStyles', (b) => b.dataset.key === S.greetingStyle);
  document.querySelectorAll('#greetingStyles button').forEach((b) => { b.textContent = b.dataset.key === 'custom' ? GREETINGS.custom.name : GREETINGS[b.dataset.key].text(dayPart()); });
  $('#greetingTextRow').hidden = S.greetingStyle !== 'custom';
  mark('#greetingFonts', (b) => b.dataset.key === S.greetingFont);
  mark('#greetingMatch', (b) => b.dataset.key === S[set.greetKey]);
  mark('#greetingColors', (b) => b.dataset.key === S[set.greetKey]);
  drawWidgetRows();
  $('#photoPick').textContent = photo ? 'Choose a different photo' : 'Use your own photo';
  mark('#styles', (b) => b.dataset.style === S.clockStyle);
  mark('#searchStyles', (b) => b.dataset.style === S.searchStyle);
  $('#searchNote').textContent = S.searchStyle === 'match' ? "Takes the clock's style and color, and changes with it." : S.searchStyle === 'standard' ? 'Follows the Glass settings.' : '';
  mark('#quoteModes', (b) => b.dataset.mode === S.quote);
  mark('#topBar', (b) => b.dataset.bar === S.topBar);
  $('#topBarNote').textContent = S.topBar === 'chrome' ? '' : S.topBar === 'theme' ? 'For the separate Glass Tab toolbar theme.' : "You may see a line where the page meets Chrome's top bar.";
  $('#topOwn').hidden = S.topBar !== 'own';
  $('#topColor').value = S.topColor[set.mode];
  $('#topColorLabel').textContent = set.mode === 'light' ? 'Light mode' : 'Dark mode';
  mark('#motion', (b) => Number(b.dataset.fps) === (S.animated ? S.fps : 0));
  $('#liquid').checked = S.liquid;
  $('#clearGlass').checked = S.clearGlass;
  $('#solid').checked = S.solidGlass;
  $('#tiles').checked = S.tiles;
  $('#hour24').checked = S.hour24;
  $('#editButton').checked = S.editButton;
  $('#editBtn').hidden = !S.editButton;
  $('#blur').value = S.blur;
  $('#speed').value = S.speed;
  $('#tint').value = S.tint;
  $('#size').value = S.clockSize;
  $('#greetingOn').checked = S.greeting;
  $('#greetingSize').value = S.greetingSize;
  if (document.activeElement !== $('#name')) $('#name').value = S.name;
  if (document.activeElement !== $('#greetingText')) $('#greetingText').value = S.greetingText;
  $('#city').value = S.city;
  $('#units').value = S.units;
  if (!$('#useLocation').disabled) $('#useLocation').textContent = S.useLocation ? `Using your location${S.coordsName ? ` (${S.coordsName})` : ''} · Turn off` : 'Use my location';
}

function update() {
  applyLook();
  syncPanel();
  updateClock();
  save();
}

function renderAll() {
  applyLook();
  syncPanel();
  updateClock();
  renderWidgets();
}

// ---------- init ----------
S = loadMirror();
buildPanel();
renderAll();
tick();
startSync();
loadPhoto();

(async () => {
  focusState = freshFocus(await cacheGet('focus'));
  drawFocus();
  if (!hasChrome) return;
  const raw = await chrome.storage.sync.get(null);
  synced = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, JSON.stringify(v)]));
  // Settings changed on this computer that never reached sync keep this computer's copy.
  for (const k of storedUnsynced()) if (k in S) unsynced.add(k);
  const stored = migrate({ ...raw, ...Object.fromEntries([...unsynced].map((k) => [k, S[k]])) });
  if (JSON.stringify(stored) !== JSON.stringify(S)) { S = stored; mirror(); renderAll(); }
  if (unsynced.size) flushSave();
  chrome.storage.sync.remove('widgets'); // replaced by "layout"

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.focus) { focusState = freshFocus(changes.focus.newValue); drawFocus(); }
    if (area === 'local' && changes.photo) loadPhoto();
    if (area !== 'sync') return;
    // Another tab or computer changed settings. Skip the echoes of this tab's own saves,
    // and settings this tab has a newer value of on its way.
    const next = { ...S };
    let theirs = false;
    for (const [k, { newValue }] of Object.entries(changes)) {
      const json = JSON.stringify(newValue);
      synced[k] = json;
      if (sent[k]?.includes(json) || unsynced.has(k)) continue;
      next[k] = newValue;
      theirs = true;
    }
    if (!theirs) return;
    const merged = migrate(next);
    if (JSON.stringify(merged) !== JSON.stringify(S)) { S = merged; mirror(); renderAll(); }
  });
})();

// ---------- first-run tour ----------
// A short walk-through on the first new tab: each step lights up one part of the page
// with a glass card beside it. Shown once; "Take the tour" in Customize replays it.
const placed = (k) => S.layout.some((w) => w.k === k);
const widgetEl = (k) => `.widget[data-k="${k}"]`;

// Small setup forms shown inside the tour card. Each returns the elements to show.
const TOUR_SETUP = {
  pick() {
    const keys = ['weather', 'calendar', 'todo', 'notes', 'focus', 'clocks', 'countdown', 'sites', 'pinned', 'recent'];
    const chips = h('div', { class: 'chips' }, ...keys.map((k) => h('button', {
      class: placed(k) ? 'on' : '',
      onclick: (e) => {
        // Re-arrange the whole set each time, so it stays tidy whatever is picked.
        const keys = S.layout.map((w) => w.k);
        S.layout = tidyLayout(placed(k) ? keys.filter((x) => x !== k) : [...keys, k]);
        e.currentTarget.classList.toggle('on', placed(k));
        update();
        renderWidgets();
        showTourStep(tourStep); // re-measure around the new widgets
      },
    }, WIDGETS[k].name)));
    return [chips];
  },
  weather() {
    const status = h('div', { class: 'muted tour-status' }, S.useLocation && S.coordsName ? `Showing ${S.coordsName}.` : S.city ? `Showing ${S.city}.` : '');
    const city = h('input', { placeholder: 'Your city, like London, ON', value: S.city, 'aria-label': 'City' });
    const setCity = () => {
      const v = city.value.trim();
      if (!v || v === S.city) return;
      S.city = v; S.useLocation = false;
      update(); renderWidgets();
      status.textContent = `Showing ${v}.`;
    };
    city.addEventListener('change', setCity);
    city.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); setCity(); } });
    const here = h('button', { class: 'chip', onclick: async () => {
      if (S.useLocation) { status.textContent = `Showing ${S.coordsName || 'your location'}.`; return; }
      status.textContent = 'Finding you…';
      await useMyLocation();
      status.textContent = S.useLocation ? `Showing ${S.coordsName || 'your location'}.` : $('#locNote').textContent;
    } }, 'Use my location');
    return [h('div', { class: 'tour-form' }, city, here), status];
  },
  calendar() {
    const status = h('div', { class: 'muted tour-status' });
    const link = h('input', { placeholder: "Paste your calendar's iCal link", 'aria-label': 'Calendar link' });
    cacheGet('calLinks').then((l) => { if (l?.length) { link.value = l[0]; status.textContent = 'Calendar linked.'; } });
    const go = h('button', { class: 'chip', onclick: async () => {
      $('#calLinks').value = link.value;
      await saveCalendarLinks();
      status.textContent = $('#calNote').textContent;
    } }, 'Link');
    const help = h('details', { class: 'help' }, h('summary', {}, 'Where do I find it?'),
      h('p', {}, 'Google Calendar: Settings › your calendar › "Secret address in iCal format".'),
      h('p', {}, 'iCloud: in the Calendar app, share the calendar as a Public Calendar and copy the link.'));
    return [h('div', { class: 'tour-form' }, link, go), status, help];
  },
  todo() {
    const status = h('div', { class: 'muted tour-status' });
    const task = h('input', { placeholder: 'Your first task, then press Enter', maxlength: '120', 'aria-label': 'Task' });
    task.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const text = task.value.trim();
      if (!text || !todoAdd(text)) return;
      task.value = '';
      status.textContent = `Added. ${todoList().filter((t) => !t.done).length} on your list.`;
    });
    // Tasks already in Todoist, Microsoft To Do or Google Tasks can show here instead.
    const sync = h('button', { class: 'linkish', onclick: () => { endTour(); openPanelAt('todo', '#todoSource'); } }, 'Use Todoist, Microsoft To Do or Google Tasks instead');
    return [task, status, sync];
  },
  // Glass tiles or see-through: switches live, so the choice is made by looking.
  tiles() {
    const pick = (on) => h('button', { class: S.tiles === on ? 'on' : '', onclick: (e) => {
      S.tiles = on; update();
      e.target.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === e.target));
    } }, on ? 'Glass tiles' : 'See-through');
    return [h('div', { class: 'chips' }, pick(true), pick(false))];
  },
  bar() {
    return [h('button', { class: 'chip', onclick: openBarTips }, 'Try the search bar')];
  },
  google() {
    const status = h('div', { class: 'muted tour-status' });
    const btn = h('button', { class: 'chip primary', onclick: async () => {
      status.textContent = 'Chrome will ask you to allow it…';
      status.textContent = (await setGlassGoogle(true, { remind: true })) ? 'Glass Google is on. Reload any open Google tabs to see it.' : 'Not turned on. You can turn it on any time in Customize › More › Google.';
      if (googleOn) btn.remove();
    } }, 'Turn on glass Google');
    return [btn, status];
  },
};

// The tour: what each part is, then a quick setup for the widgets that need it.
// Steps with "when" only appear if that widget is on.
const TOUR = [
  { title: 'Welcome to Glass Tab', text: "Let's set things up. It takes about a minute, and you can skip any step. If Chrome asks whether to keep this new tab page, choose Keep it: Change it back turns Glass Tab off.", next: "Let's go", skip: 'Skip setup' },
  { el: '#widgets', title: 'Pick your widgets', text: 'Choose what you want on your new tab. You can change this any time.', setup: 'pick' },
  { el: widgetEl('weather'), when: () => placed('weather'), title: 'Weather', text: 'Type your city, or let Glass Tab use your location.', setup: 'weather' },
  { el: widgetEl('calendar'), when: () => placed('calendar'), title: 'Calendar', text: 'Link your Google or iCloud calendar to see what\'s coming up. The link stays on this computer. It updates every 15 minutes.', setup: 'calendar' },
  { el: widgetEl('todo'), when: () => placed('todo'), title: 'To-do', text: 'Add a task or two. Click a task later to edit it.', setup: 'todo' },
  { el: widgetEl('sites'), when: () => placed('sites'), title: 'Top sites', text: 'The sites you visit most show up here. For sites you choose yourself, add the Pinned sites widget.' },
  { el: widgetEl('pinned'), when: () => placed('pinned'), title: 'Pinned sites', text: 'Add site keeps a site of your choice here. Hover over one and click × to remove it.' },
  { el: '#widgets', title: 'Tiles or see-through', text: 'Widgets can sit on glass tiles, or right on the wallpaper. Try both and keep the one you like. You can switch any time in Customize › Glass.', setup: 'tiles' },
  { el: '#widgets', title: 'Edit the page', text: 'Click Edit in the corner, or press and hold anything. Then click the clock, greeting, search box or wallpaper to change it, and drag widgets to move them. While editing, the S, M and L buttons change its size and × removes it. Removed something by mistake? Undo shows for a few seconds.' },
  { el: '#search', title: 'Search', text: `Search Google or type a website here. Press / to jump here. On any other site, press ${SHORTCUT} to bring up a glass search bar that also finds your tabs, does math and more.`, setup: 'bar' },
  { el: '#gear', title: 'Customize', text: 'This round button in the corner opens Customize: wallpapers (or your own photo), light or dark, motion, glass, the clock, widgets and more. The box at the top finds any setting.' },
  { when: () => !googleOn && ggState !== 'off', title: 'Make Google glass too', get text() { return GG_PITCH(); }, setup: 'google' },
  { el: '#gear', title: 'A seamless top bar', text: "If the top of the page doesn't blend into Chrome's top bar, open Customize and change Glow at the top under Wallpaper: Chrome's own if you have no theme, Glass Tab theme if you added ours. You can also match your wallpaper, pick a color or turn the glow off." },
  { title: "Chrome's footer", text: 'If Chrome shows a bar along the bottom of this page, you can hide it: right-click the bar and choose "Hide footer on New Tab page". The steps are also in Customize under More.' },
  { title: "You're all set", text: 'Make it yours. You can take this tour again any time from Customize.', next: 'Done' },
];
// What's new: one quiet line after an update, offered once to people who already took the
// setup tour. Raise NEWS_ID (and change the line in newtab.html) when there's something new.
const NEWS_ID = '1.1.13';
let activeTour = TOUR;
const tourSteps = () => activeTour.filter((s) => !s.when || s.when());
let tourStep = -1;
function startTour(steps = TOUR) {
  activeTour = steps;
  tourShown = null;
  $('#panel').hidden = true;
  $('#gear').setAttribute('aria-expanded', 'false');
  setEditing(false);
  $('#footerTip').hidden = true;
  $('#newsTip').hidden = true;
  $('#rate').hidden = true;
  $('#ggNudge').hidden = true;
  closeToast();
  $('#tour').hidden = false;
  showTourStep(0);
}
function endTour() {
  $('#tour').hidden = true;
  tourStep = -1;
  // Finishing either tour covers this update's news, so new users don't see it too.
  try { localStorage.setItem('glassTabTour', '1'); localStorage.setItem('glassTabNews', NEWS_ID); } catch {}
  // A new install starts the ideas card's three days here.
  cacheGet('ideas').then((x) => { if (!x?.since) cacheSet('ideas', { since: Date.now() }); });
  showFooterTip();
}
let tourShown = null;
function showTourStep(i) {
  const steps = tourSteps();
  i = Math.min(i, steps.length - 1);
  tourStep = i;
  const step = steps[i], ring = $('#tourRing'), card = $('#tourCard');
  // Only rebuild the setup form when the step changes, so typing isn't lost on re-measure.
  if (tourShown !== step) {
    tourShown = step;
    $('#tourExtra').replaceChildren(...(step.setup ? TOUR_SETUP[step.setup]() : []));
    $('#tourTitle').textContent = step.title;
    $('#tourText').textContent = step.text;
  }
  const target = step.el && $(step.el);
  target?.scrollIntoView({ block: 'nearest' });
  const box = target && target.offsetHeight ? target.getBoundingClientRect() : null;
  const pad = 10;
  if (box) {
    const r = parseFloat(getComputedStyle(target).borderRadius) || 16;
    Object.assign(ring.style, { left: `${box.left - pad}px`, top: `${box.top - pad}px`, width: `${box.width + pad * 2}px`, height: `${box.height + pad * 2}px`, borderRadius: `${r + pad}px` });
  } else {
    Object.assign(ring.style, { left: '50%', top: '45%', width: '0px', height: '0px', borderRadius: '50%' });
  }
  $('#tourCount').textContent = `${i + 1} of ${steps.length}`;
  $('#tourNext').textContent = step.next || (i === steps.length - 1 ? 'Done' : 'Next');
  $('#tourSkip').textContent = step.skip || 'Skip tour';
  $('#tourBack').hidden = i === 0;
  $('#tourSkip').hidden = i === steps.length - 1;
  // Card goes below the lit-up part if there's room, otherwise above, otherwise beside.
  const w = Math.min(step.setup ? 380 : 340, innerWidth - 32);
  card.style.width = `${w}px`;
  const h = card.offsetHeight;
  let left = innerWidth / 2 - w / 2, top = innerHeight * 0.45 - h / 2;
  if (box) {
    left = Math.min(innerWidth - w - 16, Math.max(16, box.left + box.width / 2 - w / 2));
    const below = box.bottom + pad + 14, above = box.top - pad - 14 - h;
    if (below + h < innerHeight) top = below;
    else if (above > 16) top = above;
    else {
      // Tall target: sit beside it instead.
      top = Math.max(16, Math.min(innerHeight - h - 16, box.top));
      left = box.right + pad + 14 + w < innerWidth ? box.right + pad + 14 : Math.max(16, box.left - pad - 14 - w);
    }
  }
  Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
  const first = $('#tourExtra input');
  (first && !first.value ? first : $('#tourNext')).focus({ preventScroll: true });
}
$('#tourNext').addEventListener('click', () => (tourStep < tourSteps().length - 1 ? showTourStep(tourStep + 1) : endTour()));
$('#tourBack').addEventListener('click', () => showTourStep(Math.max(0, tourStep - 1)));
$('#tourSkip').addEventListener('click', endTour);
$('#replayTour').addEventListener('click', () => startTour());
addEventListener('resize', () => { if (tourStep >= 0) showTourStep(tourStep); });
document.addEventListener('keydown', (e) => {
  if (tourStep < 0) return;
  if (e.key === 'Escape') endTour();
  if (e.target.closest?.('input, textarea')) return; // arrows move the text cursor there
  if (e.key === 'ArrowRight') $('#tourNext').click();
  if (e.key === 'ArrowLeft' && tourStep > 0) showTourStep(tourStep - 1);
}, true);

// ---------- footer hint ----------
// Chrome adds its own footer to extension new tab pages. Show a one-time hint on
// how to hide it (after the tour); "Got it" dismisses it for good.
function closeNews() {
  $('#newsTip').hidden = true;
  try { localStorage.setItem('glassTabNews', NEWS_ID); } catch {}
}
$('#newsTipLook').addEventListener('click', () => {
  closeNews();
  openPanelAt('glass', '#clearGlass');
});
$('#newsTipKeep').addEventListener('click', closeNews);
$('#newsTipClose').addEventListener('click', closeNews);
function showFooterTip() {
  try { if (!localStorage.getItem('glassTabFooterTip')) $('#footerTip').hidden = false; } catch {}
}
$('#footerTipClose').addEventListener('click', () => {
  $('#footerTip').hidden = true;
  try { localStorage.setItem('glassTabFooterTip', '1'); } catch {}
});

// ---------- glass Google nudge ----------
// Glass Google needs Chrome's permission for google.com, which Chrome only asks for after
// a click, so it can't come on by itself (and each computer asks once). While it's off,
// a card asks people to turn it on. "Not now" asks again in 3 days. Turning it off in
// Customize is a choice, so then the card stays away.
const GG_PITCH = () => (S.glassGoogle
  ? "You use glass Google on another computer. Turn it on here too, so your searches match this page. It's one click."
  : "Give your Google searches the same glass look as this page. It's one click, it's private, and you can turn it off any time.");
const GG_SNOOZE = 3 * 864e5;
async function maybeNudgeGoogle() {
  if (!hasChrome) return false;
  await ggChecked;
  if (googleOn || ggState === 'off' || tourStep >= 0) return false;
  if (Date.now() < ((await cacheGet('ggNudge'))?.next || 0)) return false;
  $('#ggNudgeText').textContent = GG_PITCH();
  $('#ggNudge').hidden = false;
  return true;
}
$('#ggNudgeOn').addEventListener('click', async () => {
  if (await setGlassGoogle(true)) toast('Glass Google is on. Reload Google to see it.');
});
$('#ggNudgeLater').addEventListener('click', () => {
  $('#ggNudge').hidden = true;
  cacheSet('ggNudge', { next: Date.now() + GG_SNOOZE });
});

// ---------- ideas card ----------
// After three days of use, a card asks what people would like Glass Tab to do, with a
// box to write it in. "Not now" asks again in two weeks; sending or "Don't ask again"
// ends it. Nothing is sent unless they press Send. The dates stay on this computer.
const IDEAS_AFTER = 3 * 864e5, IDEAS_SNOOZE = 14 * 864e5;
let ideasState = null;
async function maybeAskIdeas() {
  if (!hasChrome) return false;
  ideasState = (await cacheGet('ideas')) || null;
  // New installs get a start date when they finish the tour. Without one, this is someone
  // who used Glass Tab before the card existed: they've had their three days, so ask now.
  if (!ideasState?.since) { ideasState = { since: Date.now() - IDEAS_AFTER }; cacheSet('ideas', ideasState); }
  if (ideasState.done || Date.now() < (ideasState.next || ideasState.since + IDEAS_AFTER)) return false;
  if (tourStep >= 0 || !$('#footerTip').hidden) return false;
  $('#ideas').hidden = false;
  return true;
}
function closeIdeas(how) {
  $('#ideas').hidden = true;
  ideasState = how === 'later' ? { ...ideasState, next: Date.now() + IDEAS_SNOOZE } : { ...ideasState, done: true };
  cacheSet('ideas', ideasState);
}
$('#ideasSend').addEventListener('click', async () => {
  const sent = await postFeedback({ text: $('#ideasText').value.trim(), emailInput: $('#ideasEmail'), btn: $('#ideasSend'), note: $('#ideasNote'), details: false, from: 'Ideas card' });
  if (!sent) return;
  $('#ideasText').value = '';
  $('#ideasNote').textContent = 'Thank you! It went straight to the person who makes Glass Tab.';
  ideasState = { ...ideasState, done: true };
  cacheSet('ideas', ideasState);
  setTimeout(() => { $('#ideas').hidden = true; }, 3500);
});
$('#ideasLater').addEventListener('click', () => closeIdeas('later'));
$('#ideasNever').addEventListener('click', () => closeIdeas('never'));

// ---------- rating and ideas ----------
// After two weeks of use, once: a small card asking for a rating on the Chrome Web
// Store and for ideas. Both are links; nothing is sent from Glass Tab. "Not now" asks
// again in two weeks, "Never" (or using either link) ends it. The dates stay on this computer.
const RATE_AFTER = 14 * 864e5;
let rateState = null;
async function maybeAskRating() {
  if (!hasChrome) return;
  rateState = (await cacheGet('rate')) || null;
  if (!rateState?.since) { rateState = { since: Date.now() }; cacheSet('rate', rateState); return; }
  if (rateState.done || Date.now() < (rateState.next || rateState.since + RATE_AFTER)) return;
  if (tourStep >= 0 || !$('#footerTip').hidden) return; // never over a tour or the footer hint
  $('#rate').hidden = false;
}
function closeRate(how) {
  $('#rate').hidden = true;
  rateState = how === 'later' ? { ...rateState, next: Date.now() + RATE_AFTER } : { ...rateState, done: true };
  cacheSet('rate', rateState);
}
$('#rateStore').href = STORE_REVIEWS;
$('#rateIdea').href = FEEDBACK_URL;
$('#rateStore').addEventListener('click', () => closeRate('done'));
$('#rateIdea').addEventListener('click', () => closeRate('done'));
$('#rateLater').addEventListener('click', () => closeRate('later'));
$('#rateNever').addEventListener('click', () => closeRate('never'));

try {
  // Wait a moment so the widgets have drawn before the tour measures them.
  if (!localStorage.getItem('glassTabTour')) setTimeout(startTour, 600);
  else if (localStorage.getItem('glassTabNews') !== NEWS_ID) $('#newsTip').hidden = false;
  else { showFooterTip(); maybeNudgeGoogle().then(async (shown) => { if (!shown && !(await maybeAskIdeas())) maybeAskRating(); }); }
} catch {}
