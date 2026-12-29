// Profil README uchun animatsiyali SVG'larni yaratadi: node generate.js
// Ma'lumotlar data.json va avatar-grid.json'da. Har bir bo'lim dark/light nusxada chiqadi.
const fs = require('fs');
const path = require('path');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8'));
const avatar = JSON.parse(fs.readFileSync(path.join(__dirname, 'avatar-grid.json'), 'utf8'));
const OUT = path.join(__dirname, 'assets');
fs.mkdirSync(OUT, { recursive: true });

const W = 860;
const FONT = "ui-monospace, SFMono-Regular, 'JetBrains Mono', Menlo, Consolas, monospace";

const THEMES = {
  dark: {
    bg: '#0d1117', border: '#21262d', text: '#e6edf3', muted: '#7d8590',
    lv: ['#161b22', '#4a0e12', '#8b1a20', '#d42a31', '#ff4545'], accent: '#ff4545', spark: '#ffb0b0',
    langs: ['#ff4545', '#c2262d', '#7d161c', '#ffb0b0', '#484f58'],
  },
  light: {
    bg: '#ffffff', border: '#d0d7de', text: '#1f2328', muted: '#656d76',
    lv: ['#ebedf0', '#ffcdcd', '#ff8a8a', '#e5484d', '#b3131b'], accent: '#cf222e', spark: '#ff6b70',
    langs: ['#b3131b', '#e5484d', '#ff9a9a', '#5c0a10', '#afb8c1'],
  },
};

// Animatsiya profil ochilganda bir marta o'ynaydi, keyin hammasi joyida qoladi
// SMIL "yozilish" effekti, bir marta: b soniyada boshlanadi, td soniya yoziladi
const typeAnim = (attr, from, to, b, td) =>
  `<animate attributeName="${attr}" from="${from}" to="${to}" begin="${f2(b)}s" dur="${f2(td)}s" fill="freeze"/>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const f2 = (n) => Number(n.toFixed(2));

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function svg(t, h, body, title, css = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
text{font-family:${FONT};fill:${t.text}}
.m{fill:${t.muted}}.a{fill:${t.accent}}
.on{animation:on .4s ease-out both}
.pop{transform-box:fill-box;transform-origin:center;animation:pop .5s ease-out both}
.up{animation:up .5s ease-out both}
.blink{animation:blink 1s steps(1) 4}
.pulse{animation:pulse 1.6s ease-in-out 3}
.tw{animation:tw 2.6s ease-in-out both}
@keyframes on{from{opacity:0}to{opacity:1}}
@keyframes pop{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.25)}100%{opacity:1;transform:scale(1)}}
@keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes blink{50%{opacity:0}}
@keyframes pulse{50%{opacity:.35}}
@keyframes tw{0%,100%{opacity:0}50%{opacity:1}}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important;opacity:1!important}.fx{display:none}}
</style>
<rect width="${W}" height="${h}" rx="10" fill="${t.bg}" stroke="${t.border}"/>
${body}
</svg>
`;
}

const d = (s) => `style="animation-delay:${f2(s)}s"`;
// bir marta yonib-o'chadigan katak
const twk = (x, y, s, fill, delay, dur) =>
  `<rect x="${f2(x)}" y="${f2(y)}" width="${s}" height="${s}" rx="2" fill="${fill}" class="tw" style="animation-delay:${f2(delay)}s;animation-duration:${f2(dur)}s"/>`;
// bo'lim qurilgach ko'rinadigan guruh: ichidagi effektlar bir marta o'tadi
const live = (delay, inner) => `<g class="on fx" ${d(delay)}>${inner}</g>`;
const sq = (x, y, s, fill, cls = '', delay = null) =>
  `<rect x="${f2(x)}" y="${f2(y)}" width="${s}" height="${s}" rx="2" fill="${fill}"${cls ? ` class="${cls}"` : ''}${delay !== null ? ' ' + d(delay) : ''}/>`;

