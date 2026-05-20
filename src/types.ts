export type SportType = 'NBA' | 'NFL' | 'MLB' | 'NHL';
export type GameType =
  | 'Regular Season'
  | 'Playoff Game 1'
  | 'Playoff Game 2'
  | 'Playoff Game 3'
  | 'Playoff Game 4'
  | 'Playoff Game 5'
  | 'Playoff Game 6'
  | 'Playoff Game 7'
  | 'Elimination Game';
export type VerdictType = 'PLAY' | 'LEAN' | 'AVOID';

export interface GameFormData {
  // Core
  awayTeam: string;
  homeTeam: string;
  sport: SportType;
  gameType: GameType;
  tipoffTime: string;
  venue: string;
  espnEventId?: string;

  // Lines
  homeSpread: number;
  totalLine: number;
  homeML: number;
  awayML: number;
  openingSpread: number;

  // Records
  homeOverallRecord: string;
  awayOverallRecord: string;
  homeATSRecord: string;
  awayATSRecord: string;
  homeHomeRecord: string;
  awayRoadRecord: string;
  homeLast5: string;
  awayLast5: string;
  h2hSeason: string;
  homeATSAsFav: string;
  awayATSAsDog: string;
  homeOverPct: number;
  awayOverPct: number;

  // Injuries
  homeInjuries: string;
  awayInjuries: string;

  // Situational
  homeB2B: boolean;
  awayB2B: boolean;
  awayRoadTrip: boolean;
  rivalryGame: boolean;
  rivalryDetails: string;
  lookaheadSpot: boolean;
  lookaheadTeam: string;
  publicBettingHome: number;

  // Context
  lineMovementNotes: string;
  additionalContext: string;
}

export interface Prediction {
  ats_pick: string;
  ats_confidence: number;
  ats_reasoning: string;
  ou_pick: string;
  ou_line: number;
  ou_confidence: number;
  ou_reasoning: string;
  verdict: VerdictType;
  overall_summary: string;
  trap_detected: boolean;
  trap_explanation: string | null;
  situational_flag: 'none' | 'bad-spot-home' | 'bad-spot-away' | 'both';
  situational_note: string | null;
  avoid_reasons: string[];
  key_factors: string[];
}

export interface LoggedGame {
  id: string;
  timestamp: number;
  awayTeam: string;
  homeTeam: string;
  sport: SportType;
  prediction: Prediction;
  result?: {
    ats: 'WIN' | 'LOSS' | 'PUSH';
    ou: 'WIN' | 'LOSS' | 'PUSH';
  };
}
