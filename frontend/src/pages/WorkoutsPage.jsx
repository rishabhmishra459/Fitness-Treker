import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Dumbbell, Flame, Clock, Filter, Search, Edit2, Trash2,
  Star, StarOff, ChevronDown, X, Check, BarChart2,
} from 'lucide-react';
import { workoutAPI } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

const WORKOUT_TYPES = ['Cardio', 'Strength', 'Yoga', 'HIIT', 'Pilates', 'CrossFit', 'Swimming', 'Cycling', 'Running', 'Other'];
const INTENSITIES = ['low', 'moderate', 'high', 'very_high'];
const MOODS = ['great', 'good', 'okay', 'tired', 'exhausted'];

const TYPE_COLORS = {
  Cardio: '#f97316', Strength: '#22c55e', Yoga: '#8b5cf6', HIIT: '#f43f5e',
  Pilates: '#06b6d4', CrossFit: '#eab308', Swimming: '#3b82f6', Cycling: '#ec4899',
  Running: '#14b8a6', Other: '#94a3b8',
};

const emptyForm = {
  title: '', type: 'Strength', duration: '', caloriesBurned: '', date: format(new Date(), 'yyyy-MM-dd'),
  intensity: 'moderate', notes: '', mood: '',
};

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [filters, setFilters] = useState({ type: '', search: '' });
  const [stats, setStats] = useState(null);
  const [showStats, setShowStats] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchWorkouts = async () => {
    setLoading(true);
    try {
      const params = { page: pagination.page, limit: 10 };
      if (filters.type) params.type = filters.type;
      const { data } = await workoutAPI.getAll(params);
      setWorkouts(data.workouts);
      setPagination({ page: data.currentPage, pages: data.pages, total: data.total });
    } catch (e) {
      toast.error('Failed to load workouts');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await workoutAPI.getStats({ period: 'week' });
      setStats(data);
    } catch (_) {}
  };

  useEffect(() => { fetchWorkouts(); }, [filters.type, pagination.page]);
  useEffect(() => { if (showStats) fetchStats(); }, [showStats]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        const { data } = await workoutAPI.update(editing._id, form);
        setWorkouts((prev) => prev.map((w) => w._id === editing._id ? data.workout : w));
        toast.success('Workout updated!');
      } else {
        const { data } = await workoutAPI.create(form);
        setWorkouts((prev) => [data.workout, ...prev]);
        toast.success('Workout logged! 💪');
      }
      resetForm();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to save workout');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this workout?')) return;
    try {
      await workoutAPI.delete(id);
      setWorkouts((prev) => prev.filter((w) => w._id !== id));
      toast.success('Workout deleted');
    } catch (_) { toast.error('Delete failed'); }
  };

  const handleFavorite = async (id) => {
    try {
      await workoutAPI.toggleFavorite(id);
      setWorkouts((prev) => prev.map((w) => w._id === id ? { ...w, isFavorite: !w.isFavorite } : w));
    } catch (_) {}
  };

  const startEdit = (workout) => {
    setEditing(workout);
    setForm({
      title: workout.title, type: workout.type, duration: workout.duration,
      caloriesBurned: workout.caloriesBurned, date: format(new Date(workout.date), 'yyyy-MM-dd'),
      intensity: workout.intensity, notes: workout.notes || '', mood: workout.mood || '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditing(null);
    setShowForm(false);
  };

  const filtered = workouts.filter((w) =>
    !filters.search || w.title.toLowerCase().includes(filters.search.toLowerCase())
  );

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Workouts</h1>
          <p className="text-slate-400 text-sm mt-0.5">{pagination.total} total workouts logged</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowStats(!showStats)}
            className="btn-ghost flex items-center gap-2 text-sm"
          >
            <BarChart2 size={16} /> Stats
          </button>
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} /> Log Workout
          </button>
        </div>
      </div>

      {/* Stats panel */}
      <AnimatePresence>
        {showStats && stats && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card p-5 overflow-hidden"
          >
            <h3 className="text-white font-semibold mb-4">This Week's Stats</h3>
            <div className="grid grid-cols-3 gap-4 mb-5">
              {[
                { label: 'Workouts', value: stats.stats?.reduce((s, d) => s + d.count, 0) || 0 },
                { label: 'Calories Burned', value: stats.stats?.reduce((s, d) => s + d.totalCalories, 0) || 0 },
                { label: 'Total Duration', value: `${stats.stats?.reduce((s, d) => s + d.totalDuration, 0) || 0} min` },
              ].map((s) => (
                <div key={s.label} className="text-center p-3 bg-white/5 rounded-xl">
                  <p className="text-xl font-bold text-white">{s.value}</p>
                  <p className="text-slate-500 text-xs mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
            {stats.stats?.length > 0 && (
              <ResponsiveContainer width="100%" height={150}>
                <BarChart data={stats.stats.map((d) => ({ day: d._id.slice(5), cal: d.totalCalories }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ background: 'rgba(13,17,23,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }}
                    labelStyle={{ color: '#94a3b8' }} itemStyle={{ color: '#22c55e' }}
                  />
                  <Bar dataKey="cal" fill="#22c55e" radius={[4, 4, 0, 0]} name="Calories" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="Search workouts..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="input-dark pl-9 py-2 text-sm"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setFilters({ ...filters, type: '' })}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${!filters.type ? 'bg-primary-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
          >
            All
          </button>
          {WORKOUT_TYPES.map((t) => (
            <button
              key={t}
              onClick={() => setFilters({ ...filters, type: t === filters.type ? '' : t })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                filters.type === t ? 'text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
              style={filters.type === t ? { background: TYPE_COLORS[t] + '90' } : {}}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Workout list */}
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-24 glass-card shimmer rounded-2xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <Dumbbell size={48} className="text-slate-700 mx-auto mb-3" />
          <p className="text-slate-400 font-medium">No workouts found</p>
          <p className="text-slate-600 text-sm mt-1">Log your first workout to get started</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-4 text-sm">
            <Plus size={14} className="inline mr-1" /> Log Workout
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {filtered.map((workout, i) => (
              <motion.div
                key={workout._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: i * 0.04 }}
                className="glass-card p-4 flex items-center gap-4 hover:border-white/20 transition-all group"
              >
                {/* Type badge */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-lg font-bold"
                  style={{ background: TYPE_COLORS[workout.type] + '25', border: `1px solid ${TYPE_COLORS[workout.type]}40` }}
                >
                  <span style={{ color: TYPE_COLORS[workout.type] }}>
                    {workout.type === 'Running' ? '🏃' : workout.type === 'Yoga' ? '🧘' : workout.type === 'Swimming' ? '🏊' : '💪'}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-white font-semibold truncate">{workout.title}</h3>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{ background: TYPE_COLORS[workout.type] + '20', color: TYPE_COLORS[workout.type] }}
                    >
                      {workout.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-slate-500 text-xs">
                    <span className="flex items-center gap-1"><Clock size={11} /> {workout.duration} min</span>
                    <span className="flex items-center gap-1"><Flame size={11} className="text-accent-orange" /> {workout.caloriesBurned} cal</span>
                    <span>{format(new Date(workout.date), 'MMM d, yyyy')}</span>
                    {workout.intensity && <span className="capitalize">{workout.intensity}</span>}
                  </div>
                  {workout.notes && <p className="text-slate-600 text-xs mt-1 truncate">{workout.notes}</p>}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => handleFavorite(workout._id)} className="p-2 text-slate-500 hover:text-yellow-400 rounded-lg hover:bg-yellow-400/10 transition-all">
                    {workout.isFavorite ? <Star size={15} className="fill-yellow-400 text-yellow-400" /> : <StarOff size={15} />}
                  </button>
                  <button onClick={() => startEdit(workout)} className="p-2 text-slate-500 hover:text-primary-400 rounded-lg hover:bg-primary-400/10 transition-all">
                    <Edit2 size={15} />
                  </button>
                  <button onClick={() => handleDelete(workout._id)} className="p-2 text-slate-500 hover:text-accent-rose rounded-lg hover:bg-accent-rose/10 transition-all">
                    <Trash2 size={15} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2">
          {[...Array(pagination.pages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPagination((p) => ({ ...p, page: i + 1 }))}
              className={`w-8 h-8 rounded-lg text-sm font-semibold transition-all ${
                pagination.page === i + 1 ? 'bg-primary-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && resetForm()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="glass-card border border-white/15 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-white font-bold text-lg">{editing ? 'Edit Workout' : 'Log Workout'}</h2>
                <button onClick={resetForm} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Title *</label>
                  <input
                    type="text" placeholder="e.g. Morning Run, Chest Day"
                    value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="input-dark" required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Type *</label>
                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="input-dark">
                      {WORKOUT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Date *</label>
                    <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="input-dark" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Duration (min) *</label>
                    <input type="number" placeholder="45" min="1"
                      value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })}
                      className="input-dark" required />
                  </div>
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Calories Burned *</label>
                    <input type="number" placeholder="300" min="0"
                      value={form.caloriesBurned} onChange={(e) => setForm({ ...form, caloriesBurned: e.target.value })}
                      className="input-dark" required />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Intensity</label>
                    <select value={form.intensity} onChange={(e) => setForm({ ...form, intensity: e.target.value })}
                      className="input-dark">
                      {INTENSITIES.map((i) => <option key={i} value={i}>{i.replace('_', ' ')}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Mood</label>
                    <select value={form.mood} onChange={(e) => setForm({ ...form, mood: e.target.value })}
                      className="input-dark">
                      <option value="">Select mood</option>
                      {MOODS.map((m) => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Notes</label>
                  <textarea
                    placeholder="How was this workout? Any PRs?"
                    value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    rows={2} className="input-dark resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={resetForm} className="btn-ghost flex-1">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check size={16} />}
                    {editing ? 'Update' : 'Log Workout'}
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