function label(t, x, y, name, extra = '') {
  return `<rect x="${x}" y="${y - 10}" width="10" height="10" rx="2" fill="${t.accent}"/>
<text x="${x + 18}" y="${y}" font-size="14" font-weight="700">${esc(name)}</text>${extra ? `<text x="${x + 18 + name.length * 8.4 + 14}" y="${y}" font-size="12" class="m">${esc(extra)}</text>` : ''}`;
}

// ---------- 5x7 piksel shrift ----------
const GLYPH = {
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

// ---------- 1. header ----------
function header(t) {
  const H = 268, r = rng(7), out = [];
  // avatar: rasm piksellarga aylanadi
  const P = 9, AX = 26, AY = 26;
  const fx = [];
  avatar.forEach((row, y) => row.forEach((v, x) => {
    out.push(sq(AX + x * P, AY + y * P, P - 1, t.lv[v], 'pop', r() * 1.3));
    if (v >= 3 && r() < 0.1) fx.push(twk(AX + x * P, AY + y * P, P - 1, t.spark, r() * 3, 1.6 + r() * 2));
  }));
  // skaner chizig'i rasm bo'ylab yuradi
  const AS = avatar.length * P;
  fx.push(`<rect x="${AX - 4}" y="${AY}" width="${AS + 7}" height="${P * 2}" rx="3" fill="${t.accent}" fill-opacity=".22" class="scan"/>`);
  fx.push(`<rect x="${AX - 4}" y="${AY + P * 2 - 2}" width="${AS + 7}" height="2" fill="${t.accent}" fill-opacity=".8" class="scan"/>`);

  // ism: contribution kataklari, chapdan o'ngga yonadi
  const C = 13, NX = 272, NY = 26, cols = Math.floor((W - NX - 20) / C), rows = 9;
  const lit = new Set();
  [...data.name].forEach((ch, i) => GLYPH[ch].forEach((line, gy) => [...line].forEach((c, gx) => {
    if (c === '#') lit.add(`${1 + i * 6 + gx},${1 + gy}`);
  })));
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const on = lit.has(`${x},${y}`);
    const base = t.lv[on ? 0 : (r() < 0.05 ? 1 : 0)];
    out.push(sq(NX + x * C, NY + y * C, C - 2, base));
    if (on) {
      out.push(sq(NX + x * C, NY + y * C, C - 2, t.lv[r() < 0.8 ? 4 : 3], 'pop', 0.5 + x * 0.045 + r() * 0.12));
      if (r() < 0.3) fx.push(twk(NX + x * C, NY + y * C, C - 2, t.spark, r() * 3, 1.8 + r() * 2.2));
    } else if (r() < 0.035) {
      // bo'sh joylarda ham ba'zan katak yonib o'chadi, xuddi contribution grafigidek
      fx.push(twk(NX + x * C, NY + y * C, C - 2, t.lv[2], r() * 4, 2.5 + r() * 2));
    }
  }
  // ism bo'ylab yorug'lik to'lqini o'tadi
  fx.push(`<g clip-path="url(#nc)"><rect x="${NX}" y="${NY - 2}" width="${C * 3}" height="${rows * C + 2}" fill="url(#sheen)" class="sweep"/></g>`);
  out.push(`<defs><clipPath id="nc"><rect x="${NX}" y="${NY - 2}" width="${cols * C}" height="${rows * C + 2}"/></clipPath><linearGradient id="sheen"><stop offset="0" stop-color="${t.spark}" stop-opacity="0"/><stop offset=".5" stop-color="${t.spark}" stop-opacity=".35"/><stop offset="1" stop-color="${t.spark}" stop-opacity="0"/></linearGradient></defs>`);
  out.push(live(1.4, fx.join('')));

  // tagline yozilib chiqadi (har siklda qaytadan)
  const TY = 176, tag = data.tagline, tw = tag.length * 9.65;
  out.push(`<clipPath id="tc"><rect x="${NX}" y="${TY - 18}" height="26" width="0">${typeAnim('width', 0, f2(tw + 4), 1.9, 1.5)}</rect></clipPath>`);
  out.push(`<text x="${NX}" y="${TY}" font-size="16" font-weight="600" clip-path="url(#tc)">${esc(tag)}</text>`);
  out.push(`<g class="on" ${d(1.9)}><rect x="${NX}" y="${TY - 14}" width="9" height="17" fill="${t.accent}" class="blink">${typeAnim('x', NX, f2(NX + tw + 4), 1.9, 1.5)}</rect></g>`);
  out.push(`<g class="on" ${d(3.4)}><rect x="${NX}" y="${TY + 20}" width="9" height="9" rx="2" fill="${t.accent}" class="pulse"/><text x="${NX + 18}" y="${TY + 29}" font-size="13" class="m">${esc(data.subline)}</text></g>`);
  out.push(`<text x="${NX}" y="${TY + 62}" font-size="12" class="m on" ${d(3.6)}>github.com/<tspan class="a">${esc(data.login)}</tspan></text>`);
  const css = `.scan{animation:scan 2.8s linear both}@keyframes scan{0%{transform:translateY(0);opacity:1}85%{opacity:1}100%{transform:translateY(${AS - P * 2}px);opacity:0}}
.sweep{animation:sweep 3.2s ease-in-out both}@keyframes sweep{from{transform:translateX(-${C * 3}px)}to{transform:translateX(${cols * C}px)}}`;
  return svg(t, H, out.join('\n'), `${data.fullName}: ${data.tagline}`, css);
}

