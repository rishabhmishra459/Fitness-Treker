import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Target, Trash2, Edit2, X, Check, Calendar, TrendingUp, Award, Clock } from 'lucide-react';
import { goalAPI } from '../services/api';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

const GOAL_TYPES = [
  { value: 'weight_loss', label: '⚡ Weight Loss', unit: 'kg' },
  { value: 'weight_gain', label: '📈 Weight Gain', unit: 'kg' },
  { value: 'muscle_gain', label: '💪 Muscle Gain', unit: 'kg' },
  { value: 'endurance', label: '🏃 Endurance', unit: 'km' },
  { value: 'flexibility', label: '🧘 Flexibility', unit: 'sessions' },
  { value: 'workout_frequency', label: '🗓️ Workout Frequency', unit: 'workouts/week' },
  { value: 'calorie_deficit', label: '🔥 Calorie Deficit', unit: 'cal/day' },
  { value: 'steps', label: '👟 Daily Steps', unit: 'steps' },
  { value: 'custom', label: '🎯 Custom', unit: 'units' },
];

const STATUS_COLORS = {
  active: 'text-primary-400 bg-primary-500/20',
  completed: 'text-accent-cyan bg-accent-cyan/20',
  failed: 'text-accent-rose bg-accent-rose/20',
  paused: 'text-slate-400 bg-slate-500/20',
};

const PRIORITY_COLORS = {
  high: 'border-l-accent-rose',
  medium: 'border-l-accent-orange',
  low: 'border-l-slate-600',
};

const emptyForm = {
  title: '', type: 'weight_loss', target: { value: '', unit: 'kg' },
  current: { value: 0 }, startDate: format(new Date(), 'yyyy-MM-dd'),
  endDate: '', priority: 'medium', notes: '',
};

