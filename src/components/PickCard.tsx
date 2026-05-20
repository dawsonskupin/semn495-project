import { Prediction, SportType } from '../types';
import { motion } from 'motion/react';
import { ShieldCheck, Target, TrendingUp, AlertTriangle, Copy, Check, AlertCircle, Activity, Zap } from 'lucide-react';
import { useState } from 'react';

const SPORT_EMOJI: Record<SportType, string> = { NBA: '🏀', NFL: '🏈', MLB: '⚾', NHL: '🏒' };

interface Props {
  matchup: string;
  time: string;
  sport: SportType;
  prediction: Prediction;
}

export default function PickCard({ matchup, time, sport, prediction: p }: Props) {
  const [copied, setCopied] = useState(false);

  const verdictBg = p.verdict === 'PLAY' ? 'bg-[#3a9c5a]' : p.verdict === 'LEAN' ? 'bg-[#c8a020]' : 'bg-[#c84040]';
  const confColor = (c: number) => c >= 70 ? 'text-[#3a9c5a]' : c >= 55 ? 'text-[#c8a020]' : 'text-[#c84040]';
  const confBg = (c: number) => c >= 70 ? 'bg-[#3a9c5a]' : c >= 55 ? 'bg-[#c8a020]' : 'bg-[#c84040]';

  const copyCard = () => {
    const emoji = SPORT_EMOJI[sport] ?? '🏅';
    const factors = (p.key_factors ?? []).map(f => `• ${f}`).join('\n');
    const text = `${emoji} ${matchup} — ${time}
━━━━━━━━━━━━━━━━━━━━━━━━━
📌 ATS:  ${p.ats_pick} — ${p.ats_confidence}% confidence
📌 O/U:  ${p.ou_pick} ${p.ou_line} — ${p.ou_confidence}% confidence
━━━━━━━━━━━━━━━━━━━━━━━━━
⚡ KEY FACTORS:
${factors || '• See analysis below'}
━━━━━━━━━━━━━━━━━━━━━━━━━
✅ VERDICT: ${p.verdict}
📝 ${p.overall_summary.split('.')[0]}.
━━━━━━━━━━━━━━━━━━━━━━━━━
⚠️ 70+= Play · 55-69 = Lean · <55 = Avoid`.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="glass-card overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-white/5 bg-white/[0.02]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-black text-[#378ADD] uppercase tracking-[0.2em]">
                  {SPORT_EMOJI[sport]} AI Analysis
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#3a9c5a] animate-pulse" />
              </div>
              <h2 className="text-2xl font-black text-white tracking-tight">{matchup}</h2>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">{time}</p>
            </div>
            <div className={`${verdictBg} px-8 py-3 rounded-xl flex flex-col items-center justify-center min-w-[140px] shadow-lg`}>
              <span className="text-[10px] font-black text-white/70 uppercase tracking-widest mb-1">Verdict</span>
              <span className="text-2xl font-black text-white tracking-widest">{p.verdict}</span>
            </div>
          </div>
        </div>

        {/* Picks row */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* ATS */}
          <div className="p-6 border-b md:border-b-0 md:border-r border-white/5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                <Target className="w-4 h-4" /> ATS Pick
              </span>
              <span className={`text-sm font-black tabular-nums ${confColor(p.ats_confidence)}`}>
                {p.ats_confidence}%
              </span>
            </div>
            <div className="bg-[#1c2e3d] p-5 rounded-2xl border border-white/5">
              <div className="text-xl font-black text-white mb-3">{p.ats_pick}</div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div initial={{ width: 0 }} animate={{ width: `${p.ats_confidence}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full ${confBg(p.ats_confidence)} rounded-full`} />
              </div>
              <p className="text-xs text-gray-400 leading-relaxed italic">"{p.ats_reasoning}"</p>
            </div>
          </div>

          {/* O/U */}
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                <TrendingUp className="w-4 h-4" /> O/U Pick
              </span>
              <span className={`text-sm font-black tabular-nums ${confColor(p.ou_confidence)}`}>
                {p.ou_confidence}%
              </span>
            </div>
            <div className="bg-[#1c2e3d] p-5 rounded-2xl border border-white/5">
              <div className="text-xl font-black text-white mb-3">
                {p.ou_pick} <span className="text-[#378ADD]">{p.ou_line}</span>
              </div>
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div initial={{ width: 0 }} animate={{ width: `${p.ou_confidence}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full ${confBg(p.ou_confidence)} rounded-full`} />
              </div>
              <p className="text-xs text-gray-400 leading-relaxed italic">"{p.ou_reasoning}"</p>
            </div>
          </div>
        </div>

        {/* Alerts + Key factors + Summary */}
        <div className="p-6 border-t border-white/5 space-y-5">

          {/* Alert row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {p.trap_detected && (
              <div className="flex items-start gap-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl text-yellow-400">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest block mb-1">⚠ Market Trap</span>
                  <p className="text-xs">{p.trap_explanation}</p>
                </div>
              </div>
            )}
            {p.situational_flag !== 'none' && (
              <div className="flex items-start gap-3 p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl text-orange-400">
                <Activity className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest block mb-1">Situational Flag: {p.situational_flag}</span>
                  <p className="text-xs">{p.situational_note}</p>
                </div>
              </div>
            )}
            {(p.avoid_reasons ?? []).length > 0 && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 md:col-span-2">
                <span className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2 mb-3">
                  <AlertCircle className="w-3.5 h-3.5" /> Red Flags ({p.avoid_reasons.length})
                </span>
                <ul className="space-y-1">
                  {p.avoid_reasons.map((r, i) => (
                    <li key={i} className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-2">
                      <div className="w-1 h-1 bg-red-400 rounded-full shrink-0" /> {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Key factors */}
          {(p.key_factors ?? []).length > 0 && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/5">
              <h3 className="text-xs font-black text-white uppercase tracking-widest mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#378ADD]" /> Key Factors
              </h3>
              <ul className="space-y-2">
                {p.key_factors.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-300">
                    <span className="text-[#378ADD] font-black mt-0.5">•</span> {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Summary */}
          <div className="bg-white/5 p-5 rounded-2xl border border-white/5">
            <h3 className="text-xs font-black text-white uppercase tracking-widest mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#378ADD]" /> Summary
            </h3>
            <p className="text-sm text-gray-300 leading-relaxed">{p.overall_summary}</p>
          </div>
        </div>
      </div>

      {/* Copy button */}
      <div className="flex items-center justify-between gap-4">
        <button onClick={copyCard} className="btn-primary">
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Copy Pick Card'}
        </button>
        <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">
          For educational use only. Gamble responsibly.
        </p>
      </div>
    </div>
  );
}