// "3d ago" kabi vaqt: data.today'ga nisbatan hisoblanadi
function ago(date) {
  const n = Math.round((Date.parse(data.today) - Date.parse(date)) / 864e5);
  return n < 1 ? 'today' : n < 7 ? `${n}d ago` : n < 30 ? `${Math.floor(n / 7)}w ago` : n < 365 ? `${Math.floor(n / 30)}mo ago` : `${Math.floor(n / 365)}y ago`;
}

// ---------- 2. about (git log) ----------
function about(t) {
  const L = 34, soc = data.socials || [], H = 78 + data.about.length * L + (soc.length ? 62 : 0), out = [];
  if (soc.length) {
    const sy = 78 + data.about.length * L, sw = (W - 52 - 12 * (soc.length - 1)) / soc.length;
    out.push(`<line x1="26" y1="${sy - 6}" x2="${W - 26}" y2="${sy - 6}" stroke="${t.border}"/>`);
    soc.forEach((s, i) => {
      const x = 26 + i * (sw + 12);
      out.push(`<g class="pop" ${d(2.4 + i * 0.15)}><rect x="${f2(x)}" y="${sy + 6}" width="${f2(sw)}" height="36" rx="8" fill="none" stroke="${t.lv[3]}"/><rect x="${f2(x + 14)}" y="${sy + 18}" width="12" height="12" rx="2" fill="${t.accent}"/><text x="${f2(x + 36)}" y="${sy + 29}" font-size="13" font-weight="700">${esc(s.name)}</text><text x="${f2(x + sw - 14)}" y="${sy + 29}" font-size="11" text-anchor="end" class="m">${esc(s.handle)}</text></g>`);
    });
  }
  out.push(label(t, 26, 36, 'about', '$ git log --oneline --graph'));
  out.push(`<line x1="38" y1="62" x2="38" y2="${70 + (data.about.length - 1) * L}" stroke="${t.lv[2]}" stroke-width="2" class="on" ${d(0.2)}/>`);
  data.about.forEach((c, i) => {
    const y = 76 + i * L, dl = 0.3 + i * 0.28;
    let x = 66;
    const parts = [`<rect x="32" y="${y - 10}" width="12" height="12" rx="2" fill="${i === 0 ? t.accent : t.lv[3]}"/>`];
    parts.push(`<text x="${x}" y="${y}" font-size="13" class="a">${c.hash}</text>`);
    x += 7 * 7.8 + 12;
    if (c.head) {
      const s = '(HEAD -> main)';
      parts.push(`<text x="${x}" y="${y}" font-size="13" font-weight="700" class="a">${esc(s)}</text>`);
      x += s.length * 7.8 + 10;
    }
    parts.push(`<text x="${x}" y="${y}" font-size="13">${esc(c.msg)}</text>`);
    parts.push(`<text x="${W - 26}" y="${y}" font-size="12" text-anchor="end" class="m">${esc(c.when || ago(c.date))}</text>`);
    out.push(`<g class="up" ${d(dl)}>${parts.join('')}</g>`);
  });
  // graf chizig'i bo'ylab commit nuri pastga yuguradi, HEAD esa urib turadi
  const len = (data.about.length - 1) * L;
  out.push(live(2.4, `<rect x="31" y="62" width="14" height="14" rx="3" fill="${t.spark}" class="drop"/>
<rect x="28" y="${76 - 13}" width="20" height="18" rx="4" fill="none" stroke="${t.accent}" stroke-width="1.5" class="pulse"/>`));
  const css = `.drop{animation:drop 2.2s ease-in both}@keyframes drop{0%{transform:translateY(0);opacity:0}10%{opacity:1}90%{opacity:1}100%{transform:translateY(${len}px);opacity:0}}`;
  return svg(t, H, out.join('\n'), 'About: git log', css);
}

