import { TEAM_COLORS, blockColors, tcLetter } from '../lib/teamColors';

describe('team block lettering', () => {
  it('is never black for any team', () => {
    for (const abbr of Object.keys(TEAM_COLORS)) expect(blockColors(abbr).letter.toLowerCase()).not.toBe('#000000');
  });
  // What the website's own teamcolors.js gives for every team (block color, big lettering), captured
  // from rhyman7/nfl on Nov 26, 2026. If the site's rule or table changes, update both together.
  it('matches the website block for block', () => {
    const site: Record<string, [string, string]> = {"ARI": ["#97233F", "#ffffff"], "ATL": ["#A71930", "#ffffff"], "BAL": ["#241773", "#9E7C0C"], "BUF": ["#00338D", "#f33b5e"], "CAR": ["#0085CA", "#ffffff"], "CHI": ["#C83803", "#0B162A"], "CIN": ["#FB4F14", "#ffffff"], "CLE": ["#FF3C00", "#311D00"], "DAL": ["#003594", "#ffffff"], "DEN": ["#FB4F14", "#002244"], "DET": ["#0076B6", "#ffffff"], "GB": ["#203731", "#FFB612"], "HOU": ["#A71930", "#ffffff"], "IND": ["#002C5F", "#FFFFFF"], "JAX": ["#006778", "#daa93b"], "KC": ["#E31837", "#ffc64a"], "LV": ["#A5ACAF", "#ffffff"], "LAC": ["#0080C6", "#ffd455"], "LA": ["#003594", "#FFA300"], "LAR": ["#003594", "#FFA300"], "MIA": ["#008E97", "#ffdbcb"], "MIN": ["#4F2683", "#FFC62F"], "NE": ["#C60C30", "#ffffff"], "NO": ["#D3BC8D", "#ffffff"], "NYG": ["#0B2265", "#dc213f"], "NYJ": ["#125740", "#FFFFFF"], "PHI": ["#004C54", "#ffffff"], "PIT": ["#FFB612", "#ffffff"], "SF": ["#AA0000", "#b8a067"], "SEA": ["#69BE28", "#002244"], "TB": ["#D50A0A", "#ffffff"], "TEN": ["#4B92DB", "#0C2340"], "WAS": ["#5A1414", "#FFB612"]};
    expect(Object.keys(TEAM_COLORS).sort()).toEqual(Object.keys(site).sort());
    for (const [abbr, [bg, letter]] of Object.entries(site)) expect([abbr, blockColors(abbr)]).toEqual([abbr, { bg, letter }]);
  });
  it('turns a black secondary white', () => {
    expect(blockColors('ARI').letter).toBe('#ffffff');
    expect(blockColors('CIN').letter).toBe('#ffffff');
  });
  it('keeps a readable secondary exactly as listed', () => {
    expect(blockColors('GB').letter).toBe('#FFB612');
    expect(blockColors('IND').letter).toBe('#FFFFFF');
  });
  it('uses white when a dark secondary cannot be read on the block', () => {
    expect(tcLetter('#002244', '#C60C30', true)).toBe('#ffffff'); // NE navy on red
  });
  it('falls back for a team it does not know', () => {
    expect(blockColors('XYZ')).toEqual({ bg: '#3A3F47', letter: '#F2F1EE' });
  });
});
