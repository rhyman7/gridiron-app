import { TEAM_COLORS, blockColors, tcLetter } from '../lib/teamColors';
import { SITE_BLOCKS, TC_EXCEPT } from '../generated/teams';

describe('team block lettering', () => {
  it('is never black for any team', () => {
    for (const abbr of Object.keys(TEAM_COLORS)) expect(blockColors(abbr).letter.toLowerCase()).not.toBe('#000000');
  });
  // What the website's own teamColors() gives every team (block, big lettering), worked out by running
  // the site's teamcolors.js during  npm run sync-theme  (src/generated/teams.ts).
  it('matches the website block for block', () => {
    expect(Object.keys(TEAM_COLORS).sort()).toEqual(Object.keys(SITE_BLOCKS).sort());
    for (const [abbr, site] of Object.entries(SITE_BLOCKS)) expect([abbr, blockColors(abbr)]).toEqual([abbr, site]);
  });
  it('gives the exception teams their listed block and lettering', () => {
    for (const [abbr, ex] of Object.entries(TC_EXCEPT)) expect(blockColors(abbr)).toEqual({ bg: ex[0], letter: ex[1] });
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