// ---------- 3. stack ----------
function stack(t) {
  const per = 6, G = 12, TW = (W - 52 - G * (per - 1)) / per, TH = 96;
  const rows = Math.ceil(data.stack.length / per), H = 64 + rows * (TH + G) + 10, out = [];
  out.push(label(t, 26, 36, 'stack', 'periodic table of things I use'));
  data.stack.forEach((s, i) => {
    const x = 26 + (i % per) * (TW + G), y = 58 + Math.floor(i / per) * (TH + G);
    const back = s.group === 'back';
    out.push(`<g class="pop" ${d(0.2 + i * 0.09)}>
<rect x="${f2(x)}" y="${y}" width="${f2(TW)}" height="${TH}" rx="8" fill="${back ? t.lv[1] : t.bg}" fill-opacity="${back ? 0.55 : 1}" stroke="${back ? t.lv[3] : t.border}"/>
<text x="${f2(x + 10)}" y="${y + 18}" font-size="10" class="m">${String(i + 1).padStart(2, '0')}</text>
<rect x="${f2(x + TW - 18)}" y="${y + 9}" width="8" height="8" rx="2" fill="${back ? t.accent : t.lv[2]}"/>
<text x="${f2(x + TW / 2)}" y="${y + 58}" font-size="30" font-weight="700" text-anchor="middle"${back ? ' class="a"' : ''}>${esc(s.sym)}</text>
<text x="${f2(x + TW / 2)}" y="${y + 82}" font-size="11" text-anchor="middle" class="m">${esc(s.name)}</text>
</g>`);
  });
  out.push(`<g class="on" ${d(1.4)}><rect x="${W - 196}" y="27" width="9" height="9" rx="2" fill="${t.accent}"/><text x="${W - 182}" y="36" font-size="11" class="m">backend</text><rect x="${W - 112}" y="27" width="9" height="9" rx="2" fill="${t.lv[2]}"/><text x="${W - 98}" y="36" font-size="11" class="m">frontend</text></g>`);
  // plitkalar navbatma-navbat yonadi (yugurik chiroq)
  const n = data.stack.length, step = 0.3;
  const glow = data.stack.map((s, i) => {
    const x = 26 + (i % per) * (TW + G), y = 58 + Math.floor(i / per) * (TH + G);
    return `<rect x="${f2(x)}" y="${y}" width="${f2(TW)}" height="${TH}" rx="8" fill="${t.accent}" fill-opacity=".1" stroke="${t.accent}" stroke-width="2" class="glow" style="animation-delay:${f2(i * step)}s"/>`;
  }).join('');
  out.push(live(1.6, glow));
  const css = `.glow{animation:glow ${f2(n * step)}s linear both}@keyframes glow{0%{opacity:0}${f2(100 / n)}%{opacity:1}${f2(300 / n)}%,100%{opacity:0}}`;
  return svg(t, H, out.join('\n'), 'Tech stack', css);
}

