import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Zap, BarChart3, HelpCircle, Sun, Moon,
  Binary, RefreshCcw, Plus, AlertTriangle, X,
  ShieldCheck, Key
} from 'lucide-react';
import { GameFormData, Prediction, LoggedGame, SportType } from './types';
import { generatePrediction } from './services/geminiService';
import { fetchTodayBoard } from './services/dataFetcherService';
import BettingForm from './components/BettingForm';
import PickCard from './components/PickCard';
import ResultsTracker from './components/ResultsTracker';
import HowItWorks from './components/HowItWorks';

const SPORT_EMOJI: Record<SportType, string> = { NBA: '🏀', NFL: '🏈', MLB: '⚾', NHL: '🏒' };
const ALL_SPORTS: SportType[] = ['NBA', 'NFL', 'MLB', 'NHL'];

const BLANK_FORM: GameFormData = {
  awayTeam: '', homeTeam: '', sport: 'NBA', gameType: 'Regular Season',
  tipoffTime: '', venue: '', espnEventId: '',
  homeSpread: 0, totalLine: 0, homeML: 0, awayML: 0, openingSpread: 0,
  homeOverallRecord: '', awayOverallRecord: '', homeATSRecord: '', awayATSRecord: '',
  homeHomeRecord: '', awayRoadRecord: '', homeLast5: '', awayLast5: '',
  h2hSeason: '', homeATSAsFav: '', awayATSAsDog: '', homeOverPct: 50, awayOverPct: 50,
  homeInjuries: '', awayInjuries: '',
  homeB2B: false, awayB2B: false, awayRoadTrip: false,
  rivalryGame: false, rivalryDetails: '', lookaheadSpot: false, lookaheadTeam: '',
  publicBettingHome: 50, lineMovementNotes: '', additionalContext: '',
};

type Tab = 'ANALYZE' | 'RECORD' | 'HOW';

