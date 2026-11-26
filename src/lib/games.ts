// This week's games: types for the site's data files and the same line, implied-score, grouping
// and filter rules as the NFL dashboard's This Week's Matchups page (rhyman7/nfl: common.js,
// matchups.js). Pure functions, no network and no React, so they can be unit-tested.

export const MINUS = '−'; // a real minus sign for the numbers on the page

export type Game = {
  id: string;
  gameday: string;
  gametime?: string | null;
  start?: string | null;
  away: string;
  home: string;
  awayScore?: number | null;
  homeScore?: number | null;
  spread?: number | null; // + = home favored
  total?: number | null;
  stadium?: string | null;
  city?: string | null;
  neutral?: boolean;
  indoor?: boolean | null;
  divisional?: boolean;
  lat?: number | null;
  lon?: number | null;
  lineOpen?: { spread?: number | null; total?: number | null; at?: string | null } | null;
};
export type Team = {
  abbr: string;
  record: { w: number; l: number; t?: number };
  offense: { ppg?: number };
  defense: { papg?: number };
};
export type SiteData = {
  season: number;
  throughWeek: number;
  schedule: { week: number; games: Game[]; byes?: string[] } | null;
  teams: Record<string, Team>;
};
export type BoardBet = { m?: string; pick: string; odds?: number | null };
export type BoardGame = {
  margin?: number | null; // + = home
  total: number;
  mkt_spread?: number | null; // + = home favored
  mkt_total?: number | null;
  bets: BoardBet[];
  open?: { spread?: number | null; total?: number | null; at?: string | null } | null;
};
export type Board = { season: number; week: number; games: Record<string, BoardGame>; prev?: boolean };
export type Weather = { temp: number; pop: number | null; wind: number | null };

export const abbrOf = (data: SiteData, name: string) => (data.teams[name] ? data.teams[name].abbr : name);

// Kickoff as a Date. Uses `start` (UTC) when the data has it, otherwise gameday + gametime,
// which nflverse gives in US Eastern time.
export function gameStart(g: Game): Date {
  if (g.start) return new Date(g.start);
  if (!g.gametime) return new Date(g.gameday + 'T12:00:00');
  const guess = new Date(`${g.gameday}T${g.gametime}:00Z`);
  const etHour = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(guess);
  const offset = (guess.getUTCHours() - etHour + 24) % 24;
  return new Date(guess.getTime() + offset * 3600 * 1000);
}

export const isFinal = (g: Game) => g.awayScore != null && g.homeScore != null;
// Kicked off but no final score in the data yet. The website shows a live score here (from ESPN);
// the app does not, so it says the game is under way.
export const isUnderWay = (g: Game, now: number = Date.now()) => !isFinal(g) && !!g.gametime && gameStart(g).getTime() <= now;

export const fmtRecord = (t: Team) => `${t.record.w}-${t.record.l}${t.record.t ? '-' + t.record.t : ''}`;

export type Line = { fav: 'away' | 'home' | null; spread: number | null; pick: boolean; total: number | null };

// The current line: the value board's market line when its feed has the game, otherwise the
// week's line in the site's data. (The website also reads a live line from ESPN; the app does
// not, so a line can sit a little behind the site's between board builds.)
export function lineFor(g: Game, bg?: BoardGame | null): Line | null {
  const s = bg && bg.mkt_spread != null ? bg.mkt_spread : g.spread;
  const total = bg && bg.mkt_total != null ? bg.mkt_total : g.total || null;
  let fav: Line['fav'] = null, spread: number | null = null, pick = false;
  if (s != null) {
    if (s === 0) pick = true;
    else { fav = s > 0 ? 'home' : 'away'; spread = Math.abs(s); }
  }
  if (!pick && !fav && total == null) return null;
  return { fav, spread, pick, total };
}

// "CLE −2.5" / "Pick'em"
export function spreadText(data: SiteData, g: Game, ln: Line | null): string {
  if (!ln) return '';
  return ln.pick ? "Pick'em" : ln.fav ? `${abbrOf(data, g[ln.fav])} ${MINUS}${ln.spread}` : '';
}

// Implied team totals from the spread and O/U: favorite = (total + spread) / 2.
export function impliedTotals(ln: Line | null): { away: number; home: number } | null {
  if (!ln || ln.total == null) return null;
  const half = ln.pick || !ln.fav || ln.spread == null ? 0 : ln.spread / 2;
  const fav = ln.total / 2 + half, dog = ln.total / 2 - half;
  const away = ln.fav === 'home' ? dog : fav, home = ln.fav === 'home' ? fav : dog;
  return { away: +away.toFixed(1), home: +home.toFixed(1) };
}

function spreadLabel(data: SiteData, g: Game, homeSpread: number): string {
  if (homeSpread === 0) return 'PK';
  return homeSpread > 0 ? `${abbrOf(data, g.home)} ${MINUS}${homeSpread}` : `${abbrOf(data, g.away)} ${MINUS}${-homeSpread}`;
}

// What the line opened at, for whichever of the spread and total has moved half a point or more.
// The opener is the board's first line for the game when it is older than the site's.
export function lineMove(data: SiteData, g: Game, ln: Line | null, bg?: BoardGame | null): { spread: string | null; total: number | null } | null {
  const bo = bg && bg.open;
  const o = bo && bo.at && (!g.lineOpen || !g.lineOpen.at || bo.at < g.lineOpen.at) ? bo : g.lineOpen;
  if (!o || !ln || isFinal(g)) return null;
  const cur = ln.pick ? 0 : ln.fav === 'home' ? ln.spread : ln.fav === 'away' && ln.spread != null ? -ln.spread : null;
  return {
    spread: cur != null && o.spread != null && Math.abs(cur - o.spread) >= 0.5 ? spreadLabel(data, g, o.spread) : null,
    total: ln.total != null && o.total != null && Math.abs(ln.total - o.total) >= 0.5 ? o.total : null,
  };
}

