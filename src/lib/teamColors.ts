// Team colors, ported from the NFL dashboard's teamcolors.js (rhyman7/nfl). Keep the two in step:
// TEAM_COLORS[abbr] = [primary, secondary]. The primary fills the team's block; the secondary
// letters it. Lettering on a block is never black (see tcLetter).

export const TEAM_COLORS: Record<string, [string, string]> = {
  ARI: ['#97233F', '#000000'], ATL: ['#A71930', '#000000'], BAL: ['#241773', '#9E7C0C'], BUF: ['#00338D', '#C60C30'],
  CAR: ['#0085CA', '#101820'], CHI: ['#C83803', '#0B162A'], CIN: ['#FB4F14', '#000000'], CLE: ['#FF3C00', '#311D00'],
  DAL: ['#003594', '#869397'], DEN: ['#FB4F14', '#002244'], DET: ['#0076B6', '#B0B7BC'], GB: ['#203731', '#FFB612'],
  HOU: ['#A71930', '#03202F'], IND: ['#002C5F', '#FFFFFF'], JAX: ['#006778', '#D7A22A'], KC: ['#E31837', '#FFB81C'],
  LV: ['#A5ACAF', '#000000'], LAC: ['#0080C6', '#FFC20E'], LA: ['#003594', '#FFA300'], LAR: ['#003594', '#FFA300'],
  MIA: ['#008E97', '#FC4C02'], MIN: ['#4F2683', '#FFC62F'], NE: ['#C60C30', '#002244'], NO: ['#D3BC8D', '#101820'],
  NYG: ['#0B2265', '#A71930'], NYJ: ['#125740', '#FFFFFF'], PHI: ['#004C54', '#A5ACAF'], PIT: ['#FFB612', '#101820'],
  SF: ['#AA0000', '#B3995D'], SEA: ['#69BE28', '#002244'], TB: ['#D50A0A', '#34302B'], TEN: ['#4B92DB', '#0C2340'],
  WAS: ['#5A1414', '#FFB612'],
};
const TC_FALLBACK: [string, string] = ['#3A3F47', '#F2F1EE']; // a team the table doesn't know

function tcRgb(hex: string): number[] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
}
function tcLum(hex: string): number {
  const [r, g, b] = tcRgb(hex).map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function tcContrast(a: string, b: string): number {
  const x = tcLum(a), y = tcLum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function tcHsl(hex: string): [number, number, number] {
  const [r, g, b] = tcRgb(hex), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function tcHex(h: number, s: number, l: number): string {
  const f = (p: number, q: number, t: number) => {
    t = (t + 1) % 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const rgb = s ? [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)] : [l, l, l];
  return '#' + rgb.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
}

// The secondary color as lettering on the team's block. Used exactly as listed whenever it can
// be read there: 3:1 against the block for big bold lettering, 4.5:1 for small lines. Grays are
// held to 4.5:1 at any size. Lettering is never black: a black secondary letters the block in
// white, and so does a secondary darker than the block that can't be read on it. A lighter
// secondary that falls short moves lighter in the same hue; if that would wash it out, white.
export function tcLetter(sec: string | undefined, bg: string, big: boolean): string {
  if (!sec) return '#ffffff';
  const [h, s, l] = tcHsl(sec), rgb = tcRgb(sec);
  const neutral = Math.max(...rgb) - Math.min(...rgb) < 0.1; // black, white or gray
  if (neutral && l < 0.3) return '#ffffff'; // black (or near it)
  const floor = big && (!neutral || l > 0.85) ? 3 : 4.5;
  if (tcContrast(sec, bg) >= floor) return sec;
  if (neutral || tcLum(sec) <= tcLum(bg)) return '#ffffff';
  for (let step = 1; step <= 100; step++) {
    const x = l + step / 100;
    if (x > 1) break;
    const c = tcHex(h, s, x);
    if (tcContrast(c, bg) < floor) continue;
    return l >= 0.25 && l <= 0.8 && x > 0.9 ? '#ffffff' : c;
  }
  return '#ffffff';
}

export type BlockColors = { bg: string; letter: string };
const CACHE: Record<string, BlockColors> = {};
// The team's block: its primary color, and the secondary as the block's big lettering.
export function blockColors(abbr: string): BlockColors {
  if (CACHE[abbr]) return CACHE[abbr];
  const [bg, sec] = TEAM_COLORS[abbr] || TC_FALLBACK;
  return (CACHE[abbr] = { bg, letter: tcLetter(sec, bg, true) });
}
