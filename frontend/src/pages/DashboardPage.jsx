import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { Flame, Dumbbell, Clock, Target, TrendingUp, Droplets, Plus, ChevronRight, Apple } from 'lucide-react';
import { dashboardAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import { format, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';

const PIE_COLORS = ['#22c55e', '#06b6d4', '#8b5cf6', '#f97316', '#f43f5e', '#eab308'];

const StatCard = ({ icon: Icon, label, value, sub, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="stat-card group"
  >
    <div className="flex items-start justify-between mb-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={18} className="text-white" />
      </div>
      <TrendingUp size={14} className="text-primary-500 opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
    <p className="text-2xl font-bold text-white font-display">{value ?? '—'}</p>
    <p className="text-slate-400 text-sm mt-0.5">{label}</p>
    {sub && <p className="text-slate-600 text-xs mt-1">{sub}</p>}
  </motion.div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card border border-white/15 p-3 text-sm">
        <p className="text-slate-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-semibold">{p.name}: {p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardAPI.get()
      .then((res) => setData(res.data.dashboard))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 glass-card shimmer rounded-2xl" />
        ))}
      </div>
    );
  }

  const { overview, today, week, goals, recentWorkouts, charts } = data || {};

  // Prepare chart data
  const weeklyData = charts?.weekly?.map((d) => ({
    day: format(parseISO(d._id), 'EEE'),
    calories: d.calories,
    duration: d.duration,
    workouts: d.count,
  })) || [];

  // Water progress %
  const waterPercent = user?.waterIntake
    ? Math.min(100, Math.round((user.waterIntake.daily / user.waterIntake.goal) * 100))
    : 0;

  // Net calories
  const netCalories = (today?.calorieConsumed || 0) - (today?.calorieBurned || 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-2xl font-bold text-white font-display">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-slate-400 text-sm mt-1">Here's your fitness overview for today</p>
      </motion.div>

      {/* Today's quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Flame} label="Calories Burned" value={`${today?.calorieBurned || 0}`} sub="today" color="bg-gradient-to-br from-accent-orange to-accent-rose" delay={0.05} />
        <StatCard icon={Apple} label="Calories Consumed" value={`${today?.calorieConsumed || 0}`} sub="today" color="bg-gradient-to-br from-primary-500 to-accent-cyan" delay={0.1} />
        <StatCard icon={Dumbbell} label="Workouts" value={overview?.totalWorkouts || 0} sub="all time" color="bg-gradient-to-br from-accent-violet to-accent-cyan" delay={0.15} />
        <StatCard icon={Clock} label="Total Time" value={`${Math.round((overview?.totalDuration || 0) / 60)}h`} sub="trained" color="bg-gradient-to-br from-accent-cyan to-primary-500" delay={0.2} />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="lg:col-span-2 glass-card p-5"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-white font-bold">Weekly Activity</h2>
              <p className="text-slate-500 text-xs mt-0.5">Calories burned per day</p>
            </div>
            <span className="badge bg-primary-500/20 text-primary-400">This Week</span>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="calGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="calories" stroke="#22c55e" fill="url(#calGradient)" strokeWidth={2} name="Calories" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Right panel */}
        <div className="space-y-4">
          {/* Water intake */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Droplets size={16} className="text-accent-cyan" />
                <span className="text-white font-semibold text-sm">Water Intake</span>
              </div>
              <span className="text-accent-cyan text-xs font-bold">{waterPercent}%</span>
            </div>
            <div className="progress-bar mb-2">
              <motion.div
                className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg, #06b6d4, #22c55e)' }}
                initial={{ width: 0 }}
                animate={{ width: `${waterPercent}%` }}
                transition={{ delay: 0.5, duration: 1 }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>{user?.waterIntake?.daily || 0} ml</span>
              <span>Goal: {user?.waterIntake?.goal || 2000} ml</span>
            </div>
          </motion.div>

          {/* BMI */}
          {user?.bmi && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.35 }} className="glass-card p-5">
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-2">BMI</p>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold text-white font-display">{user.bmi}</span>
                <span className={`text-sm font-semibold mb-1 ${
                  user.bmiCategory === 'Normal' ? 'text-primary-400' :
                  user.bmiCategory === 'Underweight' ? 'text-accent-cyan' : 'text-accent-orange'
                }`}>{user.bmiCategory}</span>
              </div>
            </motion.div>
          )}

          {/* Workout type breakdown */}
          {charts?.typeBreakdown?.length > 0 && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }} className="glass-card p-5">
              <p className="text-white font-semibold text-sm mb-3">Workout Types</p>
              <ResponsiveContainer width="100%" height={130}>
                <PieChart>
                  <Pie data={charts.typeBreakdown} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={50} paddingAngle={2}>
                    {charts.typeBreakdown.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, name) => [v, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-1 mt-2">
                {charts.typeBreakdown.slice(0, 4).map((t, i) => (
                  <span key={t.type} className="text-xs px-2 py-0.5 rounded-full" style={{ background: PIE_COLORS[i] + '30', color: PIE_COLORS[i] }}>
                    {t.type}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Goals & Recent workouts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Goals */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }} className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-bold">Active Goals</h2>
            <Link to="/goals" className="text-primary-400 text-xs hover:text-primary-300 flex items-center gap-1">
              View all <ChevronRight size={12} />
            </Link>
          </div>
          {goals?.length ? (
            <div className="space-y-3">
              {goals.map((goal) => (
                <div key={goal._id} className="p-3 bg-white/5 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-white text-sm font-medium">{goal.title}</span>
                    <span className="text-primary-400 text-xs font-bold">{goal.progressPercent}%</span>
                  </div>
                  <div className="progress-bar">
                    <motion.div
                      className="progress-fill"
                      initial={{ width: 0 }}
                      animate={{ width: `${goal.progressPercent}%` }}
                      transition={{ duration: 1, delay: 0.6 }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-slate-500 mt-1.5">
                    <span>{goal.current.value} {goal.target.unit}</span>
                    <span>Goal: {goal.target.value} {goal.target.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Target size={32} className="text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No active goals</p>
              <Link to="/goals" className="text-primary-400 text-xs mt-1 inline-block hover:underline">Set a goal →</Link>
            </div>
          )}
        </motion.div>

        {/* Recent Workouts */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-bold">Recent Workouts</h2>
            <Link to="/workouts" className="text-primary-400 text-xs hover:text-primary-300 flex items-center gap-1">
              View all <ChevronRight size={12} />
            </Link>
          </div>
          {recentWorkouts?.length ? (
            <div className="space-y-2">
              {recentWorkouts.map((w) => (
                <div key={w._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/8 transition-colors">
                  <div className="w-9 h-9 bg-primary-500/20 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Dumbbell size={15} className="text-primary-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{w.title}</p>
                    <p className="text-slate-500 text-xs">{w.type} · {w.duration} min</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-accent-orange text-sm font-semibold">{w.caloriesBurned} cal</p>
                    <p className="text-slate-600 text-xs">{format(new Date(w.date), 'MMM d')}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Dumbbell size={32} className="text-slate-600 mx-auto mb-2" />
              <p className="text-slate-500 text-sm">No workouts yet</p>
              <Link to="/workouts" className="text-primary-400 text-xs mt-1 inline-block hover:underline">Log your first workout →</Link>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
