import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Dumbbell, Apple, Target, Brain, User, Shield,
  LogOut, Bell, Menu, X, ChevronRight, Zap, Sun, Moon,
  Droplets, Scale, Camera, Plus,
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useAppStore  from '../../store/appStore';

const NAV_ITEMS = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard',  color: 'text-primary-400'  },
  { to: '/workouts',  icon: Dumbbell,        label: 'Workouts',   color: 'text-accent-cyan'   },
  { to: '/nutrition', icon: Apple,           label: 'Nutrition',  color: 'text-accent-orange' },
  { to: '/goals',     icon: Target,          label: 'Goals',      color: 'text-accent-violet' },
  { to: '/ai-coach',  icon: Brain,           label: 'AI Coach',   color: 'text-accent-rose'   },
];

const TOOLS_NAV = [
  { to: '/bmi',      icon: Scale,   label: 'BMI Calc',    color: 'text-accent-cyan'   },
  { to: '/water',    icon: Droplets,label: 'Water',       color: 'text-accent-cyan'   },
  { to: '/progress', icon: Camera,  label: 'Progress',    color: 'text-accent-rose'   },
];

function NavItem({ to, icon: Icon, label, color }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
          isActive
            ? 'bg-primary-500/15 text-primary-400 border border-primary-500/20'
            : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={16} className={isActive ? 'text-primary-400' : `${color} opacity-60 group-hover:opacity-100`} />
          <span>{label}</span>
          {isActive && <div className="ml-auto w-1.5 h-1.5 bg-primary-400 rounded-full" />}
        </>
      )}
    </NavLink>
  );
}

