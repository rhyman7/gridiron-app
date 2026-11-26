import {
  BoardGame, CONF_OPTIONS, Game, MINUS, SiteData, boardBetText, boardSpreadText, filterGames, gameStart,
  groupGames, impliedTotals, isFinal, isUnderWay, lineFor, lineMove, spreadText, teamInGroup, whereBits,
} from '../lib/games';

const team = (abbr: string) => ({ abbr, record: { w: 7, l: 4 }, offense: { ppg: 24.8 }, defense: { papg: 18.7 } });
const data: SiteData = {
  season: 2026, throughWeek: 11,
  schedule: null,
  teams: { 'Chicago Bears': team('CHI'), 'Detroit Lions': team('DET'), 'Buffalo Bills': team('BUF'), 'Kansas City Chiefs': team('KC') },
};
const g = (over: Partial<Game> = {}): Game => ({
  id: '2026_12_CHI_DET', gameday: '2026-11-26', gametime: '13:00', start: '2026-11-26T18:00Z',
  away: 'Chicago Bears', home: 'Detroit Lions', spread: 2.5, total: 47.5, stadium: 'Ford Field', city: 'Detroit, MI', indoor: true, ...over,
});

describe('the line', () => {
  it('reads a positive spread as the home team favored', () => {
    const ln = lineFor(g());
    expect(ln).toEqual({ fav: 'home', spread: 2.5, pick: false, total: 47.5 });
    expect(spreadText(data, g(), ln)).toBe(`DET ${MINUS}2.5`);
  });
  it('reads a negative spread as the away team favored, and zero as a pick', () => {
    expect(spreadText(data, g(), lineFor(g({ spread: -3 })))).toBe(`CHI ${MINUS}3`);
    expect(spreadText(data, g(), lineFor(g({ spread: 0 })))).toBe("Pick'em");
  });
  it("prefers the board's market line when the feed has the game", () => {
    const bg: BoardGame = { margin: -0.5, total: 56.4, mkt_spread: -1, mkt_total: 56.5, bets: [] };
    expect(lineFor(g(), bg)).toEqual({ fav: 'away', spread: 1, pick: false, total: 56.5 });
  });
  it('is null with no spread and no total', () => {
    expect(lineFor(g({ spread: null, total: null }))).toBeNull();
  });
  it('splits the total by the spread for implied scores', () => {
    expect(impliedTotals(lineFor(g()))).toEqual({ away: 22.5, home: 25 });
    expect(impliedTotals(lineFor(g({ spread: -3, total: 44 })))).toEqual({ away: 23.5, home: 20.5 });
    expect(impliedTotals(lineFor(g({ total: null })))).toBeNull();
  });
  it('reports the opener only when it moved half a point or more', () => {
    const game = g({ lineOpen: { spread: 1, total: 47.5, at: '2026-11-24' } });
    expect(lineMove(data, game, lineFor(game))).toEqual({ spread: `DET ${MINUS}1`, total: null });
    const flat = g({ lineOpen: { spread: 2.5, total: 47.5, at: '2026-11-24' } });
    expect(lineMove(data, flat, lineFor(flat))).toEqual({ spread: null, total: null });
  });
  it("uses the board's opener when it is older", () => {
    const game = g({ lineOpen: { spread: 2.5, total: 47.5, at: '2026-11-24' } });
    const bg: BoardGame = { total: 50, bets: [], open: { spread: -2.5, total: 54.5, at: '2026-11-17' } };
    expect(lineMove(data, game, lineFor(game), bg)).toEqual({ spread: `CHI ${MINUS}2.5`, total: 54.5 });
  });
  it('shows no movement once the game is final', () => {
    const game = g({ awayScore: 13, homeScore: 26, lineOpen: { spread: 1, total: 40, at: '2026-11-24' } });
    expect(isFinal(game)).toBe(true);
    expect(lineMove(data, game, lineFor(game))).toBeNull();
  });
});

describe('the board line', () => {
  it('writes the projected margin favorite first', () => {
    expect(boardSpreadText(data, g(), { margin: -0.5, total: 56.4, bets: [] })).toBe(`CHI ${MINUS}0.5`);
    expect(boardSpreadText(data, g(), { margin: 7.61, total: 44, bets: [] })).toBe(`DET ${MINUS}7.6`);
    expect(boardSpreadText(data, g(), { margin: 0.01, total: 44, bets: [] })).toBe("Pick'em");
  });
  it('writes a flagged bet with its price', () => {
    expect(boardBetText({ pick: 'DET +1', odds: -108 })).toBe(`DET +1 (${MINUS}108)`);
    expect(boardBetText({ pick: 'CHI -3', odds: 105 })).toBe(`CHI ${MINUS}3 (+105)`);
  });
});

