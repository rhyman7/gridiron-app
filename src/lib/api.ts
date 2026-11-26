// Loads the files the website already publishes. Nothing here is new data: the app reads the
// same data.json and value-board feed the NFL dashboard page reads.
import { Board, Game, SiteData, Weather, gameStart, isFinal } from './games';

export const SITE = 'https://rhyman7.github.io';
const NFL = `${SITE}/nfl/`;
const VB_FEED = `${SITE}/fb-value-board/docs/feed/`;

export const matchupUrl = (g: Game) => `${NFL}matchup.html?game=${encodeURIComponent(g.id)}`;

// Every request gives up after `ms`, so a slow connection shows the no-signal state instead of spinning.
async function getJson<T>(url: string, ms = 15000): Promise<T> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

export async function loadSiteData(): Promise<SiteData> {
  // the query string keeps a phone or a proxy from serving an old copy
  return getJson<SiteData>(`${NFL}data/data.json?t=${Date.now()}`);
}

// The board's feed for this week. It moves on to the next week before this week's last game, so
// its last feed for the week it left (nfl_prev.json) is tried second; that one is frozen, so the
// bets it flagged then are dropped (their prices are old). Optional: null hides everything it feeds.
export async function loadBoard(data: SiteData): Promise<Board | null> {
  const week = data.schedule ? data.schedule.week : null;
  for (const name of ['nfl.json', 'nfl_prev.json']) {
    try {
      const b = await getJson<Board>(`${VB_FEED}${name}?t=${Date.now()}`, 10000);
      if (!(b && b.season === data.season && b.week === week)) continue;
      if (name !== 'nfl.json') {
        b.prev = true;
        Object.values(b.games || {}).forEach(g => { g.bets = []; });
      }
      return b;
    } catch (e) { /* the board is optional */ }
  }
  return null;
}

// Kickoff forecast from Open-Meteo (free, no key), as on the website: outdoor games that have
// not started, nearest hour to kickoff. Best-effort: a failed lookup just shows no forecast.
const WX_API = 'https://api.open-meteo.com/v1/forecast';
const WX_DAYS = 16;
export async function loadWeather(games: Game[]): Promise<Record<string, Weather>> {
  const now = Date.now(), horizon = now + (WX_DAYS - 1) * 24 * 3600 * 1000;
  const todo = games.filter(g => !isFinal(g) && g.indoor !== true && g.lat != null && g.lon != null && g.gametime &&
    gameStart(g).getTime() > now - 6 * 3600 * 1000 && gameStart(g).getTime() < horizon);
  const out: Record<string, Weather> = {};
  if (!todo.length) return out;
  const places = [...new Map(todo.map(g => [`${g.lat},${g.lon}`, { lat: g.lat, lon: g.lon }])).entries()];
  const fc: Record<string, any> = {};
  for (let i = 0; i < places.length; i += 20) {
    const chunk = places.slice(i, i + 20);
    const params = [
      ['latitude', chunk.map(([, p]) => p.lat).join(',')],
      ['longitude', chunk.map(([, p]) => p.lon).join(',')],
      ['hourly', 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m'],
      ['temperature_unit', 'fahrenheit'], ['wind_speed_unit', 'mph'], ['timezone', 'GMT'], ['forecast_days', String(WX_DAYS)],
    ].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    try {
      let body: any = await getJson<any>(`${WX_API}?${params}`, 6000);
      if (!Array.isArray(body)) body = [body];
      chunk.forEach(([key], k) => { if (body[k] && body[k].hourly) fc[key] = body[k]; });
    } catch (e) { /* leave this chunk without a forecast */ }
  }
  todo.forEach(g => {
    const f = fc[`${g.lat},${g.lon}`];
    if (!f) return;
    const hr = new Date(Math.round(gameStart(g).getTime() / 3600000) * 3600000);
    const i = (f.hourly.time || []).indexOf(hr.toISOString().slice(0, 16));
    if (i < 0 || f.hourly.temperature_2m[i] == null) return;
    out[g.id] = { temp: Math.round(f.hourly.temperature_2m[i]), pop: f.hourly.precipitation_probability[i], wind: Math.round(f.hourly.wind_speed_10m[i]) };
  });
  return out;
}