export default function DashboardLayout() {
  const { user, logout, updateWater } = useAuthStore();
  const {
    sidebarOpen, toggleSidebar,
    theme, toggleTheme,
    unreadCount, notifications, markAllRead, clearNotifications,
  } = useAppStore();

  const [showNotif, setShowNotif] = useState(false);
  const [waterLoading, setWaterLoading] = useState(false);
  const navigate  = useNavigate();
  const location  = useLocation();

  const handleLogout = async () => { await logout(); navigate('/login'); };
  const handleWater  = async (ml) => {
    setWaterLoading(true);
    try { await updateWater(ml); } finally { setWaterLoading(false); }
  };

  const daily        = user?.waterIntake?.daily || 0;
  const goal         = user?.waterIntake?.goal  || 2000;
  const waterPct     = Math.min(100, Math.round((daily / goal) * 100));

  // Friendly page name from pathname
  const pageName = location.pathname.slice(1).replace(/-/g, ' ') || 'dashboard';

  return (
    <div className="flex h-screen bg-dark-900 overflow-hidden">

      {/* ═══════════════════ SIDEBAR ═══════════════════ */}
      <AnimatePresence mode="wait">
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -264, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -264, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 230 }}
            className="w-64 flex-shrink-0 bg-dark-800 border-r border-white/8 flex flex-col z-20 overflow-hidden"
          >
            {/* Logo */}
            <div className="p-5 border-b border-white/8 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-accent-cyan rounded-xl flex items-center justify-center shadow-lg shadow-primary-500/30">
                  <Zap size={17} className="text-white" />
                </div>
                <div>
                  <h1 className="text-white font-bold text-lg leading-none font-display">FitPulse</h1>
                  <p className="text-slate-500 text-xs mt-0.5">Smart Fitness</p>
                </div>
              </div>
            </div>

            {/* User */}
            <div className="p-3 border-b border-white/8 flex-shrink-0">
              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-white/5 transition-colors text-left"
              >
                <div className="relative flex-shrink-0">
                  {user?.avatar?.url ? (
                    <img src={user.avatar.url} alt="" className="w-10 h-10 rounded-full object-cover border-2 border-primary-500/40" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center text-white font-bold text-sm">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </div>
                  )}
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-primary-500 rounded-full border-2 border-dark-800" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-semibold truncate">{user?.name}</p>
                  <p className="text-slate-500 text-xs truncate capitalize">
                    {user?.profile?.goal?.replace(/_/g, ' ') || 'Set a goal →'}
                  </p>
                </div>
                <ChevronRight size={13} className="text-slate-600 flex-shrink-0" />
              </button>
            </div>

            {/* Scrollable nav */}
            <nav className="flex-1 p-3 overflow-y-auto scrollbar-hide space-y-0.5">
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-3 mb-2">Main</p>
              {NAV_ITEMS.map((item) => <NavItem key={item.to} {...item} />)}

              <div className="pt-3 pb-1">
                <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-3 mb-2">Tools</p>
              </div>
              {TOOLS_NAV.map((item) => <NavItem key={item.to} {...item} />)}

              {user?.role === 'admin' && (
                <>
                  <div className="pt-3 pb-1">
                    <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-3 mb-2">Admin</p>
                  </div>
                  <NavItem to="/admin" icon={Shield} label="Admin Panel" color="text-accent-violet" />
                </>
              )}

              <div className="pt-3 pb-1">
                <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-3 mb-2">Account</p>
              </div>
              <NavItem to="/profile" icon={User} label="Profile" color="text-slate-400" />
            </nav>

            {/* Water quick-tracker */}
            <div className="mx-3 mb-2 p-3 bg-accent-cyan/8 border border-accent-cyan/15 rounded-xl flex-shrink-0">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Droplets size={12} className="text-accent-cyan" />
                  <span className="text-accent-cyan text-xs font-semibold">Water</span>
                </div>
                <span className="text-white text-xs font-bold">{daily}ml</span>
              </div>
              <div className="h-1.5 bg-dark-600 rounded-full overflow-hidden mb-2">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-accent-cyan to-primary-500"
                  animate={{ width: `${waterPct}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <div className="flex gap-1">
                {[150, 250, 500].map((ml) => (
                  <button
                    key={ml}
                    onClick={() => handleWater(ml)}
                    disabled={waterLoading}
                    className="flex-1 py-1 text-xs bg-accent-cyan/15 hover:bg-accent-cyan/25 text-accent-cyan rounded-lg transition-all font-semibold"
                  >
                    +{ml}
                  </button>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-white/8 space-y-0.5 flex-shrink-0">
              <button
                onClick={toggleTheme}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-all w-full"
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all w-full"
              >
                <LogOut size={15} />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ═══════════════════ MAIN ═══════════════════ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Header */}
        <header className="h-14 border-b border-white/8 bg-dark-800/80 backdrop-blur-sm flex items-center px-4 gap-3 flex-shrink-0 z-10">
          <button
            onClick={toggleSidebar}
            className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all flex-shrink-0"
          >
            {sidebarOpen ? <X size={17} /> : <Menu size={17} />}
          </button>

          {/* Page breadcrumb */}
          <div className="hidden sm:flex items-center gap-1.5 text-sm flex-1">
            <span className="text-slate-600">FitPulse</span>
            <span className="text-slate-700">/</span>
            <span className="text-white font-medium capitalize">{pageName}</span>
          </div>
          <div className="flex-1 sm:hidden" />

          {/* Water indicator (header) */}
          <button
            onClick={() => navigate('/water')}
            className="hidden md:flex items-center gap-2 bg-accent-cyan/10 hover:bg-accent-cyan/20 border border-accent-cyan/20 rounded-xl px-3 py-1.5 transition-all"
          >
            <Droplets size={13} className="text-accent-cyan" />
            <span className="text-accent-cyan text-xs font-semibold">{daily}ml / {goal}ml</span>
            <span className="text-accent-cyan text-xs">({waterPct}%)</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => { setShowNotif(!showNotif); if (!showNotif) markAllRead(); }}
              className="relative p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            >
              <Bell size={17} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 px-0.5 bg-accent-rose rounded-full text-white text-xs flex items-center justify-center font-bold leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotif && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  className="absolute right-0 top-full mt-2 w-80 glass-card border border-white/12 overflow-hidden z-50 shadow-2xl"
                >
                  <div className="p-3.5 border-b border-white/8 flex items-center justify-between">
                    <h3 className="text-white font-semibold text-sm">Notifications</h3>
                    {notifications.length > 0 && (
                      <button
                        onClick={() => { clearNotifications(); setShowNotif(false); }}
                        className="text-slate-500 text-xs hover:text-slate-300 transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto scrollbar-hide">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell size={28} className="text-slate-700 mx-auto mb-2" />
                        <p className="text-slate-500 text-sm">All caught up!</p>
                      </div>
                    ) : (
                      notifications.slice(0, 15).map((n) => (
                        <div key={n.id} className="p-3 border-b border-white/5 hover:bg-white/5 transition-colors">
                          <p className="text-white text-sm font-medium">{n.title}</p>
                          <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="text-slate-600 text-xs mt-1">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Avatar */}
          <button
            onClick={() => navigate('/profile')}
            className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 hover:ring-2 hover:ring-primary-500/50 transition-all"
          >
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center text-white text-xs font-bold">
                {user?.name?.charAt(0)?.toUpperCase()}
              </div>
            )}
          </button>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-10"
          onClick={toggleSidebar}
        />
      )}
    </div>
  );
}