// ---------- 4. stats + languages ----------
function stats(t) {
  const H = 284, TOP = 58, out = [];
  // yuqorida raqamlar, pastda kunlik commitlar: har ustun bir kun, hammasi bitta o'lchovda
  const DAYS = 28, ROWS = 10, S = 14, GX = 26, GY = 105;
  const now = Date.parse(data.today + 'T00:00:00Z');
  const days = Array.from({ length: DAYS }, (_, i) => {
    const dt = new Date(now - (DAYS - 1 - i) * 864e5);
    return { dt, n: data.contributions[dt.toISOString().slice(0, 10)] || 0 };
  });
  const max = Math.max(1, ...days.map((q) => q.n));
  const unit = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((u) => max / u <= ROWS) || Math.ceil(max / ROWS);
  out.push(label(t, GX, 36, 'stats', `contribs per day, 1 square = ${unit}`));
  data.stats.forEach((s, i) => {
    const x = GX + i * 82;
    out.push(`<g class="up" ${d(0.3 + i * 0.12)}><text x="${x}" y="${TOP + 14}" font-size="18" font-weight="700">${s.value.toLocaleString('en-US')}</text><text x="${x}" y="${TOP + 30}" font-size="11" class="m">${esc(s.label)}</text></g>`);
  });
  const fx = [];
  days.forEach(({ dt, n }, i) => {
    const x = GX + i * S, h = Math.ceil(n / unit);
    for (let k = 0; k < ROWS; k++) {
      const y = GY + (ROWS - 1 - k) * S;
      out.push(sq(x, y, S - 2, t.lv[0]));
      if (k >= h) continue;
      const lvl = k === h - 1 ? 4 : k >= h - 3 ? 3 : 2;
      out.push(sq(x, y, S - 2, t.lv[lvl], 'pop', 0.4 + i * 0.03 + k * 0.05));
      // ustun bo'ylab pastdan tepaga yorug'lik ko'tariladi
      fx.push(twk(x, y, S - 2, t.spark, i * 0.05 + k * 0.1, 2));
    }
    if (i % 7 === 0) out.push(`<text x="${x}" y="${H - 20}" font-size="10" class="m">${dt.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</text>`);
  });
  out.push(`<text x="${GX + DAYS * S - 2}" y="${H - 20}" font-size="10" text-anchor="end" class="a">today</text>`);
  out.push(live(1.8, fx.join('')));

  // languages: 10x10 vafli, 1 katak = 1%
  const LX = 470, total = data.languages.reduce((a, l) => a + l.bytes, 0);
  out.push(`<line x1="${LX - 26}" y1="${TOP}" x2="${LX - 26}" y2="${H - 20}" stroke="${t.border}"/>`);
  out.push(label(t, LX, 36, 'languages', 'by bytes, 1 square = 1%'));
  const pcts = data.languages.map((l) => (l.bytes / total) * 100);
  const cells = pcts.map((p) => Math.max(1, Math.floor(p)));
  while (cells.reduce((a, b) => a + b, 0) < 100) {
    const i = pcts.map((p, j) => p - cells[j]).reduce((bi, v, j, arr) => (v > arr[bi] ? j : bi), 0);
    cells[i]++;
  }
  while (cells.reduce((a, b) => a + b, 0) > 100) cells[cells.indexOf(Math.max(...cells))]--;
  const owner = []; cells.forEach((c, i) => { for (let k = 0; k < c; k++) owner.push(i); });
  const WS = 19, wfx = [];
  owner.forEach((o, k) => {
    const x = k % 10, y = Math.floor(k / 10);
    out.push(sq(LX + x * WS, TOP + y * WS, WS - 3, t.langs[o], 'pop', 0.4 + (x + y) * 0.05));
    // vafli ustidan diagonal to'lqin o'tadi
    wfx.push(`<rect x="${LX + x * WS}" y="${TOP + y * WS}" width="${WS - 3}" height="${WS - 3}" rx="2" fill="${t.spark}" class="wave" style="animation-delay:${f2((x + y) * 0.09)}s"/>`);
  });
  out.push(live(1.5, wfx.join('')));
  // ro'yxat vafli balandligiga teng bo'linadi, foizlar kataklar soniga mos (jami 100)
  const RX = LX + 10 * WS + 26, RH = (10 * WS) / data.languages.length;
  data.languages.forEach((l, i) => {
    const y = TOP - 1.5 + (i + 0.5) * RH;
    if (i) out.push(`<line x1="${RX}" y1="${f2(y - RH / 2)}" x2="${W - 26}" y2="${f2(y - RH / 2)}" stroke="${t.border}"/>`);
    out.push(`<g class="up" ${d(1.2 + i * 0.12)}><rect x="${RX}" y="${f2(y - 6)}" width="12" height="12" rx="2" fill="${t.langs[i]}"/><text x="${RX + 22}" y="${f2(y + 4.5)}" font-size="13">${esc(l.name)}</text><text x="${W - 26}" y="${f2(y + 4.5)}" font-size="13" font-weight="700" text-anchor="end">${pcts[i] < 1 ? '&lt;1' : cells[i]}%</text></g>`);
  });
  const css = `.tw{fill-opacity:.55}.wave{animation:wave 3s ease-in-out both}@keyframes wave{0%,30%,100%{opacity:0}15%{opacity:.6}}`;
  return svg(t, H, out.join('\n'), 'Stats and languages', css);
}

