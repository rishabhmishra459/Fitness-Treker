import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Dumbbell, Apple, RefreshCw, Flame, Clock, ChevronRight,
  Sparkles, Target, Zap, Search, Calculator, TrendingUp, Info,
  Leaf, Beef, Wheat, Droplets, X, Check, Plus,
} from 'lucide-react';
import { aiAPI, workoutAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const INTENSITY_COLORS = {
  low:       'text-primary-400 bg-primary-500/10 border-primary-500/20',
  moderate:  'text-accent-cyan bg-accent-cyan/10 border-accent-cyan/20',
  high:      'text-accent-orange bg-accent-orange/10 border-accent-orange/20',
  very_high: 'text-accent-rose bg-accent-rose/10 border-accent-rose/20',
};

const TIP_ICONS = {
  calories:        '🔥',
  protein:         '🥩',
  carbs:           '🌾',
  habits:          '💡',
  timing:          '⏰',
  hydration:       '💧',
  recovery:        '😴',
  fiber:           '🥦',
  supplements:     '💊',
  fueling:         '⚡',
  antiInflammatory:'🫚',
  foods:           '🍽️',
  portioning:      '⚖️',
  awareness:       '📊',
  nutrition:       '🥗',
};

// ── Food Search + Nutrition Calculator ────────────────────────────────────────
function NutritionCalculator() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [amount, setAmount] = useState(100);
  const [unit, setUnit] = useState('g');
  const [result, setResult] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const debounceRef = useRef(null);

  const searchFoods = async (q) => {
    if (!q || q.length < 2) { setSuggestions([]); return; }
    setSearchLoading(true);
    try {
      const { data } = await aiAPI.searchFood(q, 8);
      setSuggestions(data.results || []);
    } catch (_) {
      setSuggestions([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleQueryChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setSelected(null);
    setResult(null);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => searchFoods(val), 300);
  };

  const selectFood = (food) => {
    setSelected(food);
    setQuery(food.name);
    setSuggestions([]);
    setResult(null);
  };

  const calculate = async () => {
    if (!query) return;
    setCalculating(true);
    try {
      const { data } = await aiAPI.calculateFood(query, parseFloat(amount), unit);
      setResult(data.nutrition);
    } catch (_) {
      toast.error('Calculation failed');
    } finally {
      setCalculating(false);
    }
  };

  const UNITS = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece'];

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Calculator size={16} className="text-accent-cyan" />
        <h3 className="text-white font-semibold">Food Nutrition Calculator</h3>
      </div>
      <p className="text-slate-500 text-xs">Type any food name — macros are calculated automatically from our database.</p>

      {/* Search input */}
      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          placeholder="e.g. chicken breast, oats, salmon..."
          value={query}
          onChange={handleQueryChange}
          className="input-dark pl-9 pr-9 text-sm"
        />
        {query && (
          <button onClick={() => { setQuery(''); setSelected(null); setResult(null); setSuggestions([]); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
            <X size={14} />
          </button>
        )}
        {/* Dropdown suggestions */}
        <AnimatePresence>
          {suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className="absolute top-full left-0 right-0 mt-1 glass-card border border-white/15 z-20 overflow-hidden"
            >
              {searchLoading && (
                <div className="px-4 py-2 text-slate-500 text-xs">Searching…</div>
              )}
              {suggestions.map((food) => (
                <button
                  key={food.name}
                  onClick={() => selectFood(food)}
                  className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/10 transition-colors text-left"
                >
                  <span className="text-white text-sm capitalize">{food.name}</span>
                  <span className="text-slate-500 text-xs">
                    {food.per100g.isPerPiece ? 'per piece' : '100g'} · {food.per100g.calories} kcal
                  </span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Amount + unit row */}
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label className="text-slate-400 text-xs mb-1 block">Amount</label>
          <input
            type="number" min="1" step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="input-dark text-sm"
          />
        </div>
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Unit</label>
          <select value={unit} onChange={(e) => setUnit(e.target.value)} className="input-dark text-sm">
            {UNITS.map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
      </div>

      <button
        onClick={calculate}
        disabled={!query || calculating}
        className="btn-primary w-full flex items-center justify-center gap-2 text-sm"
      >
        {calculating
          ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          : <><Zap size={14} /> Calculate Nutrition</>
        }
      </button>

      {/* Result */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-primary-500/10 border border-primary-500/20 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <p className="text-primary-400 text-xs font-semibold uppercase tracking-wider">
                  {amount}{unit} of {query}
                </p>
                <span className="text-white font-bold text-lg">{result.calories} kcal</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Protein', value: result.protein, unit: 'g', color: 'text-primary-400', icon: '🥩' },
                  { label: 'Carbs',   value: result.carbs,   unit: 'g', color: 'text-accent-cyan', icon: '🌾' },
                  { label: 'Fats',    value: result.fats,    unit: 'g', color: 'text-accent-orange',icon: '🥑' },
                ].map(({ label, value, unit: u, color, icon }) => (
                  <div key={label} className="text-center p-2 bg-white/5 rounded-lg">
                    <div className="text-base mb-0.5">{icon}</div>
                    <p className={`${color} font-bold text-sm`}>{value}g</p>
                    <p className="text-slate-500 text-xs">{label}</p>
                  </div>
                ))}
              </div>
              {(result.fiber > 0 || result.sugar > 0) && (
                <div className="flex gap-4 mt-2 pt-2 border-t border-white/8 text-xs text-slate-500">
                  {result.fiber > 0 && <span>Fiber: <span className="text-slate-300">{result.fiber}g</span></span>}
                  {result.sugar > 0 && <span>Sugar: <span className="text-slate-300">{result.sugar}g</span></span>}
                  {result.sodium > 0 && <span>Sodium: <span className="text-slate-300">{result.sodium}mg</span></span>}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── TDEE + Macro Profile ──────────────────────────────────────────────────────
function NutritionProfileCard() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    aiAPI.getNutritionProfile()
      .then((res) => setProfile(res.data.profile))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="glass-card p-5 h-48 shimmer rounded-2xl" />;
  if (!profile?.tdee) return (
    <div className="glass-card p-5 text-center">
      <TrendingUp size={28} className="text-slate-600 mx-auto mb-2" />
      <p className="text-slate-500 text-sm">Complete your profile (age, weight, height) to see your calorie target.</p>
    </div>
  );

  const { tdee, macroSplit, macroGrams, calorieOffset, offsetReason, bmi, idealWeight, waterGoalMl } = profile;

  return (
    <div className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <TrendingUp size={16} className="text-accent-violet" />
        <h3 className="text-white font-semibold">Your Nutrition Profile</h3>
      </div>

      {/* TDEE breakdown */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'BMR',    value: tdee?.bmr,    desc: 'At rest' },
          { label: 'TDEE',   value: tdee?.tdee,   desc: 'With activity' },
          { label: 'Target', value: tdee?.target,  desc: offsetReason?.split(' ').slice(0,2).join(' ') },
        ].map(({ label, value, desc }) => (
          <div key={label} className={`text-center p-3 rounded-xl ${label === 'Target' ? 'bg-primary-500/15 border border-primary-500/25' : 'bg-white/5'}`}>
            <p className={`font-bold text-lg ${label === 'Target' ? 'text-primary-400' : 'text-white'}`}>{value}</p>
            <p className="text-slate-400 text-xs font-semibold">{label}</p>
            <p className="text-slate-600 text-xs">{desc}</p>
          </div>
        ))}
      </div>

      {/* Macro grams */}
      {macroGrams && (
        <div>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">Daily Macro Targets</p>
          <div className="space-y-2">
            {[
              { label: 'Protein', grams: macroGrams.proteinG, pct: macroSplit.protein, color: '#22c55e', icon: '🥩' },
              { label: 'Carbs',   grams: macroGrams.carbsG,   pct: macroSplit.carbs,   color: '#06b6d4', icon: '🌾' },
              { label: 'Fats',    grams: macroGrams.fatsG,    pct: macroSplit.fats,    color: '#f97316', icon: '🥑' },
            ].map(({ label, grams, pct, color, icon }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="text-sm w-5">{icon}</span>
                <span className="text-slate-400 text-xs w-14">{label}</span>
                <div className="flex-1 h-2 bg-dark-600 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.9, delay: 0.2 }}
                  />
                </div>
                <span className="text-white text-xs font-bold w-16 text-right">{grams}g · {pct}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BMI + water */}
      <div className="grid grid-cols-2 gap-3">
        {bmi && (
          <div className={`p-3 rounded-xl text-center ${
            bmi.category === 'Normal Weight' ? 'bg-primary-500/10 border border-primary-500/20' : 'bg-white/5'
          }`}>
            <p className="text-xs text-slate-500 mb-0.5">BMI</p>
            <p className="text-white font-bold text-lg">{bmi.bmi}</p>
            <p className={`text-xs font-semibold ${
              bmi.category === 'Normal Weight' ? 'text-primary-400' :
              bmi.category.includes('Obese') ? 'text-accent-rose' : 'text-accent-orange'
            }`}>{bmi.category}</p>
          </div>
        )}
        {waterGoalMl && (
          <div className="p-3 bg-accent-cyan/10 border border-accent-cyan/20 rounded-xl text-center">
            <p className="text-xs text-slate-500 mb-0.5">Daily Water</p>
            <p className="text-white font-bold text-lg">{waterGoalMl}</p>
            <p className="text-accent-cyan text-xs font-semibold">ml recommended</p>
          </div>
        )}
      </div>

      {idealWeight && (
        <div className="p-3 bg-white/5 rounded-xl text-xs text-slate-400">
          <span className="text-slate-300 font-semibold">Healthy weight range: </span>
          {idealWeight.bmiLow}–{idealWeight.bmiHigh} kg (BMI 18.5–24.9)
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function AISuggestionsPage() {
  const { user } = useAuthStore();
  const [workouts, setWorkouts] = useState(null);
  const [diet, setDiet] = useState(null);
  const [loadingWorkouts, setLoadingWorkouts] = useState(false);
  const [loadingDiet, setLoadingDiet] = useState(false);
  const [logging, setLogging] = useState(null);
  const [activeTab, setActiveTab] = useState('workouts');

  const fetchWorkoutSuggestions = async () => {
    setLoadingWorkouts(true);
    try {
      const { data } = await aiAPI.getWorkoutSuggestions();
      setWorkouts(data);
    } catch (_) { toast.error('Failed to load suggestions'); }
    finally { setLoadingWorkouts(false); }
  };

  const fetchDietTips = async () => {
    setLoadingDiet(true);
    try {
      const { data } = await aiAPI.getDietTips();
      setDiet(data);
    } catch (_) { toast.error('Failed to load diet tips'); }
    finally { setLoadingDiet(false); }
  };

  useEffect(() => {
    fetchWorkoutSuggestions();
    fetchDietTips();
  }, []);

  const logSuggestedWorkout = async (suggestion) => {
    setLogging(suggestion.title);
    try {
      await workoutAPI.create({
        title:          suggestion.title,
        type:           suggestion.type,
        duration:       suggestion.duration,
        caloriesBurned: suggestion.caloriesBurned,
        intensity:      suggestion.intensity,
        date:           new Date().toISOString(),
        notes:          `AI Coach: ${suggestion.description}`,
        exercises:      suggestion.exercises || [],
      });
      toast.success(`"${suggestion.title}" logged! 💪`);
    } catch (_) { toast.error('Failed to log workout'); }
    finally { setLogging(null); }
  };

  const goalLabel = user?.profile?.goal?.replace(/_/g, ' ') || 'general fitness';
  const TABS = [
    { id: 'workouts',   label: 'Workouts',   icon: Dumbbell },
    { id: 'diet',       label: 'Diet & Macros', icon: Apple },
    { id: 'calculator', label: 'Calculator', icon: Calculator },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white font-display flex items-center gap-2">
          <Brain size={22} className="text-accent-violet" /> AI Coach
        </h1>
        <p className="text-slate-400 text-sm mt-0.5">
          Personalized recommendations for your{' '}
          <span className="text-primary-400 font-semibold capitalize">{goalLabel}</span> goal
        </p>
      </motion.div>

      {/* Hero banner */}
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="relative glass-card p-6 overflow-hidden border border-accent-violet/20"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-accent-violet/10 to-accent-cyan/5 pointer-events-none" />
        <div className="relative flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-accent-violet to-accent-cyan rounded-2xl flex items-center justify-center flex-shrink-0 shadow-lg">
            <Sparkles size={22} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-accent-violet text-xs font-semibold uppercase tracking-wider">AI Powered</span>
              <span className="badge bg-accent-violet/20 text-accent-violet text-xs">
                {user?.profile?.fitnessLevel || 'beginner'} level
              </span>
            </div>
            <h2 className="text-white font-bold">
              {user?.profile?.fitnessLevel === 'beginner'  ? 'Starting Strong 🌱' :
               user?.profile?.fitnessLevel === 'advanced'  ? 'Elite Performance 🏆' : 'Level Up 💪'}
            </h2>
            <p className="text-slate-400 text-sm">
              Recommendations updated based on your recent activity and goal profile.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-dark-700/60 rounded-xl border border-white/8 overflow-x-auto scrollbar-hide">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
              activeTab === id ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* ── Workouts Tab ── */}
      {activeTab === 'workouts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-sm">
              {workouts?.suggestions?.length || 0} suggestions based on your <span className="text-white capitalize">{goalLabel}</span> goal
            </p>
            <button onClick={fetchWorkoutSuggestions} disabled={loadingWorkouts}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all">
              <RefreshCw size={15} className={loadingWorkouts ? 'animate-spin' : ''} />
            </button>
          </div>

          {loadingWorkouts ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-52 glass-card shimmer rounded-2xl" />)}</div>
          ) : workouts?.suggestions?.length ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {workouts.suggestions.map((s, i) => (
                  <motion.div
                    key={s.title}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="glass-card p-5 flex flex-col hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-white font-bold leading-tight">{s.title}</h3>
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          <span className="badge bg-primary-500/20 text-primary-400 text-xs">{s.type}</span>
                          {s.intensity && (
                            <span className={`badge text-xs border ${INTENSITY_COLORS[s.intensity]}`}>
                              {s.intensity.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-slate-400 text-xs mb-3 flex-1">{s.description}</p>

                    {s.aiReason && (
                      <div className="mb-3 p-2.5 bg-accent-violet/10 border border-accent-violet/20 rounded-lg">
                        <p className="text-accent-violet text-xs flex items-start gap-1.5">
                          <Brain size={11} className="mt-0.5 flex-shrink-0" /> {s.aiReason}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                      <span className="flex items-center gap-1"><Clock size={11} /> {s.duration} min</span>
                      <span className="flex items-center gap-1"><Flame size={11} className="text-accent-orange" /> ~{s.caloriesBurned} kcal</span>
                    </div>

                    {s.exercises?.length > 0 && (
                      <div className="mb-3 space-y-1">
                        {s.exercises.slice(0, 3).map((ex, ei) => (
                          <div key={ei} className="flex items-center justify-between text-xs text-slate-500">
                            <span>• {ex.name}</span>
                            <span className="text-slate-600">
                              {ex.sets && ex.reps ? `${ex.sets}×${ex.reps}` : ''}
                              {ex.duration ? `${ex.duration}s` : ''}
                              {ex.weight ? ` @ ${ex.weight}kg` : ''}
                            </span>
                          </div>
                        ))}
                        {s.exercises.length > 3 && (
                          <p className="text-slate-600 text-xs">+{s.exercises.length - 3} more exercises</p>
                        )}
                      </div>
                    )}

                    {s.fitnessNote && (
                      <p className="text-accent-cyan text-xs mb-3"><Zap size={10} className="inline mr-1" />{s.fitnessNote}</p>
                    )}

                    <button
                      onClick={() => logSuggestedWorkout(s)}
                      disabled={logging === s.title}
                      className="btn-primary w-full text-xs py-2 flex items-center justify-center gap-2 mt-auto"
                    >
                      {logging === s.title
                        ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        : <><Check size={13} /> Log This Workout</>
                      }
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="glass-card p-10 text-center">
              <Dumbbell size={40} className="text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400">Complete your profile to get workout suggestions.</p>
            </div>
          )}
        </div>
      )}

      {/* ── Diet Tab ── */}
      {activeTab === 'diet' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Nutrition profile card */}
          <NutritionProfileCard />

          {/* Diet tips */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-white font-semibold flex items-center gap-2">
                <Leaf size={16} className="text-primary-400" /> Personalised Diet Tips
              </h3>
              <button onClick={fetchDietTips} disabled={loadingDiet}
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all">
                <RefreshCw size={14} className={loadingDiet ? 'animate-spin' : ''} />
              </button>
            </div>

            {loadingDiet ? (
              <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 shimmer rounded-xl" />)}</div>
            ) : diet?.tips?.length ? (
              <div className="space-y-2">
                {diet.tips.map((tip, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.07 }}
                    className="glass-card p-3.5 flex items-start gap-3"
                  >
                    <span className="text-xl flex-shrink-0">{TIP_ICONS[tip.category] || '💡'}</span>
                    <p className="text-slate-300 text-sm leading-relaxed">{tip.tip}</p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <Apple size={36} className="text-slate-700 mx-auto mb-2" />
                <p className="text-slate-500 text-sm">Set your fitness goal to get personalised diet tips.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Calculator Tab ── */}
      {activeTab === 'calculator' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <NutritionCalculator />

          {/* How it works */}
          <div className="glass-card p-5 space-y-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Info size={16} className="text-accent-cyan" /> How the Calculator Works
            </h3>
            <p className="text-slate-400 text-sm">
              Our built-in food database covers 100+ common foods with precise macro data sourced from USDA nutritional references.
            </p>
            <div className="space-y-3">
              {[
                { icon: '🔍', title: 'Smart Search', desc: 'Type any food name — partial matches work too.' },
                { icon: '🧮', title: 'Auto Calculation', desc: 'Calories, protein, carbs, fats, fiber, sugar and sodium are all calculated instantly.' },
                { icon: '⚡', title: 'Fallback Estimator', desc: 'Unknown foods? Our AI keyword estimator gives plausible values based on food type.' },
                { icon: '⚖️', title: 'Any Unit', desc: 'Works with grams, ml, oz, cups, tablespoons, teaspoons, or whole pieces.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex items-start gap-3">
                  <span className="text-xl flex-shrink-0">{icon}</span>
                  <div>
                    <p className="text-white text-sm font-semibold">{title}</p>
                    <p className="text-slate-500 text-xs">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 bg-accent-cyan/10 border border-accent-cyan/20 rounded-xl">
              <p className="text-accent-cyan text-xs font-semibold mb-1">💡 Pro Tip</p>
              <p className="text-slate-400 text-xs">
                When adding meals in the Nutrition page, type the food name and click "Auto-Calculate" to fill macros automatically — no manual entry needed!
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