export default function App() {
  const [tab, setTab] = useState<Tab>('ANALYZE');
  const [darkMode, setDarkMode] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [formData, setFormData] = useState<GameFormData>(BLANK_FORM);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const [board, setBoard] = useState<GameFormData[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [boardErrors, setBoardErrors] = useState<string[]>([]);
  const [activeSports, setActiveSports] = useState<SportType[]>(['NBA', 'NFL', 'MLB', 'NHL']);
  const [syncedOnce, setSyncedOnce] = useState(false);

  const [logs, setLogs] = useState<LoggedGame[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  const LOADING_STEPS = [
    'Checking injury impact...',
    'Reading line movement & sharp money...',
    'Scanning situational spots...',
    'Running avoid filter...',
    'Generating final pick...',
  ];

  // Load persisted state
  useEffect(() => {
    const savedLogs = localStorage.getItem('betmind_logs');
    if (savedLogs) setLogs(JSON.parse(savedLogs));
    const savedKey = localStorage.getItem('betmind_apikey');
    if (savedKey) setApiKey(savedKey);
  }, []);

  // Auto-sync board on first visit
  useEffect(() => {
    if (!syncedOnce) handleSync();
  }, []);

  const handleSync = async () => {
    setBoardLoading(true);
    setBoardErrors([]);
    setSyncedOnce(true);
    try {
      const { games, errors } = await fetchTodayBoard(activeSports);
      setBoard(games);
      setBoardErrors(errors);
    } catch (e: any) {
      setBoardErrors([e?.message ?? 'Unknown error fetching board']);
    } finally {
      setBoardLoading(false);
    }
  };

  const toggleSport = (sport: SportType) => {
    setActiveSports(prev =>
      prev.includes(sport) ? prev.filter(s => s !== sport) : [...prev, sport]
    );
  };

  const selectGame = (game: GameFormData) => {
    setFormData({ ...BLANK_FORM, ...game });
    setPrediction(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyze = async () => {
    if (!apiKey.trim()) {
      setError('Enter your Gemini API key first — click the key icon in the header.');
      return;
    }
    setAnalyzing(true);
    setPrediction(null);
    setError(null);
    setLoadingStep(0);

    const interval = setInterval(() => {
      setLoadingStep(s => Math.min(s + 1, LOADING_STEPS.length - 1));
    }, 900);

    try {
      const pred = await generatePrediction(formData, apiKey.trim());
      setPrediction(pred);

      const log: LoggedGame = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        awayTeam: formData.awayTeam,
        homeTeam: formData.homeTeam,
        sport: formData.sport,
        prediction: pred,
      };
      const updated = [log, ...logs];
      setLogs(updated);
      localStorage.setItem('betmind_logs', JSON.stringify(updated));

      setTimeout(() => {
        document.getElementById('pick-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 400);
    } catch (e: any) {
      setError(e?.message?.includes('API_KEY')
        ? 'Invalid Gemini API key. Get one free at aistudio.google.com.'
        : `Analysis failed: ${e?.message ?? 'Unknown error'}`);
    } finally {
      clearInterval(interval);
      setAnalyzing(false);
      setLoadingStep(0);
    }
  };

  const handleLogResult = (id: string, ats: 'WIN' | 'LOSS' | 'PUSH', ou: 'WIN' | 'LOSS' | 'PUSH') => {
    const updated = logs.map(l => l.id === id ? { ...l, result: { ats, ou } } : l);
    setLogs(updated);
    localStorage.setItem('betmind_logs', JSON.stringify(updated));
  };

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('betmind_apikey', key);
    setShowKeyInput(false);
  };

  const filteredBoard = board.filter(g => activeSports.includes(g.sport));

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${darkMode ? 'bg-[#0f1923] text-white' : 'bg-gray-50 text-gray-900'}`}>

      {/* ── Header ── */}
      <header className={`border-b sticky top-0 z-50 backdrop-blur-md ${darkMode ? 'bg-[#0f1923]/90 border-white/5' : 'bg-white/90 border-gray-200'}`}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 bg-[#378ADD] rounded-xl flex items-center justify-center shadow-lg shadow-[#378ADD]/20">
              <Binary className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight uppercase leading-none">
                BetMind <span className="text-[#378ADD]">AI</span>
              </h1>
              <p className="text-[9px] text-gray-500 uppercase tracking-[0.3em] font-bold">Neural Picks Engine</p>
            </div>
          </div>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/5">
            {(['ANALYZE', 'RECORD', 'HOW'] as Tab[]).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-5 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${tab === t ? 'bg-[#378ADD] text-white shadow-lg shadow-[#378ADD]/20' : 'text-gray-500 hover:text-white'}`}>
                {t === 'ANALYZE' ? 'Analyze' : t === 'RECORD' ? 'My Record' : 'How It Works'}
              </button>
            ))}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={() => setShowKeyInput(!showKeyInput)}
              className={`p-2 rounded-lg border transition-all flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${apiKey ? 'border-[#3a9c5a]/40 bg-[#3a9c5a]/10 text-[#3a9c5a]' : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'}`}>
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{apiKey ? 'Key Set' : 'API Key'}</span>
            </button>
            <button onClick={() => setDarkMode(!darkMode)}
              className={`p-2 rounded-lg border transition-all ${darkMode ? 'bg-white/5 border-white/10 text-gray-400' : 'bg-gray-100 border-gray-200 text-gray-600'}`}>
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* API Key input dropdown */}
        <AnimatePresence>
          {showKeyInput && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className={`border-t overflow-hidden ${darkMode ? 'bg-[#162531] border-white/5' : 'bg-gray-50 border-gray-200'}`}>
              <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
                <Key className="w-4 h-4 text-[#378ADD] shrink-0" />
                <input
                  type="password"
                  defaultValue={apiKey}
                  placeholder="Paste your Gemini API key (from aistudio.google.com)"
                  onBlur={e => saveApiKey(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') saveApiKey((e.target as HTMLInputElement).value); }}
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-gray-500"
                  autoFocus
                />
                <button onClick={() => setShowKeyInput(false)} className="text-gray-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-10">
        <AnimatePresence mode="wait">

          {/* ANALYZE TAB */}
          {tab === 'ANALYZE' && (
            <motion.div key="analyze" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-10">

              {/* ── Today's Board ── */}
              <section className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
                      <RefreshCcw className={`w-4 h-4 text-[#378ADD] ${boardLoading ? 'animate-spin' : ''}`} />
                      Today's Board
                    </h2>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">
                      Live data from ESPN · Click a game to pre-fill the form
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* Sport filter pills */}
                    {ALL_SPORTS.map(s => (
                      <button key={s} onClick={() => toggleSport(s)}
                        className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-full border transition-all ${activeSports.includes(s) ? 'bg-[#378ADD] border-[#378ADD] text-white' : 'border-white/10 text-gray-500 hover:text-white'}`}>
                        {SPORT_EMOJI[s]} {s}
                      </button>
                    ))}
                    <button onClick={handleSync} disabled={boardLoading}
                      className="btn-primary">
                      {boardLoading ? 'Loading...' : 'Sync Board'}
                    </button>
                  </div>
                </div>

                {/* Board errors */}
                {boardErrors.length > 0 && (
                  <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-start gap-2 text-yellow-400">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest mb-1">Some sports failed to load</p>
                      <p className="text-xs">{boardErrors.join(' · ')}</p>
                      <p className="text-[10px] text-yellow-400/70 mt-1">This is usually a CORS issue. Try a different browser or enter games manually below.</p>
                    </div>
                  </div>
                )}

                {/* Game cards grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredBoard.map((game, i) => (
                    <motion.button key={i} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}
                      onClick={() => selectGame(game)}
                      className="glass-card p-4 text-left hover:border-[#378ADD]/40 transition-all group cursor-pointer">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] font-black text-[#378ADD] uppercase tracking-widest">
                          {SPORT_EMOJI[game.sport]} {game.sport}
                        </span>
                        <span className="text-[10px] text-gray-500 font-bold">{game.tipoffTime}</span>
                      </div>
                      <div className="text-sm font-black text-white group-hover:text-[#378ADD] transition-colors mb-3 leading-tight">
                        {game.awayTeam} @ {game.homeTeam}
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex gap-3 text-[10px] font-bold text-gray-500 uppercase">
                          {game.homeSpread !== 0 && (
                            <span>Spread <span className="text-white">{game.homeSpread > 0 ? '+' : ''}{game.homeSpread}</span></span>
                          )}
                          {game.totalLine !== 0 && (
                            <span>O/U <span className="text-white">{game.totalLine}</span></span>
                          )}
                          {game.homeSpread === 0 && game.totalLine === 0 && (
                            <span className="text-gray-600 italic">No odds yet</span>
                          )}
                        </div>
                        <Plus className="w-3.5 h-3.5 text-[#378ADD] opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      {game.homeInjuries || game.awayInjuries ? (
                        <div className="mt-2 text-[9px] text-red-400/70 font-bold uppercase tracking-wider">
                          ⚠ Injuries reported
                        </div>
                      ) : null}
                    </motion.button>
                  ))}

                  {!boardLoading && filteredBoard.length === 0 && (
                    <div className="col-span-full py-12 text-center border border-dashed border-white/5 rounded-2xl">
                      <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">
                        {syncedOnce ? 'No games found for selected sports today.' : 'Click "Sync Board" to load today\'s games.'}
                      </p>
                    </div>
                  )}
                  {boardLoading && (
                    <div className="col-span-full py-12 text-center">
                      <p className="text-[10px] font-black text-[#378ADD] uppercase tracking-[0.3em] animate-pulse">
                        Fetching from ESPN...
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* ── Form + Analysis ── */}
              <BettingForm formData={formData} setFormData={setFormData} onAnalyze={handleAnalyze} loading={analyzing} loadingStep={loadingStep} loadingSteps={LOADING_STEPS} />

              {/* Error banner */}
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-3 text-red-400">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest">{error}</p>
                    {error.includes('API key') && (
                      <p className="text-[10px] mt-1 text-red-400/70">
                        Get a free Gemini key at{' '}
                        <a href="https://aistudio.google.com" target="_blank" rel="noreferrer" className="underline">aistudio.google.com</a>
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Pick Card */}
              {prediction && (
                <div id="pick-result" className="scroll-mt-24">
                  <PickCard matchup={`${formData.awayTeam} @ ${formData.homeTeam}`} time={formData.tipoffTime || 'TBD'} sport={formData.sport} prediction={prediction} />
                </div>
              )}
            </motion.div>
          )}

          {/* RECORD TAB */}
          {tab === 'RECORD' && (
            <motion.div key="record" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <ResultsTracker logs={logs} onLogResult={handleLogResult} />
            </motion.div>
          )}

          {/* HOW TAB */}
          {tab === 'HOW' && (
            <motion.div key="how" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
              <HowItWorks />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Footer ── */}
      <footer className={`h-10 border-t px-6 flex items-center justify-between text-[9px] font-black uppercase tracking-[0.2em] ${darkMode ? 'bg-[#0f1923] border-white/5 text-gray-600' : 'bg-white border-gray-200 text-gray-400'}`}>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#3a9c5a] shadow-[0_0_6px_rgba(58,156,90,0.5)]" />
          <span>ESPN Data · Gemini Analysis · v2.0</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3 h-3 text-[#378ADD]" />
          <span>For educational use only</span>
        </div>
      </footer>
    </div>
  );
}