// ---------- 5. streak (heatmap) ----------
function streak(t) {
  const WEEKS = 30, P = 18, S = 15, GX = 64, GY = 70, out = [];
  const H = GY + 7 * P + 44;
  const today = new Date(data.today + 'T00:00:00Z');
  const end = new Date(today); end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));
  const start = new Date(end); start.setUTCDate(start.getUTCDate() - (WEEKS * 7 - 1));
  const lvl = (n) => (n === 0 ? 0 : n < 3 ? 1 : n < 10 ? 2 : n < 25 ? 3 : 4);
  const iso = (dt) => dt.toISOString().slice(0, 10);

  let total = 0, best = 0, run = 0, active = 0;
  const all = [];
  for (let dt = new Date(start); dt <= today; dt.setUTCDate(dt.getUTCDate() + 1)) {
    const n = data.contributions[iso(dt)] || 0;
    all.push(n); total += n; if (n) active++;
    run = n ? run + 1 : 0; best = Math.max(best, run);
  }
  // bugun hali commit bo'lmasa, streak uzilgan hisoblanmaydi
  let cur = 0; for (let i = all.length - (all[all.length - 1] ? 1 : 2); i >= 0 && all[i]; i--) cur++;

  out.push(label(t, 26, 36, 'streak', `last ${WEEKS} weeks`));
  ['Mon', 'Wed', 'Fri'].forEach((nm, i) => out.push(`<text x="26" y="${GY + (1 + i * 2) * P + 12}" font-size="10" class="m">${nm}</text>`));
  let lastMonth = -1;
  const r = rng(11), fx = [];
  for (let w = 0; w < WEEKS; w++) {
    for (let dd = 0; dd < 7; dd++) {
      const dt = new Date(start); dt.setUTCDate(dt.getUTCDate() + w * 7 + dd);
      if (dd === 0 && dt.getUTCMonth() !== lastMonth && dt.getUTCDate() <= 7) {
        lastMonth = dt.getUTCMonth();
        out.push(`<text x="${GX + w * P}" y="${GY - 10}" font-size="10" class="m">${dt.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}</text>`);
      }
      if (dt > today) continue;
      const n = data.contributions[iso(dt)] || 0;
      const x = GX + w * P, y = GY + dd * P;
      out.push(sq(x, y, S, t.lv[0]));
      if (n) {
        out.push(sq(x, y, S, t.lv[lvl(n)], 'pop', 0.2 + w * 0.05 + dd * 0.03));
        if (lvl(n) >= 3) fx.push(twk(x, y, S, t.spark, r() * 2, 1.6 + r() * 1.2));
      } else if (r() < 0.04) fx.push(twk(x, y, S, t.lv[1], r() * 5, 3 + r() * 2));
      if (iso(dt) === data.today) out.push(`<rect x="${x - 2}" y="${y - 2}" width="${S + 4}" height="${S + 4}" rx="3" fill="none" stroke="${t.accent}" stroke-width="1.5" class="pulse"/>`);
    }
  }
  // heatmap bo'ylab yorug'lik ustuni chapdan o'ngga yuradi
  fx.push(`<g clip-path="url(#hc)"><rect x="${GX - P * 2}" y="${GY - 3}" width="${P * 2}" height="${7 * P + 3}" fill="url(#hs)" class="sweep"/></g>`);
  out.push(`<defs><clipPath id="hc"><rect x="${GX}" y="${GY - 3}" width="${WEEKS * P}" height="${7 * P + 3}"/></clipPath><linearGradient id="hs"><stop offset="0" stop-color="${t.accent}" stop-opacity="0"/><stop offset=".7" stop-color="${t.accent}" stop-opacity=".28"/><stop offset="1" stop-color="${t.spark}" stop-opacity=".6"/></linearGradient></defs>`);
  out.push(live(1.8, fx.join('')));
  // legend
  const LY = GY + 7 * P + 20;
  out.push(`<text x="${GX}" y="${LY}" font-size="10" class="m">less</text>`);
  t.lv.forEach((c, i) => out.push(sq(GX + 32 + i * 15, LY - 10, 11, c)));
  out.push(`<text x="${GX + 32 + 5 * 15 + 4}" y="${LY}" font-size="10" class="m">more</text>`);

  // yon panel
  const BX = GX + WEEKS * P + 30, BW = W - BX - 26, items = [
    [total, 'contributions'], [`${cur} days`, 'current streak'], [`${best} days`, 'longest streak'], [active, 'active days'],
  ];
  out.push(`<rect x="${BX}" y="${GY - 4}" width="${BW}" height="${7 * P + 4}" rx="8" fill="none" stroke="${t.border}"/>`);
  items.forEach(([v, k], i) => {
    const y = GY + 26 + i * 31;
    out.push(`<g class="up" ${d(1.6 + i * 0.15)}><text x="${BX + 16}" y="${y}" font-size="17" font-weight="700"${i === 1 ? ' class="a"' : ''}>${esc(v)}</text><text x="${BX + BW - 14}" y="${y}" font-size="11" text-anchor="end" class="m">${esc(k)}</text></g>`);
  });
  const css = `.sweep{animation:sweep 3.5s linear both}@keyframes sweep{from{transform:translateX(0)}to{transform:translateX(${(WEEKS + 2) * P}px)}}`;
  return svg(t, H, out.join('\n'), `Contribution streak: ${total} contributions`, css);
}

