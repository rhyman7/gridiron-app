import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BoardGame, Game, MINUS, SiteData, Weather, abbrOf, boardBetText, boardSpreadText, fmtRecord,
  impliedTotals, isFinal, isUnderWay, lineFor, lineMove, spreadText, whereBits,
} from '../lib/games';
import { blockColors } from '../lib/teamColors';
import { C, F, R } from '../theme';

// The team's block: its abbreviation, lettered in the secondary color, on its primary color.
function Slab({ abbr }: { abbr: string }) {
  const c = blockColors(abbr);
  return (
    <View style={[s.slab, { backgroundColor: c.bg }]}>
      <Text style={[s.slabText, { color: c.letter }, abbr.length > 3 && s.slabLong]} allowFontScaling={false}>{abbr}</Text>
    </View>
  );
}

function TeamRow({ data, g, side }: { data: SiteData; g: Game; side: 'away' | 'home' }) {
  const name = g[side], t = data.teams[name], other = side === 'away' ? 'home' : 'away';
  const done = isFinal(g);
  const score = done ? g[`${side}Score`] : null, otherScore = done ? g[`${other}Score`] : null;
  const lost = done && score != null && otherScore != null && score < otherScore;
  // once there's a score the row has no room for the season averages
  const sub = !t ? '' : done ? fmtRecord(t) : `${fmtRecord(t)}, ${t.offense.ppg} PPG, ${t.defense.papg} PA/G`;
  return (
    <View style={[s.team, lost && s.lost]}>
      <Slab abbr={t ? t.abbr : name.slice(0, 3).toUpperCase()} />
      <View style={s.teamText}>
        <Text style={s.name} numberOfLines={2}>{name}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}
      </View>
      {score != null && <Text style={s.score}>{score}</Text>}
    </View>
  );
}

type Props = { data: SiteData; g: Game; bg: BoardGame | null; wx: Weather | null; exact: boolean; onPress: () => void };

// One game: both teams, the current spread and total (with what they opened at when they have
// moved), implied team totals, the board's line and flagged bets, and where it is played.
export default function GameCard({ data, g, bg, wx, exact, onPress }: Props) {
  const done = isFinal(g), live = isUnderWay(g);
  const ln = lineFor(g, bg), it = impliedTotals(ln), mv = done || live ? null : lineMove(data, g, ln, bg);
  const spread = spreadText(data, g, ln) || '—';
  const total = ln && ln.total != null ? String(ln.total) : '—';
  const label = `${g.away} ${g.neutral ? 'versus' : 'at'} ${g.home}. Spread ${spread.replace(MINUS, 'minus ')}. Total ${total}. Opens the full matchup.`;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => [s.card, pressed && s.pressed]}>
      <View style={s.top}>
        <View style={s.teams}>
          <TeamRow data={data} g={g} side="away" />
          <Text style={s.at}>{g.neutral ? 'vs' : 'at'}</Text>
          <TeamRow data={data} g={g} side="home" />
        </View>
        <View style={s.line}>
          <Text style={s.lineLabel}>Spread</Text>
          <Text style={s.big}>{spread}</Text>
          {!!(mv && mv.spread) && <Text style={s.move}>opened {mv.spread}</Text>}
          <Text style={[s.lineLabel, s.gap]}>Total</Text>
          <Text style={s.big}>{total}</Text>
          {!!(mv && mv.total != null) && <Text style={s.move}>opened {mv.total}</Text>}
        </View>
      </View>

      <View style={s.implied}>
        {done ? <Text style={s.impliedText}>Final</Text>
          : live ? <Text style={s.impliedText}>Under way. The score shows here when it is final.</Text>
          : !!it && <Text style={s.impliedText}>Implied {abbrOf(data, g.away)} {it.away}, {abbrOf(data, g.home)} {it.home}</Text>}
        {!done && !live && !!bg && (
          <View style={s.board}>
            <Text style={s.boardText}>Board <Text style={s.boardStrong}>{boardSpreadText(data, g, bg)}</Text>, {bg.total.toFixed(1)}</Text>
            {bg.bets.map((b, i) => <Text key={i} style={s.bet}>{boardBetText(b)}</Text>)}
          </View>
        )}
      </View>

      <View style={s.where}>
        {!!g.stadium && <Text style={s.stadium}>{g.stadium}</Text>}
        <Text style={s.sub}>{whereBits(g, exact, wx)}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.panel, borderRadius: R.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, padding: 14, marginBottom: 10 },
  pressed: { backgroundColor: C.raised },
  top: { flexDirection: 'row', alignItems: 'flex-start' },
  teams: { flex: 1, paddingRight: 10 },
  team: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  lost: { opacity: 0.55 },
  teamText: { flex: 1, marginLeft: 10 },
  slab: { width: 52, height: 40, borderRadius: R.block, alignItems: 'center', justifyContent: 'center' },
  slabText: { fontFamily: F.narrow, fontSize: 19, letterSpacing: 0.4 },
  slabLong: { fontSize: 15, letterSpacing: 0 },
  name: { fontFamily: F.narrow, fontSize: 20, lineHeight: 22, color: C.text },
  sub: { fontFamily: F.regular, fontSize: 13, lineHeight: 17, color: C.dim },
  score: { fontFamily: F.narrow, fontSize: 24, color: C.text, marginLeft: 8, minWidth: 30, textAlign: 'right' },
  at: { fontFamily: F.regular, fontSize: 12, color: C.dim, marginLeft: 62, marginVertical: 1 },
  line: { minWidth: 92, flexShrink: 0, alignItems: 'flex-end' },
  lineLabel: { fontFamily: F.regular, fontSize: 12, color: C.dim },
  gap: { marginTop: 8 },
  big: { fontFamily: F.narrow, fontSize: 22, lineHeight: 25, color: C.text },
  move: { fontFamily: F.regular, fontSize: 12, color: C.text, textAlign: 'right' },
  implied: { marginTop: 10, paddingTop: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border },
  impliedText: { fontFamily: F.regular, fontSize: 13, color: C.text },
  board: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginTop: 4 },
  boardText: { fontFamily: F.regular, fontSize: 13, color: C.dim, marginRight: 6 },
  boardStrong: { fontFamily: F.semi, color: C.text },
  bet: { fontFamily: F.semi, fontSize: 12, color: C.goodInk, backgroundColor: C.goodBg, borderRadius: R.pill, paddingHorizontal: 6, paddingVertical: 1, marginRight: 6, marginTop: 2, overflow: 'hidden' },
  where: { marginTop: 8 },
  stadium: { fontFamily: F.regular, fontSize: 13, color: C.text },
});
