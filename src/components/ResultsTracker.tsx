import React from 'react';
import { LoggedGame, SportType } from '../types';
import { BarChart3, TrendingUp, Target, History, CheckCircle2, XCircle, MinusCircle } from 'lucide-react';
import { useMemo, useState } from 'react';

interface Props {
  logs: LoggedGame[];
  onLogResult: (id: string, ats: 'WIN' | 'LOSS' | 'PUSH', ou: 'WIN' | 'LOSS' | 'PUSH') => void;
}

const SPORTS: SportType[] = ['NBA', 'NFL', 'MLB', 'NHL'];

function pct(n: number, d: number) { return d === 0 ? 0 : Math.round((n / d) * 100); }

export default function ResultsTracker({ logs, onLogResult }: Props) {
  const [logPending, setLogPending] = useState<Record<string, { ats?: 'WIN'|'LOSS'|'PUSH'; ou?: 'WIN'|'LOSS'|'PUSH' }>>({});

  const setPending = (id: string, field: 'ats' | 'ou', val: 'WIN' | 'LOSS' | 'PUSH') => {
    const updated = { ...logPending, [id]: { ...logPending[id], [field]: val } };
    setLogPending(updated);
    const entry = updated[id];
    if (entry.ats && entry.ou) {
      onLogResult(id, entry.ats, entry.ou);
      const cleaned = { ...updated };
      delete cleaned[id];
      setLogPending(cleaned);
    }
  };

  const stats = useMemo(() => {
    const completed = logs.filter(l => l.result);
    const atsWins = completed.filter(l => l.result?.ats === 'WIN').length;
    const atsLosses = completed.filter(l => l.result?.ats === 'LOSS').length;
    const ouWins = completed.filter(l => l.result?.ou === 'WIN').length;
    const ouLosses = completed.filter(l => l.result?.ou === 'LOSS').length;

    const highConf = completed.filter(l => l.prediction.ats_confidence >= 70);
    const highConfAtsWins = highConf.filter(l => l.result?.ats === 'WIN').length;

    const sportStats = SPORTS.map(s => {
      const sl = completed.filter(l => l.sport === s);
      const w = sl.filter(l => l.result?.ats === 'WIN').length;
      return { sport: s, wins: w, total: sl.length };
    });

    return { completed: completed.length, atsWins, atsLosses, ouWins, ouLosses, highConf: highConf.length, highConfAtsWins, sportStats };
  }, [logs]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-black uppercase tracking-tight">My Record</h2>
        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Track picks after games finish</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="ATS Win Rate" value={`${pct(stats.atsWins, stats.completed)}%`} sub={`${stats.atsWins}W - ${stats.atsLosses}L`} icon={<Target className="w-6 h-6 text-white/10" />} color="text-[#3a9c5a]" />
        <StatCard label="O/U Win Rate" value={`${pct(stats.ouWins, stats.completed)}%`} sub={`${stats.ouWins}W - ${stats.ouLosses}L`} icon={<TrendingUp className="w-6 h-6 text-white/10" />} color="text-[#378ADD]" />
        <StatCard label="High Conf ATS" value={`${pct(stats.highConfAtsWins, stats.highConf)}%`} sub={`${stats.highConf} picks ≥70%`} icon={<BarChart3 className="w-6 h-6 text-white/10" />} color="text-white" />
        <StatCard label="Games Logged" value={String(stats.completed)} sub={`${logs.length} total analyzed`} icon={<History className="w-6 h-6 text-white/10" />} color="text-white" />
      </div>

      {/* Sport breakdown */}
      {stats.completed >= 3 && (
        <div className="glass-card p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">ATS by Sport</h3>
          {stats.sportStats.filter(s => s.total > 0).map(s => (
            <div key={s.sport} className="flex items-center gap-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 w-10">{s.sport}</span>
              <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-[#378ADD] rounded-full transition-all" style={{ width: `${pct(s.wins, s.total)}%` }} />
              </div>
              <span className="text-[10px] font-bold text-white w-20 text-right">{s.wins}/{s.total} ({pct(s.wins, s.total)}%)</span>
            </div>
          ))}
        </div>
      )}

      {/* Auto-insight after 5 picks */}
      {stats.completed >= 5 && (
        <div className="bg-[#378ADD]/10 border border-[#378ADD]/20 p-5 rounded-2xl">
          <h3 className="text-xs font-black text-[#378ADD] uppercase tracking-widest mb-3">Performance Insights</h3>
          <p className="text-sm text-gray-300 leading-relaxed">
            Based on <strong>{stats.completed}</strong> completed picks: the bot is performing better on <strong>{stats.atsWins / stats.completed > stats.ouWins / stats.completed ? 'ATS' : 'O/U'}</strong>.{' '}
            High-confidence ATS picks are hitting at <strong>{pct(stats.highConfAtsWins, stats.highConf)}%</strong> — {pct(stats.highConfAtsWins, stats.highConf) >= 65 ? 'above' : 'below'} the 65% threshold.
            {stats.sportStats.find(s => s.total > 0 && pct(s.wins, s.total) < 40) && ` Watch out for ${stats.sportStats.find(s => s.total > 0 && pct(s.wins, s.total) < 40)?.sport} picks — weakest sport so far.`}
          </p>
        </div>
      )}

      {/* Game log */}
      <div className="space-y-3">
        <h3 className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
          <History className="w-5 h-5 text-[#378ADD]" /> Game Log
        </h3>

        {logs.length === 0 && (
          <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl">
            <History className="w-10 h-10 text-white/5 mx-auto mb-3" />
            <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">No picks logged yet. Analyze a game to get started.</p>
          </div>
        )}

        {logs.map(log => (
          <div key={log.id} className="glass-card p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black text-[#378ADD] uppercase tracking-[0.2em]">{log.sport}</span>
                  <span className="text-[10px] text-gray-500">{new Date(log.timestamp).toLocaleDateString()}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${log.prediction.verdict === 'PLAY' ? 'bg-[#3a9c5a]/20 text-[#3a9c5a]' : log.prediction.verdict === 'LEAN' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                    {log.prediction.verdict}
                  </span>
                </div>
                <h4 className="text-sm font-black text-white">{log.awayTeam} @ {log.homeTeam}</h4>
                <p className="text-[10px] text-gray-500 mt-1">
                  ATS: <span className="text-white">{log.prediction.ats_pick}</span> ({log.prediction.ats_confidence}%) ·{' '}
                  O/U: <span className="text-white">{log.prediction.ou_pick} {log.prediction.ou_line}</span> ({log.prediction.ou_confidence}%)
                </p>
              </div>

              {!log.result ? (
                <div className="flex flex-col sm:flex-row gap-4">
                  <ResultButtons label="ATS Result" pending={logPending[log.id]?.ats} onSelect={v => setPending(log.id, 'ats', v)} />
                  <ResultButtons label="O/U Result" pending={logPending[log.id]?.ou} onSelect={v => setPending(log.id, 'ou', v)} />
                </div>
              ) : (
                <div className="flex gap-6">
                  <ResultBadge label="ATS" result={log.result.ats} />
                  <ResultBadge label="O/U" result={log.result.ou} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, icon, color }: { label: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="glass-card p-5 flex items-center justify-between">
      <div>
        <p className="label-text">{label}</p>
        <p className={`text-2xl font-black ${color}`}>{value}</p>
        <p className="text-[10px] text-gray-500 font-bold mt-1">{sub}</p>
      </div>
      {icon}
    </div>
  );
}

function ResultButtons({ label, pending, onSelect }: { label: string; pending?: string; onSelect: (v: 'WIN'|'LOSS'|'PUSH') => void }) {
  return (
    <div>
      <p className="label-text mb-1.5">{label}</p>
      <div className="flex gap-1">
        {(['WIN', 'LOSS', 'PUSH'] as const).map(v => (
          <button key={v} onClick={() => onSelect(v)}
            className={`px-2.5 py-1.5 text-[10px] font-black uppercase rounded-lg border transition-all ${pending === v
              ? v === 'WIN' ? 'bg-[#3a9c5a] border-[#3a9c5a] text-white' : v === 'LOSS' ? 'bg-[#c84040] border-[#c84040] text-white' : 'bg-gray-600 border-gray-600 text-white'
              : 'border-white/10 text-gray-500 hover:text-white bg-white/5'}`}>
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultBadge({ label, result }: { label: string; result: 'WIN'|'LOSS'|'PUSH' }) {
  const Icon = result === 'WIN' ? CheckCircle2 : result === 'LOSS' ? XCircle : MinusCircle;
  const color = result === 'WIN' ? 'text-[#3a9c5a]' : result === 'LOSS' ? 'text-[#c84040]' : 'text-gray-400';
  return (
    <div>
      <p className="label-text">{label}</p>
      <div className={`flex items-center gap-1.5 font-black text-sm ${color}`}>
        <Icon className="w-4 h-4" /> {result}
      </div>
    </div>
  );
}