export default function GoalsPage() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [progressModal, setProgressModal] = useState(null);
  const [progressValue, setProgressValue] = useState('');

  const fetchGoals = async () => {
    setLoading(true);
    try {
      const { data } = await goalAPI.getAll();
      setGoals(data.goals);
    } catch (_) { toast.error('Failed to load goals'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchGoals(); }, []);

  const handleTypeChange = (type) => {
    const found = GOAL_TYPES.find((g) => g.value === type);
    setForm((f) => ({ ...f, type, target: { ...f.target, unit: found?.unit || 'units' } }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editing) {
        const { data } = await goalAPI.update(editing._id, form);
        setGoals((prev) => prev.map((g) => g._id === editing._id ? data.goal : g));
        toast.success('Goal updated!');
      } else {
        const { data } = await goalAPI.create(form);
        setGoals((prev) => [data.goal, ...prev]);
        toast.success('Goal set! 🎯');
      }
      resetForm();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save goal');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this goal?')) return;
    try {
      await goalAPI.delete(id);
      setGoals((prev) => prev.filter((g) => g._id !== id));
      toast.success('Goal deleted');
    } catch (_) { toast.error('Delete failed'); }
  };

  const handleProgressUpdate = async () => {
    if (!progressModal || progressValue === '') return;
    try {
      const { data } = await goalAPI.updateProgress(progressModal._id, parseFloat(progressValue));
      setGoals((prev) => prev.map((g) => g._id === progressModal._id ? data.goal : g));
      setProgressModal(null);
      setProgressValue('');
      toast.success('Progress updated!');
    } catch (_) { toast.error('Update failed'); }
  };

  const startEdit = (goal) => {
    setEditing(goal);
    setForm({
      title: goal.title, type: goal.type,
      target: { value: goal.target.value, unit: goal.target.unit },
      current: { value: goal.current.value },
      startDate: format(parseISO(goal.startDate), 'yyyy-MM-dd'),
      endDate: format(parseISO(goal.endDate), 'yyyy-MM-dd'),
      priority: goal.priority, notes: goal.notes || '',
    });
    setShowForm(true);
  };

  const resetForm = () => { setForm(emptyForm); setEditing(null); setShowForm(false); };

  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed');

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Goals</h1>
          <p className="text-slate-400 text-sm mt-0.5">{activeGoals.length} active · {completedGoals.length} completed</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn-primary flex items-center gap-2 text-sm">
          <Plus size={16} /> New Goal
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-40 glass-card shimmer rounded-2xl" />)}</div>
      ) : goals.length === 0 ? (
        <div className="text-center py-24">
          <div className="w-16 h-16 bg-accent-violet/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Target size={28} className="text-accent-violet" />
          </div>
          <p className="text-white font-semibold text-lg">No goals yet</p>
          <p className="text-slate-500 text-sm mt-1">Set your first fitness goal to start tracking progress</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-5 text-sm">
            <Plus size={14} className="inline mr-1" /> Set a Goal
          </button>
        </div>
      ) : (
        <>
          {/* Active Goals */}
          {activeGoals.length > 0 && (
            <div>
              <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
                <TrendingUp size={16} className="text-primary-400" /> Active Goals
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <AnimatePresence>
                  {activeGoals.map((goal, i) => (
                    <motion.div
                      key={goal._id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: i * 0.06 }}
                      className={`glass-card p-5 border-l-4 ${PRIORITY_COLORS[goal.priority] || 'border-l-slate-600'} hover:border-white/20 transition-all group`}
                    >
                      {/* Goal header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-white font-bold truncate">{goal.title}</h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`badge text-xs ${STATUS_COLORS[goal.status]}`}>{goal.status}</span>
                            <span className="text-slate-500 text-xs capitalize">{goal.type.replace(/_/g, ' ')}</span>
                            {goal.priority === 'high' && <span className="badge bg-accent-rose/20 text-accent-rose text-xs">High Priority</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                          <button onClick={() => setProgressModal(goal)} className="p-1.5 text-slate-500 hover:text-primary-400 rounded-lg hover:bg-primary-400/10 transition-all" title="Update progress">
                            <TrendingUp size={14} />
                          </button>
                          <button onClick={() => startEdit(goal)} className="p-1.5 text-slate-500 hover:text-accent-cyan rounded-lg hover:bg-accent-cyan/10 transition-all">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => handleDelete(goal._id)} className="p-1.5 text-slate-500 hover:text-accent-rose rounded-lg hover:bg-accent-rose/10 transition-all">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Progress */}
                      <div className="mb-3">
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="text-slate-400">{goal.current.value} {goal.target.unit}</span>
                          <span className="text-white font-bold">{goal.progressPercent}%</span>
                        </div>
                        <div className="progress-bar">
                          <motion.div
                            className="progress-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${goal.progressPercent}%` }}
                            transition={{ duration: 1, delay: 0.2 }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-slate-600 mt-1">
                          <span>Target: {goal.target.value} {goal.target.unit}</span>
                          <span>{goal.current.value} / {goal.target.value}</span>
                        </div>
                      </div>

                      {/* Dates */}
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="flex items-center gap-1">
                          <Calendar size={11} />
                          {format(parseISO(goal.endDate), 'MMM d, yyyy')}
                        </span>
                        <span className={`flex items-center gap-1 ${goal.daysRemaining <= 7 ? 'text-accent-orange' : ''}`}>
                          <Clock size={11} />
                          {goal.isOverdue ? 'Overdue' : `${goal.daysRemaining}d left`}
                        </span>
                      </div>

                      {goal.notes && <p className="text-slate-600 text-xs mt-2 border-t border-white/5 pt-2">{goal.notes}</p>}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Completed Goals */}
          {completedGoals.length > 0 && (
            <div>
              <h2 className="text-white font-semibold mb-3 flex items-center gap-2">
                <Award size={16} className="text-accent-cyan" /> Completed Goals
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {completedGoals.map((goal) => (
                  <div key={goal._id} className="glass-card p-4 border-l-4 border-l-accent-cyan/40 opacity-70 hover:opacity-90 transition-opacity">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-semibold text-sm">{goal.title}</h3>
                        <p className="text-slate-500 text-xs mt-0.5">{goal.target.value} {goal.target.unit} · {goal.type.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-accent-cyan text-xl">🏆</span>
                        <button onClick={() => handleDelete(goal._id)} className="p-1.5 text-slate-600 hover:text-accent-rose rounded-lg transition-all">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add/Edit Goal Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && resetForm()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card border border-white/15 p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-white font-bold text-lg">{editing ? 'Edit Goal' : 'New Goal'}</h2>
                <button onClick={resetForm} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/10"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Goal Title *</label>
                  <input
                    type="text" placeholder="e.g. Lose 5kg by summer"
                    value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="input-dark" required
                  />
                </div>

                <div>
                  <label className="text-slate-300 text-sm font-medium mb-2 block">Goal Type *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {GOAL_TYPES.map((g) => (
                      <button
                        key={g.value} type="button"
                        onClick={() => handleTypeChange(g.value)}
                        className={`p-2.5 rounded-xl text-xs font-medium text-left border transition-all ${
                          form.type === g.value
                            ? 'bg-primary-500/20 border-primary-500/40 text-primary-300'
                            : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Target Value *</label>
                    <input
                      type="number" min="0" placeholder="e.g. 75"
                      value={form.target.value}
                      onChange={(e) => setForm({ ...form, target: { ...form.target, value: +e.target.value } })}
                      className="input-dark" required
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Unit</label>
                    <input
                      type="text" placeholder="kg, reps, km..."
                      value={form.target.unit}
                      onChange={(e) => setForm({ ...form, target: { ...form.target, unit: e.target.value } })}
                      className="input-dark"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Current Value</label>
                  <input
                    type="number" min="0" placeholder="Starting point"
                    value={form.current.value}
                    onChange={(e) => setForm({ ...form, current: { value: +e.target.value } })}
                    className="input-dark"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">Start Date</label>
                    <input type="date" value={form.startDate}
                      onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="input-dark" />
                  </div>
                  <div>
                    <label className="text-slate-300 text-sm font-medium mb-1.5 block">End Date *</label>
                    <input type="date" value={form.endDate}
                      onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="input-dark" required />
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Priority</label>
                  <div className="flex gap-2">
                    {['low', 'medium', 'high'].map((p) => (
                      <button
                        key={p} type="button"
                        onClick={() => setForm({ ...form, priority: p })}
                        className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-all border ${
                          form.priority === p
                            ? p === 'high' ? 'bg-accent-rose/20 border-accent-rose/40 text-accent-rose'
                              : p === 'medium' ? 'bg-accent-orange/20 border-accent-orange/40 text-accent-orange'
                              : 'bg-slate-500/20 border-slate-500/40 text-slate-300'
                            : 'bg-white/5 border-white/10 text-slate-500'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 text-sm font-medium mb-1.5 block">Notes</label>
                  <textarea
                    placeholder="Any additional context..."
                    value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    rows={2} className="input-dark resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={resetForm} className="btn-ghost flex-1">Cancel</button>
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 flex items-center justify-center gap-2">
                    {submitting ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check size={15} />}
                    {editing ? 'Update Goal' : 'Create Goal'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progress Update Modal */}
      <AnimatePresence>
        {progressModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={(e) => e.target === e.currentTarget && setProgressModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="glass-card border border-white/15 p-6 w-full max-w-sm"
            >
              <h2 className="text-white font-bold mb-1">Update Progress</h2>
              <p className="text-slate-400 text-sm mb-4">{progressModal.title}</p>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">
                Current Value ({progressModal.target.unit})
              </label>
              <input
                type="number" min="0"
                placeholder={`Current: ${progressModal.current.value}`}
                value={progressValue}
                onChange={(e) => setProgressValue(e.target.value)}
                className="input-dark mb-4" autoFocus
              />
              <div className="flex gap-3">
                <button onClick={() => setProgressModal(null)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={handleProgressUpdate} className="btn-primary flex-1">Update</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
