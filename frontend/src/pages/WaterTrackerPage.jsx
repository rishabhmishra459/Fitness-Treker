import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Droplets, Plus, Minus, Target, TrendingUp, RefreshCw, Check } from 'lucide-react';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const QUICK_AMOUNTS = [
  { label: 'Sip',    ml: 50,   icon: '💧' },
  { label: 'Glass',  ml: 250,  icon: '🥛' },
  { label: 'Bottle', ml: 500,  icon: '🍶' },
  { label: 'Large',  ml: 750,  icon: '🫗' },
];

const HYDRATION_TIPS = [
  { tip: 'Start your day with 500ml of water before coffee — rehydrates after sleep.', icon: '🌅' },
  { tip: 'Drink a glass before each meal — aids digestion and reduces overeating.', icon: '🍽️' },
  { tip: 'Set hourly reminders on your phone during work hours.', icon: '⏰' },
  { tip: 'Add lemon, cucumber, or mint to make plain water more enjoyable.', icon: '🍋' },
  { tip: 'Dark yellow urine = dehydrated. Pale yellow = well hydrated. ✅', icon: '💛' },
  { tip: 'Increase intake by 500ml for every hour of exercise.', icon: '🏋️' },
];

export default function WaterTrackerPage() {
  const { user, updateWater } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [lastAdded, setLastAdded] = useState(null);

  const daily  = user?.waterIntake?.daily  || 0;
  const goal   = user?.waterIntake?.goal   || 2000;
  const percent = Math.min(100, Math.round((daily / goal) * 100));

  const remaining = Math.max(0, goal - daily);
  const isGoalMet = daily >= goal;

  const handleAdd = async (amount) => {
    if (!amount || amount <= 0) return;
    setLoading(true);
    try {
      await updateWater(parseInt(amount));
      setLastAdded(parseInt(amount));
      setTimeout(() => setLastAdded(null), 2000);
      if (daily + parseInt(amount) >= goal && daily < goal) {
        toast.success('🎉 Daily water goal achieved!', { duration: 4000 });
      }
    } finally {
      setLoading(false); }
  };

  const handleReset = async () => {
    if (!confirm('Reset today\'s water intake to 0?')) return;
    await updateWater(-daily);
  };

  const handleCustomSubmit = async (e) => {
    e.preventDefault();
    await handleAdd(customAmount);
    setCustomAmount('');
    setShowCustom(false);
  };

  // Wave animation offset based on percentage
  const waveOffset = 100 - percent;

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white font-display flex items-center gap-2">
          <Droplets size={22} className="text-accent-cyan" /> Water Tracker
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">Stay hydrated — aim for {goal}ml every day</p>
      </motion.div>

      {/* Water bottle visual */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass-card p-8 text-center">
        {/* Animated water circle */}
        <div className="relative mx-auto mb-6" style={{ width: 180, height: 180 }}>
          <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
            {/* Track */}
            <circle cx="90" cy="90" r="78" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
            {/* Progress */}
            <motion.circle
              cx="90" cy="90" r="78" fill="none"
              stroke="url(#waterGrad)" strokeWidth="14"
              strokeDasharray={`${2 * Math.PI * 78}`}
              initial={{ strokeDashoffset: 2 * Math.PI * 78 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 78 * (1 - percent / 100) }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="waterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06b6d4" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
            </defs>
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              {lastAdded ? (
                <motion.div
                  key="added"
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.5, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <Check size={28} className="text-primary-400" />
                  <span className="text-primary-400 font-bold text-sm">+{lastAdded}ml</span>
                </motion.div>
              ) : (
                <motion.div key="stats" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center">
                  <Droplets size={22} className="text-accent-cyan mb-1" />
                  <span className="text-white font-bold text-3xl font-display">{daily}</span>
                  <span className="text-slate-400 text-xs">ml today</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 mb-2">
          <div>
            <p className="text-2xl font-bold text-white font-display">{percent}%</p>
            <p className="text-slate-500 text-xs">of goal</p>
          </div>
          <div>
            <p className={`text-2xl font-bold font-display ${isGoalMet ? 'text-primary-400' : 'text-white'}`}>
              {isGoalMet ? '✓' : remaining}
            </p>
            <p className="text-slate-500 text-xs">{isGoalMet ? 'Goal met!' : 'ml left'}</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white font-display">{goal}</p>
            <p className="text-slate-500 text-xs">ml goal</p>
          </div>
        </div>

        {isGoalMet && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 p-2 bg-primary-500/20 border border-primary-500/30 rounded-xl text-primary-400 text-sm font-semibold"
          >
            🎉 Daily goal achieved! Great hydration!
          </motion.div>
        )}
      </motion.div>

      {/* Quick add buttons */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-5">
        <h3 className="text-white font-semibold mb-3">Quick Add</h3>
        <div className="grid grid-cols-4 gap-2 mb-3">
          {QUICK_AMOUNTS.map(({ label, ml, icon }) => (
            <button
              key={ml}
              onClick={() => handleAdd(ml)}
              disabled={loading}
              className="flex flex-col items-center gap-1.5 p-3 bg-accent-cyan/10 hover:bg-accent-cyan/20 border border-accent-cyan/20 hover:border-accent-cyan/40 rounded-xl transition-all active:scale-95 group"
            >
              <span className="text-xl group-hover:scale-110 transition-transform">{icon}</span>
              <span className="text-accent-cyan text-xs font-bold">+{ml}ml</span>
              <span className="text-slate-500 text-xs">{label}</span>
            </button>
          ))}
        </div>

        {/* Custom amount */}
        <AnimatePresence>
          {showCustom ? (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              onSubmit={handleCustomSubmit}
              className="overflow-hidden"
            >
              <div className="flex gap-2 pt-2">
                <input
                  type="number" min="1" max="5000" placeholder="Custom amount (ml)"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  className="input-dark flex-1 text-sm"
                  autoFocus
                />
                <button type="submit" disabled={!customAmount || loading} className="btn-primary px-4 text-sm">
                  Add
                </button>
                <button type="button" onClick={() => setShowCustom(false)} className="btn-ghost px-3 text-sm">
                  ✕
                </button>
              </div>
            </motion.form>
          ) : (
            <button
              onClick={() => setShowCustom(true)}
              className="w-full py-2.5 text-slate-400 hover:text-slate-200 text-sm flex items-center justify-center gap-2 hover:bg-white/5 rounded-xl transition-all border border-dashed border-white/10 hover:border-white/20"
            >
              <Plus size={14} /> Custom amount
            </button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Undo + Reset */}
      <div className="flex gap-3">
        <button
          onClick={() => handleAdd(-250)}
          disabled={loading || daily <= 0}
          className="btn-ghost flex items-center gap-2 flex-1 text-sm justify-center"
        >
          <Minus size={14} /> Undo 250ml
        </button>
        <button
          onClick={handleReset}
          disabled={loading || daily <= 0}
          className="btn-danger flex items-center gap-2 flex-1 justify-center"
        >
          <RefreshCw size={14} /> Reset Today
        </button>
      </div>

      {/* Hydration tips */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-5">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <TrendingUp size={16} className="text-primary-400" /> Hydration Tips
        </h3>
        <div className="space-y-3">
          {HYDRATION_TIPS.map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="text-lg flex-shrink-0">{item.icon}</span>
              <p className="text-slate-400 text-sm">{item.tip}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Target adjuster */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="glass-card p-5">
        <h3 className="text-white font-semibold mb-1 flex items-center gap-2">
          <Target size={16} className="text-accent-violet" /> Daily Goal
        </h3>
        <p className="text-slate-500 text-xs mb-3">Current goal: {goal}ml. Recommended: 35ml × body weight (kg)</p>
        <div className="flex gap-2">
          {[1500, 2000, 2500, 3000].map((ml) => (
            <button
              key={ml}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-all border ${
                goal === ml
                  ? 'bg-primary-500/20 border-primary-500/40 text-primary-400'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
              }`}
            >
              {ml}ml
            </button>
          ))}
        </div>
        <p className="text-slate-600 text-xs mt-2">
          To change your daily goal, update it in{' '}
          <a href="/profile" className="text-primary-400 hover:underline">Profile → Water tab</a>
        </p>
      </motion.div>
    </div>
  );
}
