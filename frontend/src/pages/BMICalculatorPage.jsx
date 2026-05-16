import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scale, Ruler, User, Calculator, TrendingUp, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { aiAPI } from '../services/api';
import useAuthStore from '../store/authStore';

const BMI_RANGES = [
  { range: '< 16.0',     label: 'Severely Underweight', color: '#ef4444', bg: 'bg-red-500/20',    text: 'text-red-400',    pct: 5  },
  { range: '16–18.4',   label: 'Underweight',           color: '#f97316', bg: 'bg-orange-500/20', text: 'text-orange-400', pct: 15 },
  { range: '18.5–24.9', label: 'Normal Weight',         color: '#22c55e', bg: 'bg-green-500/20',  text: 'text-green-400',  pct: 40 },
  { range: '25–29.9',   label: 'Overweight',            color: '#eab308', bg: 'bg-yellow-500/20', text: 'text-yellow-400', pct: 65 },
  { range: '30–34.9',   label: 'Obese Class I',         color: '#f97316', bg: 'bg-orange-500/20', text: 'text-orange-400', pct: 78 },
  { range: '35–39.9',   label: 'Obese Class II',        color: '#ef4444', bg: 'bg-red-500/20',    text: 'text-red-400',    pct: 88 },
  { range: '≥ 40',      label: 'Obese Class III',       color: '#dc2626', bg: 'bg-red-600/20',    text: 'text-red-500',    pct: 96 },
];

const TIPS_BY_CATEGORY = {
  'Severely Underweight': ['Consult a doctor immediately', 'Focus on calorie-dense, nutritious foods', 'Avoid extreme exercise — focus on gentle movement'],
  'Underweight': ['Increase calorie intake by 300–500 kcal/day', 'Prioritize protein: 1.6g/kg/day', 'Add healthy fats: avocado, nuts, olive oil'],
  'Normal Weight': ['Maintain your current habits — great work!', 'Focus on body composition, not just weight', 'Regular exercise 3–5×/week for longevity'],
  'Overweight': ['Aim for a 400–500 kcal daily deficit', 'Prioritize protein to preserve muscle', '150 min moderate cardio per week recommended'],
  'Obese Class I': ['Consult a healthcare provider for a personalised plan', 'Start with low-impact exercise: walking, swimming, cycling', 'Small consistent changes beat drastic measures'],
  'Obese Class II': ['Medical supervision recommended', 'Focus on building sustainable habits', 'Even 5–10% weight loss significantly reduces health risks'],
  'Obese Class III': ['Work with a doctor and dietitian', 'Consider all evidence-based treatment options', 'You deserve support — don\'t go it alone'],
};