describe('filters', () => {
  const games = [g(), g({ id: '2026_12_BUF_KC', away: 'Buffalo Bills', home: 'Kansas City Chiefs' })];
  it('lists Conferences, then each conference and its four divisions', () => {
    expect(CONF_OPTIONS.map(o => o.label)).toEqual(['Conferences', 'AFC', 'AFC East', 'AFC South', 'AFC North', 'AFC West', 'NFC', 'NFC East', 'NFC South', 'NFC North', 'NFC West']);
  });
  it('matches a conference or a division on either team', () => {
    expect(teamInGroup('DET', 'NFC')).toBe(true);
    expect(teamInGroup('DET', 'NFC North')).toBe(true);
    expect(teamInGroup('DET', 'AFC')).toBe(false);
    expect(filterGames(data, games, 'AFC', '').map(x => x.id)).toEqual(['2026_12_BUF_KC']);
    expect(filterGames(data, games, 'AFC West', '').map(x => x.id)).toEqual(['2026_12_BUF_KC']);
    expect(filterGames(data, games, '', '')).toHaveLength(2);
  });
  it('finds a team by part of its name or its exact abbreviation', () => {
    expect(filterGames(data, games, '', 'lions').map(x => x.id)).toEqual(['2026_12_CHI_DET']);
    expect(filterGames(data, games, '', ' KC ').map(x => x.id)).toEqual(['2026_12_BUF_KC']);
    expect(filterGames(data, games, '', 'k')).toHaveLength(1); // "k" is in "Kansas", not an abbreviation match for others
    expect(filterGames(data, games, 'NFC', 'buffalo')).toHaveLength(0);
  });
});

describe('day groups and the where line', () => {
  const BEFORE = Date.parse('2026-11-26T12:00Z'), DURING = Date.parse('2026-11-26T19:00Z');
  it('knows a game is under way from kickoff until the data has a final score', () => {
    expect(isUnderWay(g(), BEFORE)).toBe(false);
    expect(isUnderWay(g(), DURING)).toBe(true);
    expect(isUnderWay(g({ awayScore: 20, homeScore: 17 }), DURING)).toBe(false);
    expect(isUnderWay(g({ gametime: null, start: null }), DURING)).toBe(false);
  });
  it('drops the kickoff time and the forecast once a game is under way', () => {
    expect(whereBits(g({ indoor: false }), false, { temp: 34, pop: 20, wind: 12 }, DURING)).toBe('Detroit, MI');
    expect(whereBits(g({ indoor: false }), false, null, BEFORE)).toMatch(/^1:00\sPM\. Detroit, MI$/);
  });
  it('uses the UTC start when the data has it', () => {
    expect(gameStart(g()).toISOString()).toBe('2026-11-26T18:00:00.000Z');
  });
  it('reads gameday and gametime as US Eastern when there is no start', () => {
    expect(gameStart(g({ start: null })).toISOString()).toBe('2026-11-26T18:00:00.000Z'); // 1:00 PM EST
    expect(gameStart(g({ start: null, gameday: '2026-09-13' })).toISOString()).toBe('2026-09-13T17:00:00.000Z'); // 1:00 PM EDT
  });
  it('groups games in the same hour and marks a group exact only when every kickoff matches', () => {
    const a = g({ id: 'a', start: '2026-11-29T21:05Z' }), b = g({ id: 'b', start: '2026-11-29T21:25Z' });
    const c = g({ id: 'c', start: '2026-11-29T18:00Z' }), d = g({ id: 'd', start: '2026-11-29T18:00Z' });
    const groups = groupGames([a, b, c, d]);
    expect(groups.map(x => x.games.map(y => y.id))).toEqual([['c', 'd'], ['a', 'b']]);
    expect(groups.map(x => x.exact)).toEqual([true, false]);
  });
  it('says Indoors for an indoor game and never shows a forecast there', () => {
    const w = whereBits(g(), true, { temp: 40, pop: 10, wind: 8 }, BEFORE);
    expect(w).toBe('Detroit, MI. Indoors');
  });
  it('shows the forecast for an outdoor game with no label', () => {
    const w = whereBits(g({ indoor: false, city: 'Chicago, IL' }), true, { temp: 34, pop: 20, wind: 12 }, BEFORE);
    expect(w).toBe('Chicago, IL. 34°, 20% rain, 12 mph wind');
    expect(w).not.toMatch(/forecast/i);
  });
  it('drops the forecast once the game is final and notes a division game', () => {
    const w = whereBits(g({ indoor: false, awayScore: 1, homeScore: 2, divisional: true }), false, { temp: 34, pop: 20, wind: 12 });
    expect(w).toBe('Detroit, MI. Division game');
  });
});