// ---------- 6. projects ----------
function projects(t) {
  const G = 14, CW = (W - 52 - G) / 2, CH = 128, n = data.projects.length, H = 60 + Math.ceil(n / 2) * (CH + G) + 8, out = [];
  out.push(label(t, 26, 36, 'projects', 'what I have built'));
  data.projects.forEach((p, i) => {
    const cw = n % 2 && i === n - 1 ? W - 52 : CW; // toq qolgan oxirgi karta butun qatorni egallaydi
    const x = 26 + (i % 2) * (CW + G), y = 56 + Math.floor(i / 2) * (CH + G);
    const tags = []; let tx = x + 18;
    p.tags.forEach((tg) => {
      const w = tg.length * 6.6 + 16;
      tags.push(`<rect x="${f2(tx)}" y="${y + CH - 34}" width="${f2(w)}" height="20" rx="10" fill="${t.lv[1]}" fill-opacity=".6"/><text x="${f2(tx + w / 2)}" y="${y + CH - 20}" font-size="11" text-anchor="middle">${esc(tg)}</text>`);
      tx += w + 8;
    });
    out.push(`<g class="up" ${d(0.3 + i * 0.2)}>
<rect x="${f2(x)}" y="${y}" width="${f2(cw)}" height="${CH}" rx="8" fill="none" stroke="${t.border}"/>
<rect x="${f2(x)}" y="${y + 14}" width="3" height="22" fill="${t.accent}"/>
<text x="${f2(x + 18)}" y="${y + 31}" font-size="16" font-weight="700">${esc(p.title)}</text>
<text x="${f2(x + cw - 16)}" y="${y + 30}" font-size="11" text-anchor="end" class="${p.status === 'public' ? 'a' : 'm'}">${esc(p.status)}</text>
${p.desc.map((ln, k) => `<text x="${f2(x + 18)}" y="${y + 56 + k * 18}" font-size="12" class="m">${esc(ln)}</text>`).join('')}
${tags.join('')}
</g>`);
    // karta chetidan yorug'lik yuguradi, chap chiziq urib turadi
    out.push(live(1.2 + i * 0.2, `<rect x="${f2(x + 8)}" y="${y - 1}" width="60" height="2" rx="1" fill="${t.accent}" class="run" style="--r:${f2(cw - 76)}px;animation-delay:${f2(i * 0.6)}s"/><rect x="${f2(x + 8)}" y="${y + CH - 1}" width="60" height="2" rx="1" fill="${t.accent}" class="run" style="--r:${f2(cw - 76)}px;animation-delay:${f2(i * 0.6 + 1.5)}s"/><rect x="${f2(x)}" y="${y + 14}" width="3" height="22" fill="${t.spark}" class="pulse"/>`));
  });
  const css = `.run{animation:run 3s ease-in-out both}@keyframes run{0%{transform:translateX(0);opacity:0}10%,90%{opacity:1}100%{transform:translateX(var(--r));opacity:0}}`;
  return svg(t, H, out.join('\n'), 'Projects', css);
}

