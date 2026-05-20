import React from 'react';
import { GameFormData, SportType, GameType } from '../types';
import { Trophy, Dices, Activity, MapPin, RotateCcw, Zap, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  formData: GameFormData;
  setFormData: (d: GameFormData) => void;
  onAnalyze: () => void;
  loading: boolean;
  loadingStep: number;
  loadingSteps: string[];
}

export default function BettingForm({ formData, setFormData, onAnalyze, loading, loadingStep, loadingSteps }: Props) {
  const [collapsed, setCollapsed] = React.useState(false);

  const set = (field: keyof GameFormData, value: any) => setFormData({ ...formData, [field]: value });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'number') {
      const n = parseFloat(value);
      set(name as keyof GameFormData, isNaN(n) ? 0 : n);
    } else {
      set(name as keyof GameFormData, value);
    }
  };

  const toggle = (field: keyof GameFormData) => set(field, !formData[field]);

  const ToggleBtn = ({ field, label }: { field: keyof GameFormData; label: string }) => (
    <button type="button" onClick={() => toggle(field)}
      className={`p-3 rounded-lg border text-[10px] font-black uppercase tracking-widest transition-all ${formData[field] ? 'bg-[#378ADD] border-[#378ADD] text-white' : 'bg-white/5 border-white/10 text-gray-500 hover:text-white'}`}>
      {label}
    </button>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black uppercase tracking-tight flex items-center gap-2">
          <Zap className="w-4 h-4 text-[#378ADD]" />
          Game Data Input
        </h2>
        <button onClick={() => setCollapsed(!collapsed)}
          className="text-[10px] font-black uppercase tracking-widest text-gray-500 hover:text-white flex items-center gap-1 transition-colors">
          {collapsed ? <><ChevronDown className="w-3 h-3" /> Expand</> : <><ChevronUp className="w-3 h-3" /> Collapse</>}
        </button>
      </div>

      {!collapsed && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Game Info */}
          <div className="glass-card p-5 space-y-4">
            <SectionLabel icon={<Trophy className="w-4 h-4 text-[#378ADD]" />} label="Game Info" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Away Team"><input name="awayTeam" value={formData.awayTeam} onChange={handleChange} className="input-field" placeholder="e.g. Magic" /></Field>
              <Field label="Home Team"><input name="homeTeam" value={formData.homeTeam} onChange={handleChange} className="input-field" placeholder="e.g. Pistons" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sport">
                <select name="sport" value={formData.sport} onChange={handleChange} className="input-field">
                  {(['NBA', 'NFL', 'MLB', 'NHL'] as SportType[]).map(s => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Game Type">
                <select name="gameType" value={formData.gameType} onChange={handleChange} className="input-field">
                  <option>Regular Season</option>
                  {[1,2,3,4,5,6,7].map(n => <option key={n}>Playoff Game {n}</option>)}
                  <option>Elimination Game</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Tipoff Time"><input name="tipoffTime" value={formData.tipoffTime} onChange={handleChange} className="input-field" placeholder="7:00 PM ET" /></Field>
              <Field label="Venue"><input name="venue" value={formData.venue} onChange={handleChange} className="input-field" placeholder="Arena name" /></Field>
            </div>
          </div>

          {/* Betting Lines */}
          <div className="glass-card p-5 space-y-4">
            <SectionLabel icon={<Dices className="w-4 h-4 text-[#378ADD]" />} label="Betting Lines" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Home Spread"><input type="number" step="0.5" name="homeSpread" value={formData.homeSpread} onChange={handleChange} className="input-field" /></Field>
              <Field label="O/U Total"><input type="number" step="0.5" name="totalLine" value={formData.totalLine} onChange={handleChange} className="input-field" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Home ML"><input type="number" name="homeML" value={formData.homeML} onChange={handleChange} className="input-field" /></Field>
              <Field label="Away ML"><input type="number" name="awayML" value={formData.awayML} onChange={handleChange} className="input-field" /></Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Opening Spread"><input type="number" step="0.5" name="openingSpread" value={formData.openingSpread} onChange={handleChange} className="input-field" /></Field>
              <Field label="Public % on Home"><input type="number" name="publicBettingHome" value={formData.publicBettingHome} onChange={handleChange} className="input-field" /></Field>
            </div>
          </div>

          {/* Records & Trends */}
          <div className="glass-card p-5 space-y-4 md:col-span-2">
            <SectionLabel icon={<Activity className="w-4 h-4 text-[#378ADD]" />} label="Records & Trends" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Field label="Home Overall"><input name="homeOverallRecord" value={formData.homeOverallRecord} onChange={handleChange} className="input-field" placeholder="60-22" /></Field>
              <Field label="Away Overall"><input name="awayOverallRecord" value={formData.awayOverallRecord} onChange={handleChange} className="input-field" placeholder="46-38" /></Field>
              <Field label="Home ATS"><input name="homeATSRecord" value={formData.homeATSRecord} onChange={handleChange} className="input-field" placeholder="44-37" /></Field>
              <Field label="Away ATS"><input name="awayATSRecord" value={formData.awayATSRecord} onChange={handleChange} className="input-field" placeholder="37-44" /></Field>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Field label="Home Home Rec."><input name="homeHomeRecord" value={formData.homeHomeRecord} onChange={handleChange} className="input-field" placeholder="32-10" /></Field>
              <Field label="Away Road Rec."><input name="awayRoadRecord" value={formData.awayRoadRecord} onChange={handleChange} className="input-field" placeholder="20-22" /></Field>
              <Field label="Home Last 5"><input name="homeLast5" value={formData.homeLast5} onChange={handleChange} className="input-field" placeholder="W W L W W" /></Field>
              <Field label="Away Last 5"><input name="awayLast5" value={formData.awayLast5} onChange={handleChange} className="input-field" placeholder="L W W L W" /></Field>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Field label="Head to Head"><input name="h2hSeason" value={formData.h2hSeason} onChange={handleChange} className="input-field" placeholder="2-2 split" /></Field>
              <Field label="Home Over %"><input type="number" name="homeOverPct" value={formData.homeOverPct} onChange={handleChange} className="input-field" /></Field>
              <Field label="Away Over %"><input type="number" name="awayOverPct" value={formData.awayOverPct} onChange={handleChange} className="input-field" /></Field>
            </div>
          </div>

          {/* Injuries */}
          <div className="glass-card p-5 space-y-4">
            <SectionLabel icon={<Activity className="w-4 h-4 text-red-400" />} label="Injuries (one per line)" />
            <Field label={`Home — ${formData.homeTeam || 'Home'}`}>
              <textarea name="homeInjuries" value={formData.homeInjuries} onChange={handleChange}
                className="input-field h-28 resize-none" placeholder={"Player | OUT | Knee | starter\nPlayer | Q | Ankle | bench"} />
            </Field>
            <Field label={`Away — ${formData.awayTeam || 'Away'}`}>
              <textarea name="awayInjuries" value={formData.awayInjuries} onChange={handleChange}
                className="input-field h-28 resize-none" placeholder={"Player | OUT | Knee | starter"} />
            </Field>
          </div>

          {/* Situational */}
          <div className="glass-card p-5 space-y-4">
            <SectionLabel icon={<MapPin className="w-4 h-4 text-yellow-400" />} label="Situational Factors" />
            <div className="grid grid-cols-2 gap-2">
              <ToggleBtn field="homeB2B" label="Home B2B" />
              <ToggleBtn field="awayB2B" label="Away B2B" />
              <ToggleBtn field="awayRoadTrip" label="Road Trip 3+" />
              <ToggleBtn field="rivalryGame" label="Rivalry Game" />
              <ToggleBtn field="lookaheadSpot" label="Lookahead Spot" />
            </div>
            {formData.rivalryGame && (
              <Field label="Rivalry details">
                <input name="rivalryDetails" value={formData.rivalryDetails} onChange={handleChange} className="input-field" placeholder="e.g. Last game before playoffs" />
              </Field>
            )}
            {formData.lookaheadSpot && (
              <Field label="Lookahead team">
                <input name="lookaheadTeam" value={formData.lookaheadTeam} onChange={handleChange} className="input-field" placeholder="Which team has a big game next?" />
              </Field>
            )}
          </div>

          {/* Context */}
          <div className="glass-card p-5 space-y-4 md:col-span-2">
            <SectionLabel icon={<Activity className="w-4 h-4 text-[#378ADD]" />} label="Context & Line Movement" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Line Movement Notes">
                <textarea name="lineMovementNotes" value={formData.lineMovementNotes} onChange={handleChange}
                  className="input-field h-24 resize-none" placeholder="e.g. Opened -9.5, now -8.5. Sharp money appears on underdog." />
              </Field>
              <Field label="Additional Context">
                <textarea name="additionalContext" value={formData.additionalContext} onChange={handleChange}
                  className="input-field h-24 resize-none" placeholder="Revenge game, altitude, playoff history, motivation factors..." />
              </Field>
            </div>
          </div>
        </div>
      )}

      {/* CTA */}
      <div className="flex gap-3">
        <button onClick={onAnalyze} disabled={loading}
          className="btn-primary flex-1 py-3.5 text-sm">
          {loading ? (loadingSteps[loadingStep] ?? 'Analyzing...') : 'Analyze Game →'}
        </button>
        <button onClick={() => window.location.reload()}
          className="px-5 py-3.5 bg-white/5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-all border border-white/10">
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Loading progress */}
      {loading && (
        <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-3">
          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#378ADD] rounded-full transition-all duration-700"
              style={{ width: `${((loadingStep + 1) / (loadingSteps.length || 1)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-500">
            <span>{loadingSteps[loadingStep]}</span>
            <span>{loadingStep + 1}/{loadingSteps.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label-text">{label}</label>
      {children}
    </div>
  );
}

function SectionLabel({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 pb-3 border-b border-white/5 mb-2">
      {icon}
      <span className="text-xs font-black uppercase tracking-widest">{label}</span>
    </div>
  );
}
