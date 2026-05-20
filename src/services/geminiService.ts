import { GoogleGenAI, Type } from '@google/genai';
import { GameFormData, Prediction } from '../types';

function getClient(apiKey: string) {
  return new GoogleGenAI({ apiKey });
}

const FALLBACK: Prediction = {
  ats_pick: 'AVOID',
  ats_confidence: 0,
  ats_reasoning: 'Analysis could not be completed.',
  ou_pick: 'AVOID',
  ou_line: 0,
  ou_confidence: 0,
  ou_reasoning: 'Analysis could not be completed.',
  verdict: 'AVOID',
  overall_summary: 'The AI analysis failed. Check your API key and try again.',
  trap_detected: false,
  trap_explanation: null,
  situational_flag: 'none',
  situational_note: null,
  avoid_reasons: ['Analysis failed — no data returned'],
  key_factors: [],
};

function buildPrompt(d: GameFormData): string {
  const hasOdds = d.homeSpread !== 0 || d.totalLine !== 0;

  return `
You are an expert sports betting analyst specializing in ATS (against the spread) 
and Over/Under picks for NBA, NFL, MLB, and NHL.

MATCHUP: ${d.awayTeam} (away) at ${d.homeTeam} (home)
SPORT: ${d.sport} — ${d.gameType}
TIME: ${d.tipoffTime || 'TBD'} | VENUE: ${d.venue || 'Unknown'}

BETTING LINES:
${hasOdds
  ? `- Home spread: ${d.homeSpread > 0 ? '+' : ''}${d.homeSpread}
- Away spread: ${d.homeSpread > 0 ? '-' : '+'}${Math.abs(d.homeSpread)}
- Total (O/U): ${d.totalLine}
- Home ML: ${d.homeML} | Away ML: ${d.awayML}
- Opening spread: ${d.openingSpread} → Current: ${d.homeSpread} (movement: ${(d.homeSpread - d.openingSpread).toFixed(1)} pts)
- Public betting on home: ${d.publicBettingHome}%`
  : '- No odds data available. Analyze based on team quality and context.'}

RECORDS & TRENDS:
- Home: ${d.homeOverallRecord || 'N/A'} overall | ATS: ${d.homeATSRecord || 'N/A'} | Home record: ${d.homeHomeRecord || 'N/A'} | Last 5: ${d.homeLast5 || 'N/A'}
- Away: ${d.awayOverallRecord || 'N/A'} overall | ATS: ${d.awayATSRecord || 'N/A'} | Road record: ${d.awayRoadRecord || 'N/A'} | Last 5: ${d.awayLast5 || 'N/A'}
- Head to head this season: ${d.h2hSeason || 'N/A'}
- Home ATS as favorite: ${d.homeATSAsFav || 'N/A'} | Away ATS as underdog: ${d.awayATSAsDog || 'N/A'}
- Home over%: ${d.homeOverPct}% | Away over%: ${d.awayOverPct}%

INJURIES:
Home (${d.homeTeam}): ${d.homeInjuries || 'None reported'}
Away (${d.awayTeam}): ${d.awayInjuries || 'None reported'}

SITUATIONAL FLAGS:
- Home team on back-to-back: ${d.homeB2B}
- Away team on back-to-back: ${d.awayB2B}
- Away team on road trip 3+ games: ${d.awayRoadTrip}
- Rivalry/nationally televised: ${d.rivalryGame}${d.rivalryDetails ? ' — ' + d.rivalryDetails : ''}
- Lookahead spot: ${d.lookaheadSpot}${d.lookaheadTeam ? ' for ' + d.lookaheadTeam : ''}

LINE MOVEMENT NOTES: ${d.lineMovementNotes || 'None'}
ADDITIONAL CONTEXT: ${d.additionalContext || 'None'}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RUN ALL 5 ANALYSIS MODULES:

MODULE 1 — CORE ATS & O/U
Analyze spread and total using records, home/away splits, H2H, and recent form.

MODULE 2 — INJURY IMPACT
For each injured player: estimate point value on spread, effect on total,
whether the current line has priced it in.

MODULE 3 — LINE MOVEMENT & SHARP MONEY
If line moved from opening: determine public vs sharp direction.
If public% > 75% but line moved opposite way = public trap.
State: "Public is on X but money suggests Y because Z."

MODULE 4 — SITUATIONAL SPOT
Back-to-back = 2-3pt penalty. Long road trip = 1-2pt. 
Lookahead spot = 1-2pt. Emotional letdown = 1-3pt.
State which team is in a bad spot if any.

MODULE 5 — AVOID FILTER (count red flags):
1. Spread > 14pts in a playoff game?
2. Multiple key injuries creating uncertainty?
3. Elimination game (all trends unreliable)?
4. Line moved > 2pts without clear reason?
5. ATS trends for both teams directly contradict?
6. Public betting > 75% on one side?
7. Situational flags point opposite directions?
→ 3+ flags on a specific bet = recommend AVOID for that bet
→ 0-1 flags = proceed normally

HONESTY RULES:
- If a bet is uncertain, output AVOID — never force a pick
- Confidence: 70+ = PLAY, 55-69 = LEAN, <55 = AVOID
- Never fabricate statistics not given to you
- key_factors must be 3-5 bullet-point strings summarizing your reasoning
`.trim();
}

export async function generatePrediction(data: GameFormData, apiKey: string): Promise<Prediction> {
  const ai = getClient(apiKey);
  const prompt = buildPrompt(data);

  const response = await ai.models.generateContent({
    // gemini-2.0-flash is the correct current fast model name
    model: 'gemini-2.0-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ats_pick:           { type: Type.STRING },
          ats_confidence:     { type: Type.NUMBER },
          ats_reasoning:      { type: Type.STRING },
          ou_pick:            { type: Type.STRING },
          ou_line:            { type: Type.NUMBER },
          ou_confidence:      { type: Type.NUMBER },
          ou_reasoning:       { type: Type.STRING },
          verdict:            { type: Type.STRING, enum: ['PLAY', 'LEAN', 'AVOID'] },
          overall_summary:    { type: Type.STRING },
          trap_detected:      { type: Type.BOOLEAN },
          trap_explanation:   { type: Type.STRING, nullable: true },
          situational_flag:   { type: Type.STRING, enum: ['none', 'bad-spot-home', 'bad-spot-away', 'both'] },
          situational_note:   { type: Type.STRING, nullable: true },
          avoid_reasons:      { type: Type.ARRAY, items: { type: Type.STRING } },
          key_factors:        { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'ats_pick', 'ats_confidence', 'ats_reasoning',
          'ou_pick', 'ou_line', 'ou_confidence', 'ou_reasoning',
          'verdict', 'overall_summary', 'trap_detected',
          'situational_flag', 'avoid_reasons', 'key_factors',
        ],
      },
    },
  });

  try {
    const text = response.text ?? '';
    const parsed = JSON.parse(text);
    return {
      ...FALLBACK,
      ...parsed,
      key_factors: parsed.key_factors ?? [],
      avoid_reasons: parsed.avoid_reasons ?? [],
    } as Prediction;
  } catch {
    return { ...FALLBACK, ou_line: data.totalLine };
  }
}