export default function BMICalculatorPage() {
  const { user } = useAuthStore();
  const [form, setForm] = useState({
    weight: user?.profile?.weight || '',
    height: user?.profile?.height || '',
    gender: user?.profile?.gender || 'male',
    age:    user?.profile?.age    || '',
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await aiAPI.calculateBMI({
        weight: parseFloat(form.weight),
        height: parseFloat(form.height),
        gender: form.gender,
      });
      setResult(data);
    } catch (err) {
      // Fallback: client-side calc
      const hM  = parseFloat(form.height) / 100;
      const bmi = parseFloat((parseFloat(form.weight) / (hM * hM)).toFixed(1));
      let category;
      if      (bmi < 16)   category = 'Severely Underweight';
      else if (bmi < 18.5) category = 'Underweight';
      else if (bmi < 25)   category = 'Normal Weight';
      else if (bmi < 30)   category = 'Overweight';
      else if (bmi < 35)   category = 'Obese Class I';
      else if (bmi < 40)   category = 'Obese Class II';
      else                 category = 'Obese Class III';
      setResult({ bmi: { bmi, category, risk: 'See a professional' }, idealWeight: null });
    } finally {
      setLoading(false);
    }
  };

  const bmiData     = result?.bmi;
  const idealWeight = result?.idealWeight;
  const range       = BMI_RANGES.find((r) => r.label === bmiData?.category);
  const tips        = TIPS_BY_CATEGORY[bmiData?.category] || [];

  // Needle position on gauge (0–100%)
  const gaugePercent = bmiData ? Math.min(100, Math.max(0, ((bmiData.bmi - 10) / 40) * 100)) : 0;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white font-display flex items-center gap-2">
          <Scale size={22} className="text-accent-cyan" /> BMI Calculator
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">Body Mass Index — an indicator of healthy weight range</p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input form */}
        <motion.div initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-6 space-y-4">
          <h2 className="text-white font-semibold">Your Measurements</h2>
          <form onSubmit={handleCalculate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 text-sm font-medium mb-1.5 block">Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="input-dark">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 text-sm font-medium mb-1.5 block">Age</label>
                <input type="number" min="13" max="120" placeholder="25"
                  value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })}
                  className="input-dark" />
              </div>
            </div>

            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block flex items-center gap-2">
                <Scale size={14} className="text-accent-cyan" /> Weight (kg)
              </label>
              <input type="number" min="20" max="500" step="0.1" placeholder="70"
                value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })}
                className="input-dark" required />
            </div>

            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block flex items-center gap-2">
                <Ruler size={14} className="text-accent-cyan" /> Height (cm)
              </label>
              <input type="number" min="50" max="300" step="0.1" placeholder="175"
                value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })}
                className="input-dark" required />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Calculator size={16} />}
              Calculate BMI
            </button>
          </form>

          {/* BMI Table */}
          <div className="mt-4 pt-4 border-t border-white/8">
            <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">BMI Reference Chart</p>
            <div className="space-y-1">
              {BMI_RANGES.map((r) => (
                <div key={r.label} className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition-all ${bmiData?.category === r.label ? r.bg + ' border border-white/20' : 'hover:bg-white/5'}`}>
                  <span className={bmiData?.category === r.label ? r.text + ' font-semibold' : 'text-slate-400'}>{r.label}</span>
                  <span className="text-slate-500 font-mono">{r.range}</span>
                </div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Result */}
        <div className="space-y-4">
          <AnimatePresence>
            {bmiData ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card p-6 space-y-5"
              >
                <h2 className="text-white font-semibold">Your Result</h2>

                {/* BMI Gauge */}
                <div className="text-center">
                  <div className="relative mx-auto" style={{ width: 180, height: 100 }}>
                    <svg width="180" height="100" viewBox="0 0 180 100">
                      {/* Background arc */}
                      <path d="M 15 90 A 75 75 0 0 1 165 90" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" strokeLinecap="round" />
                      {/* Coloured sections */}
                      {[
                        { color: '#ef4444', start: 0,   end: 0.12 },
                        { color: '#f97316', start: 0.12, end: 0.25 },
                        { color: '#22c55e', start: 0.25, end: 0.55 },
                        { color: '#eab308', start: 0.55, end: 0.72 },
                        { color: '#f97316', start: 0.72, end: 0.84 },
                        { color: '#ef4444', start: 0.84, end: 0.93 },
                        { color: '#dc2626', start: 0.93, end: 1.00 },
                      ].map((seg, i) => {
                        const r   = 75;
                        const cx  = 90, cy = 90;
                        const a1  = Math.PI + seg.start * Math.PI;
                        const a2  = Math.PI + seg.end   * Math.PI;
                        const x1  = cx + r * Math.cos(a1);
                        const y1  = cy + r * Math.sin(a1);
                        const x2  = cx + r * Math.cos(a2);
                        const y2  = cy + r * Math.sin(a2);
                        return (
                          <path key={i}
                            d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                            fill="none" stroke={seg.color} strokeWidth="14" strokeLinecap="butt" opacity="0.85"
                          />
                        );
                      })}
                      {/* Needle */}
                      {(() => {
                        const angle = Math.PI + (gaugePercent / 100) * Math.PI;
                        const nx = 90 + 60 * Math.cos(angle);
                        const ny = 90 + 60 * Math.sin(angle);
                        return <line x1="90" y1="90" x2={nx} y2={ny} stroke="white" strokeWidth="3" strokeLinecap="round" />;
                      })()}
                      <circle cx="90" cy="90" r="6" fill="white" />
                    </svg>
                  </div>
                  <div className="mt-1">
                    <span className="text-5xl font-bold text-white font-display">{bmiData.bmi}</span>
                    <p className={`text-lg font-semibold mt-1 ${range?.text || 'text-primary-400'}`}>{bmiData.category}</p>
                    <p className="text-slate-500 text-xs mt-0.5">Health risk: {bmiData.risk}</p>
                  </div>
                </div>

                {/* Ideal weight */}
                {idealWeight && (
                  <div className="p-3 bg-primary-500/10 border border-primary-500/20 rounded-xl">
                    <p className="text-primary-400 text-xs font-semibold mb-1">Healthy Weight Range</p>
                    <div className="flex gap-4">
                      <div>
                        <p className="text-white font-bold">{idealWeight.bmiLow}–{idealWeight.bmiHigh} kg</p>
                        <p className="text-slate-500 text-xs">BMI 18.5–24.9 range</p>
                      </div>
                      <div className="border-l border-white/10 pl-4">
                        <p className="text-white font-bold">{idealWeight.devine} kg</p>
                        <p className="text-slate-500 text-xs">Devine formula</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tips */}
                {tips.length > 0 && (
                  <div>
                    <p className="text-white font-semibold text-sm mb-2 flex items-center gap-1.5">
                      <Info size={14} className="text-accent-cyan" /> Recommendations
                    </p>
                    <div className="space-y-2">
                      {tips.map((tip, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
                          <CheckCircle size={12} className="text-primary-400 mt-0.5 flex-shrink-0" />
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3 bg-white/5 rounded-xl">
                  <p className="text-slate-500 text-xs flex items-start gap-1.5">
                    <AlertCircle size={11} className="flex-shrink-0 mt-0.5" />
                    BMI is a screening tool, not a diagnostic measure. Muscle mass, age, and ethnicity affect results. Consult a healthcare professional for personalised advice.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-8 text-center"
              >
                <Scale size={48} className="text-slate-700 mx-auto mb-3" />
                <p className="text-slate-400">Enter your measurements and click Calculate to see your BMI result.</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Info card */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-card p-4">
            <p className="text-white font-semibold text-sm mb-2 flex items-center gap-1.5">
              <TrendingUp size={14} className="text-accent-violet" /> What BMI doesn't tell you
            </p>
            <ul className="text-slate-400 text-xs space-y-1.5">
              {[
                'Muscle mass (athletes often score "overweight")',
                'Where body fat is distributed (visceral vs subcutaneous)',
                'Bone density and body frame size',
                'Metabolic health markers (blood pressure, glucose)',
              ].map((item, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <div className="w-1 h-1 rounded-full bg-accent-violet flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
