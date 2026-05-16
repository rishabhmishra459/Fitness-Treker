import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, Dumbbell, Target, TrendingUp, Search, Trash2, UserX, UserCheck, Shield, BarChart2 } from 'lucide-react';
import { adminAPI } from '../services/api';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line,
} from 'recharts';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [usersPage, setUsersPage] = useState({ page: 1, pages: 1, total: 0 });

  const fetchStats = async () => {
    try {
      const { data } = await adminAPI.getStats();
      setStats(data);
    } catch (_) { toast.error('Failed to load stats'); }
  };

  const fetchUsers = async (page = 1) => {
    try {
      const { data } = await adminAPI.getUsers({ page, limit: 10, search });
      setUsers(data.users);
      setUsersPage({ page, pages: data.pages, total: data.total });
    } catch (_) { toast.error('Failed to load users'); }
  };

  useEffect(() => {
    Promise.all([fetchStats(), fetchUsers()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (activeTab === 'users') fetchUsers(1);
  }, [search, activeTab]);

  const handleToggleUser = async (id) => {
    try {
      const { data } = await adminAPI.toggleUser(id);
      setUsers((prev) => prev.map((u) => u._id === id ? { ...u, isActive: data.isActive } : u));
      toast.success(data.message);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user and ALL their data? This cannot be undone.')) return;
    try {
      await adminAPI.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success('User deleted');
    } catch (_) { toast.error('Delete failed'); }
  };

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart2 },
    { id: 'users', label: 'Users', icon: Users },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-32 glass-card shimmer rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-accent-violet/20 rounded-xl flex items-center justify-center">
          <Shield size={18} className="text-accent-violet" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white font-display">Admin Panel</h1>
          <p className="text-slate-400 text-sm">Manage users and view platform statistics</p>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Users', value: stats?.stats?.totalUsers || 0, icon: Users, color: 'from-accent-violet to-accent-cyan' },
          { label: 'Active Users', value: stats?.stats?.activeUsers || 0, icon: UserCheck, color: 'from-primary-500 to-accent-cyan' },
          { label: 'Total Workouts', value: stats?.stats?.totalWorkouts || 0, icon: Dumbbell, color: 'from-accent-orange to-accent-rose' },
          { label: 'Active Goals', value: stats?.stats?.totalGoals || 0, icon: Target, color: 'from-accent-cyan to-accent-violet' },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="stat-card"
          >
            <div className={`w-9 h-9 bg-gradient-to-br ${s.color} rounded-lg flex items-center justify-center mb-3`}>
              <s.icon size={16} className="text-white" />
            </div>
            <p className="text-2xl font-bold text-white">{s.value.toLocaleString()}</p>
            <p className="text-slate-400 text-sm mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-dark-700/60 rounded-xl border border-white/8 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id ? 'bg-primary-500 text-white shadow-lg' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* User growth */}
          {stats?.userGrowth?.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
              <h3 className="text-white font-semibold mb-4">User Growth (Monthly)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={stats.userGrowth.map((d) => ({ month: d._id, users: d.count }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: 'rgba(13,17,23,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }} />
                  <Line type="monotone" dataKey="users" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e', r: 3 }} name="Users" />
                </LineChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Workout types */}
          {stats?.workoutsByType?.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-card p-5">
              <h3 className="text-white font-semibold mb-4">Workouts by Type</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={stats.workoutsByType.slice(0, 6)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="_id" type="category" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={65} />
                  <Tooltip contentStyle={{ background: 'rgba(13,17,23,0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }} />
                  <Bar dataKey="count" fill="#22c55e" radius={[0, 4, 4, 0]} name="Count" />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Recent users */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-5 lg:col-span-2">
            <h3 className="text-white font-semibold mb-4">Recent Signups</h3>
            <div className="space-y-2">
              {stats?.recentUsers?.map((u) => (
                <div key={u._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-cyan rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {u.name?.charAt(0)?.toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium">{u.name}</p>
                    <p className="text-slate-500 text-xs">{u.email}</p>
                  </div>
                  <span className={`badge text-xs ${u.role === 'admin' ? 'bg-accent-violet/20 text-accent-violet' : 'bg-primary-500/20 text-primary-400'}`}>
                    {u.role}
                  </span>
                  <span className={`badge text-xs ${u.isActive ? 'bg-primary-500/20 text-primary-400' : 'bg-accent-rose/20 text-accent-rose'}`}>
                    {u.isActive ? 'active' : 'inactive'}
                  </span>
                  <span className="text-slate-600 text-xs">{format(new Date(u.createdAt), 'MMM d')}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Users Tab */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text" placeholder="Search users..."
              value={search} onChange={(e) => setSearch(e.target.value)}
              className="input-dark pl-9 py-2 text-sm"
            />
          </div>

          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/8">
                    <th className="text-left text-slate-500 font-semibold text-xs uppercase tracking-wider px-4 py-3">User</th>
                    <th className="text-left text-slate-500 font-semibold text-xs uppercase tracking-wider px-4 py-3">Role</th>
                    <th className="text-left text-slate-500 font-semibold text-xs uppercase tracking-wider px-4 py-3">Status</th>
                    <th className="text-left text-slate-500 font-semibold text-xs uppercase tracking-wider px-4 py-3">Joined</th>
                    <th className="text-right text-slate-500 font-semibold text-xs uppercase tracking-wider px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => (
                    <tr key={u._id} className="hover:bg-white/5 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gradient-to-br from-primary-500/80 to-accent-cyan/80 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {u.name?.charAt(0)?.toUpperCase()}
                          </div>
                          <div>
                            <p className="text-white font-medium">{u.name}</p>
                            <p className="text-slate-500 text-xs">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge text-xs ${u.role === 'admin' ? 'bg-accent-violet/20 text-accent-violet' : 'bg-white/10 text-slate-400'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge text-xs ${u.isActive ? 'bg-primary-500/20 text-primary-400' : 'bg-accent-rose/20 text-accent-rose'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          {u.role !== 'admin' && (
                            <>
                              <button
                                onClick={() => handleToggleUser(u._id)}
                                className={`p-1.5 rounded-lg transition-all ${
                                  u.isActive
                                    ? 'text-slate-500 hover:text-accent-orange hover:bg-accent-orange/10'
                                    : 'text-slate-500 hover:text-primary-400 hover:bg-primary-400/10'
                                }`}
                                title={u.isActive ? 'Deactivate' : 'Activate'}
                              >
                                {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u._id)}
                                className="p-1.5 text-slate-500 hover:text-accent-rose hover:bg-accent-rose/10 rounded-lg transition-all"
                                title="Delete user"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {usersPage.pages > 1 && (
              <div className="flex justify-center gap-2 p-4 border-t border-white/8">
                {[...Array(usersPage.pages)].map((_, i) => (
                  <button
                    key={i}
                    onClick={() => fetchUsers(i + 1)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                      usersPage.page === i + 1 ? 'bg-primary-500 text-white' : 'bg-white/5 text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
