import { GameFormData, SportType } from '../types';

// Map our sport names to ESPN's sport/league slugs
const ESPN_MAP: Record<SportType, { sport: string; league: string }> = {
  NBA: { sport: 'basketball', league: 'nba' },
  NFL: { sport: 'football',   league: 'nfl' },
  MLB: { sport: 'baseball',   league: 'mlb' },
  NHL: { sport: 'hockey',     league: 'nhl' },
};

// In production this hits /api/espn (our Vercel serverless proxy).
// In local dev (localhost) it hits the same route via Vite's proxy config.
function proxyUrl(sport: string, league: string, type: 'scoreboard' | 'injuries'): string {
  return `/api/espn?sport=${sport}&league=${league}&type=${type}`;
}

async function getScoreboard(sportType: SportType): Promise<any[]> {
  const { sport, league } = ESPN_MAP[sportType];
  const res = await fetch(proxyUrl(sport, league, 'scoreboard'));
  if (!res.ok) throw new Error(`ESPN ${sportType} ${res.status}`);
  const json = await res.json();
  return json.events ?? [];
}

async function getInjuries(sportType: SportType): Promise<Record<string, string>> {
  try {
    const { sport, league } = ESPN_MAP[sportType];
    const res = await fetch(proxyUrl(sport, league, 'injuries'));
    if (!res.ok) return {};
    const json = await res.json();

    const map: Record<string, string> = {};
    for (const entry of json.injuries ?? []) {
      const abbr: string = entry.team?.abbreviation ?? '';
      if (!abbr) continue;
      const lines: string[] = (entry.injuries ?? []).map((inj: any) => {
        const name   = inj.athlete?.displayName ?? 'Unknown';
        const status = inj.status ?? '';
        const detail = inj.details?.detail ?? inj.details?.type ?? '';
        return `${name} | ${status}${detail ? ' | ' + detail : ''}`;
      });
      if (lines.length) map[abbr] = lines.slice(0, 8).join('\n');
    }
    return map;
  } catch {
    return {};
  }
}

function buildGame(event: any, sport: SportType, injuries: Record<string, string>): GameFormData | null {
  try {
    const comp = event.competitions?.[0];
    if (!comp) return null;

    const competitors: any[] = comp.competitors ?? [];
    const homeComp = competitors.find((c: any) => c.homeAway === 'home');
    const awayComp = competitors.find((c: any) => c.homeAway === 'away');
    if (!homeComp || !awayComp) return null;

    const homeAbbr: string = homeComp.team?.abbreviation ?? '';
    const awayAbbr: string = awayComp.team?.abbreviation ?? '';
    const homeName: string = homeComp.team?.displayName ?? 'Home';
    const awayName: string = awayComp.team?.displayName ?? 'Away';
    const homeRecord: string = homeComp.records?.[0]?.summary ?? '';
    const awayRecord: string = awayComp.records?.[0]?.summary ?? '';

    const statusState: string = event.status?.type?.state ?? 'pre';
    const statusShort: string = event.status?.type?.shortDetail ?? 'Scheduled';

    let tipoffTime = '';
    if (statusState === 'pre') {
      const d = new Date(event.date);
      tipoffTime = d.toLocaleTimeString('en-US', {
        hour: 'numeric', minute: '2-digit',
        timeZoneName: 'short', timeZone: 'America/New_York',
      });
    } else {
      tipoffTime = statusShort;
    }

    const venue: string = comp.venue?.fullName ?? comp.venue?.name ?? '';

    // ESPN embeds odds in competition.odds[]
    const odds = comp.odds?.[0] ?? null;
    let homeSpread = 0, totalLine = 0, homeML = 0, awayML = 0;
    let oddsNote = 'No odds available from ESPN for this game.';

    if (odds) {
      homeSpread = typeof odds.spread === 'number' ? odds.spread : parseFloat(odds.spread ?? '0') || 0;
      totalLine  = typeof odds.overUnder === 'number' ? odds.overUnder : parseFloat(odds.overUnder ?? '0') || 0;
      homeML     = odds.homeTeamOdds?.moneyLine ?? 0;
      awayML     = odds.awayTeamOdds?.moneyLine ?? 0;
      const provider = odds.provider?.name ?? 'ESPN BET';
      oddsNote = `Source: ${provider} | Spread: ${homeSpread > 0 ? '+' : ''}${homeSpread} | O/U: ${totalLine}`;
    }

    const seasonType: number = event.season?.type ?? 2;
    const isPlayoff = seasonType === 3;

    let context = `Status: ${statusShort}.`;
    if (statusState === 'in')   context += ' Game is LIVE.';
    if (statusState === 'post') context += ' Game is final.';
    if (isPlayoff)              context += ' Playoff game.';

    return {
      awayTeam: awayName, homeTeam: homeName, sport,
      gameType: isPlayoff ? 'Playoff Game 1' : 'Regular Season',
      tipoffTime, venue, espnEventId: event.id ?? '',
      homeSpread, totalLine, homeML, awayML, openingSpread: homeSpread,
      homeOverallRecord: homeRecord, awayOverallRecord: awayRecord,
      homeATSRecord: '', awayATSRecord: '', homeHomeRecord: '', awayRoadRecord: '',
      homeLast5: '', awayLast5: '', h2hSeason: '',
      homeATSAsFav: '', awayATSAsDog: '', homeOverPct: 50, awayOverPct: 50,
      homeInjuries: injuries[homeAbbr] ?? '', awayInjuries: injuries[awayAbbr] ?? '',
      homeB2B: false, awayB2B: false, awayRoadTrip: false,
      rivalryGame: false, rivalryDetails: '', lookaheadSpot: false, lookaheadTeam: '',
      publicBettingHome: 50, lineMovementNotes: oddsNote, additionalContext: context,
    };
  } catch {
    return null;
  }
}

function gameOrder(g: GameFormData): number {
  const ctx = g.additionalContext ?? '';
  if (ctx.includes('LIVE'))  return 1;
  if (ctx.includes('final')) return 2;
  return 0;
}

export interface BoardResult {
  games: GameFormData[];
  errors: string[];
}

export async function fetchTodayBoard(sports: SportType[] = ['NBA', 'NFL', 'MLB', 'NHL']): Promise<BoardResult> {
  const games: GameFormData[] = [];
  const errors: string[] = [];

  await Promise.all(sports.map(async (sport) => {
    try {
      const [events, injuries] = await Promise.all([
        getScoreboard(sport),
        getInjuries(sport),
      ]);
      for (const evt of events) {
        const g = buildGame(evt, sport, injuries);
        if (g) games.push(g);
      }
    } catch (err: any) {
      errors.push(`${sport}: ${err?.message ?? 'fetch failed'}`);
    }
  }));

  games.sort((a, b) => gameOrder(a) - gameOrder(b));
  return { games, errors };
}