// ---------- 7. footer (git push) ----------
function footer(t) {
  const H = 176, out = [], cmd = 'git push origin main', cw = cmd.length * 8.4;
  out.push(`<text x="26" y="42" font-size="14" font-weight="700" class="a">$</text>`);
  out.push(`<clipPath id="fc"><rect x="44" y="26" height="22" width="0">${typeAnim('width', 0, f2(cw + 4), 0.4, 1.1)}</rect></clipPath>`);
  out.push(`<text x="44" y="42" font-size="14" font-weight="700" clip-path="url(#fc)">${cmd}</text>`);
  out.push(`<rect x="44" y="29" width="8" height="16" fill="${t.accent}" class="blink">${typeAnim('x', 44, f2(48 + cw), 0.4, 1.1)}</rect>`);
  const lines = [
    [`Enumerating objects: ${data.stats[0].value}, done.`, 'm'],
    ['Writing objects: 100% (contribution squares)', 'm'],
    [`To github.com/${data.login}`, 'm'],
  ];
  lines.forEach(([s, c], i) => out.push(`<text x="26" y="${70 + i * 19}" font-size="12" class="${c} on" ${d(1.7 + i * 0.25)}>${esc(s)}</text>`));
  const BY = 132, N = 58, BS = (W - 52) / N;
  for (let i = 0; i < N; i++) out.push(sq(26 + i * BS, BY, BS - 3, t.lv[0]));
  for (let i = 0; i < N; i++) out.push(sq(26 + i * BS, BY, BS - 3, t.lv[i % 9 === 4 ? 4 : 3], 'on', 2.5 + i * 0.03));
  // to'lgan chiziq ustidan yorug'lik qaytib-qaytib o'tadi
  out.push(live(4.3, Array.from({ length: N }, (_, i) => twk(26 + i * BS, BY, BS - 3, t.spark, i * 0.035, 2)).join('')));
  out.push(`<text x="${W - 26}" y="${BY - 10}" font-size="12" font-weight="700" text-anchor="end" class="a on" ${d(4.3)}>   main -&gt; main  ✓ thanks for visiting</text>`);
  return svg(t, H, out.join('\n'), 'git push origin main');
}

const sections = { header, about, stack, stats, streak, projects, footer };
for (const [name, fn] of Object.entries(sections)) {
  for (const [tn, t] of Object.entries(THEMES)) {
    fs.writeFileSync(path.join(OUT, `${name}-${tn}.svg`), fn(t));
  }
}
console.log('OK:', Object.keys(sections).length * 2, 'SVG ->', OUT);
