// WCAG 2.x contrast check for every text/background pair the design uses.
// Glass panels are rgba(20,18,31,0.85); we composite them over the darkest and the
// brightest colours that can sit behind a panel (wall, pink and cyan neon, and pure white
// as an absolute worst case), and report the minimum.
const hex = (h) => h.replace('#', '').match(/../g).map((x) => parseInt(x, 16));
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const over = (fg, a, bg) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));

const glass = hex('#14121f');
const behind = { wall: '#0b0a14', pink: '#ff2bd6', cyan: '#00e5ff', white: '#ffffff' };
const panel = Object.fromEntries(Object.entries(behind).map(([k, v]) => [k, over(glass, 0.85, hex(v))]));
const inner = (a, base) => over(hex('#0b0a14'), a, base); // inner cards rgba(11,10,20,0.7) on the panel

const texts = { text: '#ecebf5', muted: '#9a97b0', cyan: '#00e5ff', pink: '#ff2bd6' };
const backgrounds = {
  'page #0b0a14': hex('#0b0a14'),
  'surface #14121f': hex('#14121f'),
  'edge #1e1b2e (tags, keycaps)': hex('#1e1b2e'),
  'OLED #000000': hex('#000000'),
  'header rgba(11,10,20,.72) over pink': over(hex('#0b0a14'), 0.72, hex('#ff2bd6')),
  ...Object.fromEntries(Object.entries(panel).map(([k, v]) => [`glass panel over ${k}`, v])),
  ...Object.fromEntries(Object.entries(panel).map(([k, v]) => [`inner card on panel over ${k}`, inner(0.7, v)])),
};
const pairs = [
  ['text', 'body/headings'], ['muted', 'secondary text'], ['cyan', 'links, focus, accents'],
];
let fails = 0;
console.log('pair'.padEnd(58), 'ratio', ' AA(4.5)');
for (const [bgName, bg] of Object.entries(backgrounds)) {
  for (const [t, use] of pairs) {
    const r = ratio(hex(texts[t]), bg);
    const ok = r >= 4.5;
    if (!ok) fails++;
    console.log(`${t} (${use}) on ${bgName}`.padEnd(58), r.toFixed(2).padStart(5), ok ? '  pass' : '  FAIL');
  }
}
console.log(`\ndark text #0b0a14 on cyan button hover: ${ratio(hex('#0b0a14'), hex('#00e5ff')).toFixed(2)}`);
console.log(`focus ring cyan vs page (non-text, needs 3:1): ${ratio(hex('#00e5ff'), hex('#0b0a14')).toFixed(2)}`);
console.log(fails ? `\n${fails} pair(s) below 4.5:1` : '\nall pairs pass AA');