// "DAL −7.6": the board's projected margin as a spread, favorite first.
export function boardSpreadText(data: SiteData, g: Game, bg: BoardGame): string {
  if (bg.margin == null) return '';
  if (Math.abs(bg.margin) < 0.05) return "Pick'em";
  return `${abbrOf(data, bg.margin > 0 ? g.home : g.away)} ${MINUS}${Math.abs(bg.margin).toFixed(1)}`;
}
export function boardBetText(b: BoardBet): string {
  return `${b.pick.replace(/ -(?=\d)/, ' ' + MINUS)}${b.odds != null ? ` (${b.odds > 0 ? '+' : MINUS}${Math.abs(b.odds)})` : ''}`;
}

/* ---------------- Conferences filter and Find a team ---------------- */
export const DIVISIONS: Record<string, string[]> = {
  'AFC East': ['BUF', 'MIA', 'NE', 'NYJ'], 'AFC North': ['BAL', 'CIN', 'CLE', 'PIT'],
  'AFC South': ['HOU', 'IND', 'JAX', 'TEN'], 'AFC West': ['DEN', 'KC', 'LAC', 'LV'],
  'NFC East': ['DAL', 'NYG', 'PHI', 'WAS'], 'NFC North': ['CHI', 'DET', 'GB', 'MIN'],
  'NFC South': ['ATL', 'CAR', 'NO', 'TB'], 'NFC West': ['ARI', 'LA', 'SEA', 'SF'],
};
// The dropdown's order: Conferences (every game), AFC and its divisions, NFC and its divisions.
export const CONF_OPTIONS: { value: string; label: string; indent: boolean }[] = [
  { value: '', label: 'Conferences', indent: false },
  ...['AFC', 'NFC'].flatMap(c => [
    { value: c, label: c, indent: false },
    ...['East', 'South', 'North', 'West'].map(d => ({ value: `${c} ${d}`, label: `${c} ${d}`, indent: true })),
  ]),
];
export function teamInGroup(abbr: string, group: string): boolean {
  return Object.keys(DIVISIONS).some(d => (d === group || d.startsWith(group + ' ')) && DIVISIONS[d].includes(abbr));
}
// A game shows when either team matches.
export function filterGames(data: SiteData, games: Game[], conf: string, query: string): Game[] {
  const q = query.trim().toLowerCase();
  return games.filter(g => {
    const sides = [g.away, g.home];
    if (conf && !sides.some(n => teamInGroup(abbrOf(data, n), conf))) return false;
    if (q && !sides.some(n => n.toLowerCase().includes(q) || abbrOf(data, n).toLowerCase() === q)) return false;
    return true;
  });
}

/* ---------------- Day groups ---------------- */
export type DayGroup = { key: string; label: string; exact: boolean; games: Game[] };
const fmtTime = (d: Date) => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const kickoffText = (g: Game) => (isFinal(g) ? 'Final' : !g.gametime ? 'TBD' : fmtTime(gameStart(g)));

// Games grouped by day and kickoff hour. A group whose games all start at the same time is
// labeled with that time (1:00 PM); one that mixes times within the hour (4:05 and 4:25) is
// labeled with the hour (4:00 PM).
export function groupGames(games: Game[]): DayGroup[] {
  const groups: (DayGroup & { day: string; timed: boolean })[] = [];
  games.slice().sort((a, b) => gameStart(a).getTime() - gameStart(b).getTime()).forEach(g => {
    const d = gameStart(g);
    const day = d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    const key = day + (g.gametime ? ' ' + d.getHours() : '');
    let grp = groups[groups.length - 1];
    if (!grp || grp.key !== key) groups.push((grp = { key, day, timed: !!g.gametime, label: day, exact: false, games: [] }));
    grp.games.push(g);
  });
  groups.forEach(grp => {
    if (!grp.timed) return;
    const starts = grp.games.map(gameStart);
    const same = starts.every(s => s.getTime() === starts[0].getTime());
    const hour = new Date(starts[0]);
    hour.setMinutes(0, 0, 0);
    grp.exact = same; // every game kicks off at the time in the label
    grp.label = `${grp.day}, ${fmtTime(same ? starts[0] : hour)}`;
  });
  return groups;
}

// The second line under the stadium: kickoff time when the group's label doesn't give it, the
// city, then "Indoors" or (outdoor games, before kickoff) the forecast with no label.
export function whereBits(g: Game, exact: boolean, wx?: Weather | null, now: number = Date.now()): string {
  const bits: (string | null)[] = [];
  const started = isFinal(g) || isUnderWay(g, now);
  if (!started && !exact) bits.push(kickoffText(g));
  bits.push([g.city, g.neutral ? 'neutral site' : null].filter(Boolean).join(', '));
  if (g.indoor === true) bits.push('Indoors');
  else if (!started && wx) {
    bits.push([`${wx.temp}°`, wx.pop != null ? `${wx.pop}% rain` : null, wx.wind != null ? `${wx.wind} mph wind` : null].filter(Boolean).join(', '));
  }
  if (g.divisional) bits.push('Division game');
  return bits.filter(Boolean).join('. ');
}
