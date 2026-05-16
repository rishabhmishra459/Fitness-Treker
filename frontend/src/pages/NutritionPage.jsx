import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Trash2, X, Check, ChevronDown, ChevronUp,
  Calendar, Search, Zap, BarChart2, Info,
} from 'lucide-react';
import { nutritionAPI, aiAPI } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid } from 'recharts';

const MEAL_TYPES   = ['breakfast', 'lunch', 'dinner', 'snacks'];
const MEAL_ICONS   = { breakfast: '🌅', lunch: '☀️', dinner: '🌙', snacks: '🍎' };
const MEAL_LABELS  = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
const MACRO_COLORS = { protein: '#22c55e', carbs: '#06b6d4', fats: '#f97316' };
const UNITS        = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece'];

const emptyItem = { name: '', amount: 100, unit: 'g', calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0, sugar: 0 };

// ── Food search + auto-calc input ─────────────────────────────────────────────
function FoodSearchInput({ item, onChange }) {
  const [query, setQuery] = useState(item.name || '');
  const [suggestions, setSuggestions] = useState([]);
  const [calculating, setCalculating] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const debounceRef = useRef(null);

  const doSearch = async (q) => {
    if (!q || q.length < 2) { setSuggestions([]); return; }
    setSearchLoading(true);
    try {
      const { data } = await aiAPI.searchFood(q, 6);
      setSuggestions(data.results || []);
    } catch (_) { setSuggestions([]); }
    finally { setSearchLoading(false); }
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    onChange({ ...item, name: val });
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val), 280);
  };

  const selectSuggestion = (food) => {
    setQuery(food.name);
    setSuggestions([]);
    onChange({ ...item, name: food.name });
  };

  const autoCalculate = async () => {
    if (!item.name || !item.amount) return toast.error('Enter food name and amount first');
    setCalculating(true);
    try {
      const { data } = await aiAPI.calculateFood(item.name, item.amount, item.unit);
      onChange({ ...item, ...data.nutrition });
      toast.success('Macros calculated! ⚡');
    } catch (_) {
      toast.error('Could not calculate — fill in manually');
    } finally { setCalculating(false); }
  };

  return (
    <div className="space-y-3">
      {/* Food name */}
      <div>
        <label className="text-slate-300 text-sm font-medium mb-1.5 block">Food Name *</label>
        <div className="relative">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="e.g. chicken breast, oats, banana..."
            value={query}
            onChange={handleChange}
            className="input-dark pl-9 text-sm"
            required
          />
          {/* Suggestions dropdown */}
          <AnimatePresence>
            {suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="absolute top-full left-0 right-0 mt-1 z-30 glass-card border border-white/15 overflow-hidden"
              >
                {suggestions.map((food) => (
                  <button
                    key={food.name}
                    type="button"
                    onClick={() => selectSuggestion(food)}
                    className="w-full flex items-center justify-between px-3 py-2 hover:bg-white/10 transition-colors text-left"
                  >
                    <span className="text-white text-xs capitalize">{food.name}</span>
                    <span className="text-slate-500 text-xs">
                      {food.per100g.isPerPiece ? 'per piece' : '100g'} · {food.per100g.calories} kcal
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Amount + unit + auto-calc */}
      <div className="flex gap-2">
        <div className="flex-1">
          <label className="text-slate-300 text-sm font-medium mb-1.5 block">Amount</label>
          <input
            type="number" min="0.1" step="any"
            value={item.amount}
            onChange={(e) => onChange({ ...item, amount: e.target.value })}
            className="input-dark text-sm"
          />
        </div>
        <div className="w-24">
          <label className="text-slate-300 text-sm font-medium mb-1.5 block">Unit</label>
          <select value={item.unit} onChange={(e) => onChange({ ...item, unit: e.target.value })} className="input-dark text-sm">
            {UNITS.map((u) => <option key={u}>{u}</option>)}
          </select>
        </div>
        <div className="flex flex-col">
          <label className="text-slate-300 text-sm font-medium mb-1.5 block opacity-0">Calc</label>
          <button
            type="button"
            onClick={autoCalculate}
            disabled={calculating}
            title="Auto-calculate macros"
            className="h-[46px] px-3 bg-accent-cyan/20 hover:bg-accent-cyan/30 border border-accent-cyan/30 text-accent-cyan rounded-xl flex items-center gap-1.5 text-xs font-semibold transition-all whitespace-nowrap"
          >
            {calculating
              ? <div className="w-3.5 h-3.5 border-2 border-accent-cyan/30 border-t-accent-cyan rounded-full animate-spin" />
              : <><Zap size={13} /> Auto</>
            }
          </button>
        </div>
      </div>

      {/* Macro fields */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-slate-300 text-sm font-medium">Calories (kcal) *</label>
          <span className="text-slate-600 text-xs flex items-center gap-1">
            <Info size={10} /> Click Auto to fill from food name
          </span>
        </div>
        <input
          type="number" min="0"
          value={item.calories}
          onChange={(e) => onChange({ ...item, calories: +e.target.value })}
          className="input-dark text-sm" required
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[['protein', '🥩 Protein (g)'], ['carbs', '🌾 Carbs (g)'], ['fats', '🥑 Fats (g)']].map(([k, label]) => (
          <div key={k}>
            <label className="text-slate-400 text-xs mb-1 block">{label}</label>
            <input
              type="number" min="0" step="0.1"
              value={item[k]}
              onChange={(e) => onChange({ ...item, [k]: +e.target.value })}
              className="input-dark text-sm"
            />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {[['fiber', '🌿 Fiber (g)'], ['sugar', '🍬 Sugar (g)']].map(([k, label]) => (
          <div key={k}>
            <label className="text-slate-400 text-xs mb-1 block">{label}</label>
            <input
              type="number" min="0" step="0.1"
              value={item[k] || 0}
              onChange={(e) => onChange({ ...item, [k]: +e.target.value })}
              className="input-dark text-sm"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function NutritionPage() {
  const [date, setDate]         = useState(format(new Date(), 'yyyy-MM-dd'));
  const [log, setLog]           = useState(null);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(null);
  const [item, setItem]         = useState({ ...emptyItem });
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState({ breakfast: true, lunch: true, dinner: true, snacks: false });
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [analytics, setAnalytics] = useState(null);

  const fetchNutrition = async () => {
    setLoading(true);
    try {
      const { data } = await nutritionAPI.getToday(date);
      setLog(data.nutrition);
    } catch (_) { setLog(null); }
    finally { setLoading(false); }
  };

  const fetchAnalytics = async () => {
    try {
      const { data } = await nutritionAPI.getAnalytics(7);
      setAnalytics(data);
    } catch (_) {}
  };

  useEffect(() => { fetchNutrition(); }, [date]);
  useEffect(() => { if (showAnalytics) fetchAnalytics(); }, [showAnalytics]);

  const totals       = log?.totals || { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 };
  const calorieGoal  = 2000;
  const caloriePercent = Math.min(100, Math.round((totals.calories / calorieGoal) * 100));
  const macroData = [
    { name: 'Protein', value: totals.protein, color: MACRO_COLORS.protein },
    { name: 'Carbs',   value: totals.carbs,   color: MACRO_COLORS.carbs   },
    { name: 'Fats',    value: totals.fats,    color: MACRO_COLORS.fats    },
  ].filter((d) => d.value > 0);

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (!item.name) return toast.error('Food name is required');
    setSubmitting(true);
    try {
      const { data } = await nutritionAPI.addMeal({ mealType: showForm, item, date });
      setLog(data.nutrition);
      setItem({ ...emptyItem });
      setShowForm(null);
      toast.success('Meal added! 🍽️');
    } catch (_) { toast.error('Failed to add meal'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (mealType, itemId) => {
    if (!log?._id) return;
    try {
      const { data } = await nutritionAPI.deleteMeal(log._id, mealType, itemId);
      setLog(data.nutrition);
    } catch (_) { toast.error('Failed to remove'); }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Nutrition</h1>
          <p className="text-slate-400 text-sm mt-0.5">Track meals with auto-calculated macros</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className="btn-ghost flex items-center gap-2 text-sm"
          >
            <BarChart2 size={15} /> Analytics
          </button>
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="date" value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input-dark pl-9 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Analytics panel */}
      <AnimatePresence>
        {showAnalytics && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card p-5 overflow-hidden"
          >
            <h3 className="text-white font-semibold mb-4">7-Day Nutrition Trend</h3>
            {analytics?.dailyData?.length > 0 ? (
              <>
                <div className="grid grid-cols-4 gap-3 mb-4">
                  {[
                    { label: 'Avg Calories', value: `${analytics.averages?.calories || 0} kcal`, color: 'text-accent-orange' },
                    { label: 'Avg Protein',  value: `${analytics.averages?.protein  || 0}g`,    color: 'text-primary-400' },
                    { label: 'Avg Carbs',    value: `${analytics.averages?.carbs    || 0}g`,    color: 'text-accent-cyan' },
                    { label: 'Avg Fats',     value: `${analytics.averages?.fats     || 0}g`,    color: 'text-accent-orange' },
                  ].map((s) => (
                    <div key={s.label} className="text-center p-3 bg-white/5 rounded-xl">
                      <p className={`${s.color} font-bold text-lg`}>{s.value}</p>
                      <p className="text-slate-500 text-xs">{s.label}</p>
                    </div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={analytics.dailyData.map((d) => ({
                    date:     format(new Date(d.date), 'MMM d'),
                    calories: d.calories,
                    protein:  d.protein,
                  }))}>
                    <defs>
                      <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#f97316" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}   />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: 'rgba(13,17,23,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="calories" stroke="#f97316" fill="url(#calGrad)" strokeWidth={2} name="Calories" />
                  </AreaChart>
                </ResponsiveContainer>
              </>
            ) : (
              <p className="text-slate-500 text-sm text-center py-6">Log at least 2 days to see trends.</p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-32 glass-card shimmer rounded-2xl" />)}</div>
      ) : (
        <>
          {/* Daily summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Calorie ring */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 flex items-center gap-4">
              <div className="relative w-20 h-20 flex-shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <motion.circle
                    cx="40" cy="40" r="32" fill="none" stroke="#22c55e" strokeWidth="8"
                    strokeDasharray={`${2 * Math.PI * 32}`}
                    initial={{ strokeDashoffset: 2 * Math.PI * 32 }}
                    animate={{ strokeDashoffset: 2 * Math.PI * 32 * (1 - caloriePercent / 100) }}
                    transition={{ duration: 1, delay: 0.2 }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">{caloriePercent}%</span>
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-white font-display">{totals.calories}</p>
                <p className="text-slate-400 text-sm">of {calorieGoal} kcal</p>
                <p className={`text-xs mt-0.5 font-semibold ${calorieGoal - totals.calories >= 0 ? 'text-primary-400' : 'text-accent-rose'}`}>
                  {Math.abs(calorieGoal - totals.calories)} kcal {calorieGoal - totals.calories >= 0 ? 'remaining' : 'over'}
                </p>
              </div>
            </motion.div>

            {/* Macros bars */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }} className="glass-card p-5">
              <p className="text-white font-semibold text-sm mb-3">Today's Macros</p>
              <div className="space-y-2.5">
                {[
                  { label: 'Protein', value: totals.protein, max: 150, color: MACRO_COLORS.protein, icon: '🥩' },
                  { label: 'Carbs',   value: totals.carbs,   max: 250, color: MACRO_COLORS.carbs,   icon: '🌾' },
                  { label: 'Fats',    value: totals.fats,    max: 80,  color: MACRO_COLORS.fats,    icon: '🥑' },
                ].map(({ label, value, max, color, icon }) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className="text-xs w-4">{icon}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-slate-400">{label}</span>
                        <span className="text-white font-semibold">{value}g</span>
                      </div>
                      <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: color }}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, (value / max) * 100)}%` }}
                          transition={{ duration: 0.8, delay: 0.3 }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {totals.fiber > 0 && (
                  <p className="text-slate-600 text-xs">Fiber: <span className="text-slate-400">{totals.fiber}g</span></p>
                )}
              </div>
            </motion.div>

            {/* Macro pie */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="glass-card p-5">
              <p className="text-white font-semibold text-sm mb-2">Distribution</p>
              {macroData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={100}>
                    <PieChart>
                      <Pie data={macroData} dataKey="value" cx="50%" cy="50%" innerRadius={28} outerRadius={44} paddingAngle={3}>
                        {macroData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip formatter={(v) => [`${v}g`]} contentStyle={{ background: 'rgba(13,17,23,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px', fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-center gap-3 mt-1">
                    {Object.entries(MACRO_COLORS).map(([k, c]) => (
                      <div key={k} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ background: c }} />
                        <span className="text-slate-500 text-xs capitalize">{k}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="h-28 flex items-center justify-center text-slate-600 text-sm">Add meals to see distribution</div>
              )}
            </motion.div>
          </div>

          {/* Meal cards */}
          <div className="space-y-3">
            {MEAL_TYPES.map((mealType, idx) => {
              const items    = log?.meals?.[mealType] || [];
              const mealCals = items.reduce((s, i) => s + (i.calories || 0), 0);
              const isExpanded = expanded[mealType];

              return (
                <motion.div
                  key={mealType}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.07 }}
                  className="glass-card overflow-hidden"
                >
                  {/* Meal header */}
                  <div
                    className="flex items-center justify-between p-4 cursor-pointer hover:bg-white/5 transition-colors"
                    onClick={() => setExpanded((p) => ({ ...p, [mealType]: !p[mealType] }))}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{MEAL_ICONS[mealType]}</span>
                      <div>
                        <p className="text-white font-semibold text-sm">{MEAL_LABELS[mealType]}</p>
                        <p className="text-slate-500 text-xs">
                          {items.length} item{items.length !== 1 ? 's' : ''} · {mealCals} kcal
                          {items.length > 0 && (
                            <span className="ml-2 text-slate-600">
                              P:{items.reduce((s, i) => s + (i.protein || 0), 0).toFixed(0)}g
                              {' '}C:{items.reduce((s, i) => s + (i.carbs   || 0), 0).toFixed(0)}g
                              {' '}F:{items.reduce((s, i) => s + (i.fats    || 0), 0).toFixed(0)}g
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setShowForm(mealType); setItem({ ...emptyItem }); }}
                        className="p-1.5 text-primary-400 hover:bg-primary-500/20 rounded-lg transition-all"
                      >
                        <Plus size={15} />
                      </button>
                      {isExpanded ? <ChevronUp size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />}
                    </div>
                  </div>

                  {/* Items list */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="border-t border-white/8">
                          {items.length === 0 ? (
                            <div className="px-4 py-5 text-center text-slate-600 text-sm">
                              Nothing logged yet —{' '}
                              <button
                                onClick={() => { setShowForm(mealType); setItem({ ...emptyItem }); }}
                                className="text-primary-400 hover:underline"
                              >
                                add a food
                              </button>
                            </div>
                          ) : (
                            <div className="divide-y divide-white/5">
                              {items.map((i) => (
                                <div key={i._id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors group">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-white text-sm font-medium capitalize">{i.name}</p>
                                    <div className="flex flex-wrap gap-2 text-xs text-slate-500 mt-0.5">
                                      <span>{i.amount}{i.unit}</span>
                                      <span className="text-accent-orange font-semibold">{i.calories} kcal</span>
                                      <span>P:{i.protein}g C:{i.carbs}g F:{i.fats}g</span>
                                      {i.fiber > 0 && <span>Fiber:{i.fiber}g</span>}
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleDelete(mealType, i._id)}
                                    className="p-1.5 text-slate-600 hover:text-accent-rose hover:bg-accent-rose/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </>
      )}

      {/* Add Meal Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setShowForm(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card border border-white/15 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-white font-bold">Add to {MEAL_LABELS[showForm]}</h2>
                  <p className="text-slate-500 text-xs mt-0.5 flex items-center gap-1">
                    <Zap size={10} className="text-accent-cyan" />
                    Type food name then click Auto to calculate macros
                  </p>
                </div>
                <button onClick={() => setShowForm(null)} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddItem} className="space-y-4">
                <FoodSearchInput item={item} onChange={setItem} />

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(null)} className="btn-ghost flex-1">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {submitting
                      ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      : <Check size={15} />
                    }
                    Add Item
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
