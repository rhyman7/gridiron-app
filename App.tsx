// Trial screen: NFL This Week's Matchups, native. One screen, read-only, built from the files the
// website already publishes. See README.md.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator, Modal, Pressable, RefreshControl, SectionList, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
// one import per weight, so only the four files used are bundled
import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { ArchivoNarrow_700Bold } from '@expo-google-fonts/archivo-narrow/700Bold';

import GameCard from './src/components/GameCard';
import { loadBoard, loadSiteData, loadWeather, matchupUrl } from './src/lib/api';
import { Board, CONF_OPTIONS, DayGroup, Game, SiteData, Weather, filterGames, groupGames } from './src/lib/games';
import { C, F, R } from './src/theme';

type Loaded = { data: SiteData; board: Board | null };

export default function App() {
  const [fontsLoaded] = useFonts({ Archivo_400Regular, Archivo_600SemiBold, Archivo_700Bold, ArchivoNarrow_700Bold });
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [wx, setWx] = useState<Record<string, Weather>>({});
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [conf, setConf] = useState('');
  const [picking, setPicking] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await loadSiteData();
      const board = await loadBoard(data);
      setLoaded({ data, board });
      setFailed(false);
      // the forecast arrives after the games are on screen, as on the site
      loadWeather((data.schedule && data.schedule.games) || []).then(setWx).catch(() => {});
    } catch (e) {
      setFailed(true); // keep whatever was on screen; the banner says it is not fresh
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const onRefresh = useCallback(async () => { setRefreshing(true); await load(); setRefreshing(false); }, [load]);

  const games: Game[] = (loaded && loaded.data.schedule && loaded.data.schedule.games) || [];
  const sections = useMemo(() => {
    if (!loaded) return [];
    return groupGames(filterGames(loaded.data, games, conf, query)).map((grp: DayGroup) => ({ ...grp, data: grp.games }));
  }, [loaded, games, conf, query]);

  const open = useCallback((g: Game) => {
    WebBrowser.openBrowserAsync(matchupUrl(g), { controlsColor: C.text, toolbarColor: C.bg, dismissButtonStyle: 'close' }).catch(() => {});
  }, []);

  if (!fontsLoaded || (!loaded && !failed)) {
    return <View style={s.center}><StatusBar style="light" /><ActivityIndicator color={C.text} /></View>;
  }

  const week = loaded && loaded.data.schedule ? loaded.data.schedule.week : null;
  const byes = (loaded && loaded.data.schedule && loaded.data.schedule.byes) || [];
  const confLabel = (CONF_OPTIONS.find(o => o.value === conf) || CONF_OPTIONS[0]).label;
  const count = `${games.length} game${games.length === 1 ? '' : 's'}`;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={s.header}>
          <Text style={s.kicker}>WEEKLY GRIDIRON BOARD · NFL</Text>
          <Text style={s.title} accessibilityRole="header">{week != null ? `Week ${week}` : "This Week's Matchups"}</Text>
          {!!loaded && games.length > 0 && (
            <Text style={s.sub}>{count}. Team stats through Week {loaded.data.throughWeek}. Pick a game for the full matchup.</Text>
          )}
          <View style={s.filters}>
            <TextInput style={s.search} value={query} onChangeText={setQuery} placeholder="Find a team" placeholderTextColor={C.dim}
              autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" returnKeyType="search" accessibilityLabel="Find a team" />
            <Pressable style={s.confBtn} onPress={() => setPicking(true)} accessibilityRole="button" accessibilityLabel={`Conferences filter: ${confLabel}`}>
              <Text style={s.confBtnText} numberOfLines={1}>{confLabel}</Text>
              <Text style={s.caret}>▾</Text>
            </Pressable>
          </View>
        </View>

        {failed && (
          <Pressable style={s.banner} onPress={onRefresh} accessibilityRole="button">
            <Text style={s.bannerText}>{loaded ? "Couldn't refresh. Showing the last copy loaded. Tap to try again." : "Couldn't load this week's games. Check your connection and tap to try again."}</Text>
          </Pressable>
        )}

        {!!loaded && (
          <SectionList
            sections={sections}
            keyExtractor={g => g.id}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={s.list}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.text} colors={[C.text]} progressBackgroundColor={C.panel} />}
            renderSectionHeader={({ section }) => (
              <View style={s.day}>
                <Text style={s.dayLabel} accessibilityRole="header">{section.label}</Text>
                {section.data.length > 1 && <Text style={s.dayCount}>{section.data.length} games</Text>}
              </View>
            )}
            renderItem={({ item, section }) => (
              <GameCard data={loaded.data} g={item} bg={(loaded.board && loaded.board.games[item.id]) || null}
                wx={wx[item.id] || null} exact={section.exact} onPress={() => open(item)} />
            )}
            ListEmptyComponent={<Text style={s.empty}>{games.length ? 'No games match those filters.' : "This week's schedule shows up after the next weekly update."}</Text>}
            ListFooterComponent={byes.length ? <Text style={s.byes}>On bye: {byes.join(', ')}</Text> : undefined}
          />
        )}

        <Modal visible={picking} transparent animationType="fade" onRequestClose={() => setPicking(false)}>
          <Pressable style={s.scrim} onPress={() => setPicking(false)} accessibilityLabel="Close">
            <View style={s.sheet}>
              {CONF_OPTIONS.map(o => (
                <Pressable key={o.value} onPress={() => { setConf(o.value); setPicking(false); }} accessibilityRole="button"
                  style={({ pressed }) => [s.opt, pressed && s.optPressed]}>
                  <Text style={[s.optText, o.indent && s.optIndent, o.value === conf && s.optOn]}>{o.label}</Text>
                  {o.value === conf && <Text style={s.optOn}>✓</Text>}
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  kicker: { fontFamily: F.semi, fontSize: 11, letterSpacing: 1.2, color: C.dim },
  title: { fontFamily: F.narrow, fontSize: 34, lineHeight: 38, color: C.text, marginTop: 2 },
  sub: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.dim, marginTop: 2 },
  filters: { flexDirection: 'row', marginTop: 12 },
  search: { flex: 1, height: 44, borderRadius: R.ctl, backgroundColor: C.panel, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, paddingHorizontal: 12, color: C.text, fontFamily: F.regular, fontSize: 16 },
  confBtn: { height: 44, marginLeft: 8, paddingHorizontal: 14, borderRadius: R.pill, backgroundColor: C.panel, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, flexDirection: 'row', alignItems: 'center', maxWidth: 150 },
  confBtnText: { fontFamily: F.semi, fontSize: 15, color: C.text, flexShrink: 1 },
  caret: { color: C.dim, marginLeft: 6, fontSize: 13 },
  banner: { backgroundColor: C.raised, paddingHorizontal: 16, paddingVertical: 10 },
  bannerText: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.text },
  list: { paddingHorizontal: 12, paddingBottom: 32 },
  day: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingTop: 20, paddingBottom: 8, paddingHorizontal: 4 },
  dayLabel: { fontFamily: F.bold, fontSize: 15, color: C.text, flexShrink: 1 },
  dayCount: { fontFamily: F.regular, fontSize: 12.5, color: C.dim, marginLeft: 8 },
  empty: { fontFamily: F.regular, fontSize: 15, color: C.dim, textAlign: 'center', marginTop: 48, paddingHorizontal: 24 },
  byes: { fontFamily: F.regular, fontSize: 13, color: C.dim, marginTop: 14, paddingHorizontal: 4 },
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 28 },
  sheet: { backgroundColor: C.panel, borderRadius: R.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.border, paddingVertical: 6 },
  opt: { minHeight: 44, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optPressed: { backgroundColor: C.raised },
  optText: { fontFamily: F.regular, fontSize: 16, color: C.text },
  optIndent: { paddingLeft: 18, color: C.dim },
  optOn: { fontFamily: F.bold, color: C.text },
});
