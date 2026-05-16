import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  User, Mail, Lock, Camera, Save, Droplets, Plus, Minus,
  Scale, Ruler, Activity, Target, Star, Edit2,
} from 'lucide-react';
import { authAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const FITNESS_LEVELS = ['beginner', 'intermediate', 'advanced'];
const GOALS = [
  { value: 'weight_loss', label: '⚡ Weight Loss' },
  { value: 'muscle_gain', label: '💪 Muscle Gain' },
  { value: 'endurance', label: '🏃 Endurance' },
  { value: 'flexibility', label: '🧘 Flexibility' },
  { value: 'general_fitness', label: '🎯 General Fitness' },
];

export default function ProfilePage() {
  const { user, updateUser, updateWater } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef(null);

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    profile: {
      age: user?.profile?.age || '',
      gender: user?.profile?.gender || '',
      height: user?.profile?.height || '',
      weight: user?.profile?.weight || '',
      fitnessLevel: user?.profile?.fitnessLevel || 'beginner',
      goal: user?.profile?.goal || '',
    },
  });

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '', newPassword: '', confirmPassword: '',
  });

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await authAPI.updateProfile(profileForm);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    setSaving(true);
    try {
      await authAPI.updatePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
      toast.success('Password updated!');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const { data } = await authAPI.uploadAvatar(formData);
      updateUser({ avatar: data.avatar });
      toast.success('Avatar updated!');
    } catch (_) { toast.error('Upload failed'); }
    finally { setUploadingAvatar(false); }
  };

  const handleWaterUpdate = async (amount) => {
    await updateWater(amount);
  };

  const TABS = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'water', label: 'Water', icon: Droplets },
    { id: 'stats', label: 'Stats', icon: Activity },
  ];

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-white font-display">Profile Settings</h1>

      {/* Avatar section */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 flex items-center gap-5">
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gradient-to-br from-primary-500 to-accent-cyan flex items-center justify-center">
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-white text-3xl font-bold">{user?.name?.charAt(0)?.toUpperCase()}</span>
            )}
          </div>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploadingAvatar}
            className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary-500 hover:bg-primary-400 rounded-lg flex items-center justify-center text-white transition-all shadow-lg"
          >
            {uploadingAvatar ? <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Camera size={13} />}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
        </div>
        <div>
          <h2 className="text-white font-bold text-lg">{user?.name}</h2>
          <p className="text-slate-400 text-sm">{user?.email}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className={`badge text-xs ${user?.role === 'admin' ? 'bg-accent-violet/20 text-accent-violet' : 'bg-primary-500/20 text-primary-400'}`}>
              {user?.role}
            </span>
            {user?.bmi && (
              <span className="badge bg-white/10 text-slate-300 text-xs">BMI: {user.bmi} ({user.bmiCategory})</span>
            )}
          </div>
        </div>
      </motion.div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-dark-700/60 rounded-xl border border-white/8 overflow-x-auto scrollbar-hide">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
              activeTab === id ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/20' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <motion.form
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          onSubmit={handleProfileSave} className="glass-card p-6 space-y-4"
        >
          <h3 className="text-white font-semibold mb-2">Personal Information</h3>
          <div>
            <label className="text-slate-300 text-sm font-medium mb-1.5 block">Display Name</label>
            <input
              type="text" value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="input-dark"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">Age</label>
              <input type="number" min="13" max="120" placeholder="25"
                value={profileForm.profile.age}
                onChange={(e) => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, age: e.target.value } })}
                className="input-dark" />
            </div>
            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">Height (cm)</label>
              <input type="number" min="50" max="300" placeholder="175"
                value={profileForm.profile.height}
                onChange={(e) => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, height: e.target.value } })}
                className="input-dark" />
            </div>
            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">Weight (kg)</label>
              <input type="number" min="20" max="500" placeholder="70"
                value={profileForm.profile.weight}
                onChange={(e) => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, weight: e.target.value } })}
                className="input-dark" />
            </div>
          </div>
          <div>
            <label className="text-slate-300 text-sm font-medium mb-1.5 block">Gender</label>
            <select
              value={profileForm.profile.gender}
              onChange={(e) => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, gender: e.target.value } })}
              className="input-dark"
            >
              <option value="">Prefer not to say</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="text-slate-300 text-sm font-medium mb-2 block">Fitness Level</label>
            <div className="flex gap-2">
              {FITNESS_LEVELS.map((level) => (
                <button
                  key={level} type="button"
                  onClick={() => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, fitnessLevel: level } })}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold capitalize transition-all border ${
                    profileForm.profile.fitnessLevel === level
                      ? 'bg-primary-500/20 border-primary-500/40 text-primary-300'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-slate-300 text-sm font-medium mb-2 block">Primary Goal</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {GOALS.map((g) => (
                <button
                  key={g.value} type="button"
                  onClick={() => setProfileForm({ ...profileForm, profile: { ...profileForm.profile, goal: g.value } })}
                  className={`p-2.5 rounded-xl text-xs font-medium text-left border transition-all ${
                    profileForm.profile.goal === g.value
                      ? 'bg-primary-500/20 border-primary-500/40 text-primary-300'
                      : 'bg-white/5 border-white/10 text-slate-400 hover:border-white/20'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" disabled={saving} className="btn-primary flex items-center justify-center gap-2 w-full">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={15} />}
            Save Profile
          </button>
        </motion.form>
      )}

      {/* Security Tab */}
      {activeTab === 'security' && (
        <motion.form
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          onSubmit={handlePasswordSave} className="glass-card p-6 space-y-4"
        >
          <h3 className="text-white font-semibold mb-2">Change Password</h3>
          {[
            ['currentPassword', 'Current Password'],
            ['newPassword', 'New Password'],
            ['confirmPassword', 'Confirm New Password'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">{label}</label>
              <input
                type="password" placeholder="••••••••"
                value={passwordForm[key]}
                onChange={(e) => setPasswordForm({ ...passwordForm, [key]: e.target.value })}
                className="input-dark" required minLength={6}
              />
            </div>
          ))}
          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Lock size={15} />}
            Update Password
          </button>
        </motion.form>
      )}

      {/* Water Tab */}
      {activeTab === 'water' && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 space-y-5">
          <h3 className="text-white font-semibold">Water Intake Tracker</h3>
          <div className="flex justify-center">
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r="54" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
                <circle cx="64" cy="64" r="54" fill="none" stroke="#06b6d4" strokeWidth="12"
                  strokeDasharray={`${2 * Math.PI * 54}`}
                  strokeDashoffset={`${2 * Math.PI * 54 * (1 - Math.min(1, (user?.waterIntake?.daily || 0) / (user?.waterIntake?.goal || 2000)))}`}
                  strokeLinecap="round" className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <Droplets size={20} className="text-accent-cyan mb-1" />
                <span className="text-white font-bold text-lg">{user?.waterIntake?.daily || 0}</span>
                <span className="text-slate-500 text-xs">ml</span>
              </div>
            </div>
          </div>
          <p className="text-center text-slate-400 text-sm">
            Daily goal: <span className="text-white font-semibold">{user?.waterIntake?.goal || 2000} ml</span>
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[150, 250, 500].map((amount) => (
              <button
                key={amount}
                onClick={() => handleWaterUpdate(amount)}
                className="btn-ghost text-sm flex flex-col items-center gap-1 py-3"
              >
                <Plus size={14} className="text-accent-cyan" />
                <span>+{amount}ml</span>
              </button>
            ))}
          </div>
          <button
            onClick={() => handleWaterUpdate(-(user?.waterIntake?.daily || 0))}
            className="btn-danger w-full text-sm"
          >
            Reset Today's Water
          </button>
        </motion.div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
          <h3 className="text-white font-semibold mb-4">Lifetime Stats</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Total Workouts', value: user?.stats?.totalWorkouts || 0, icon: '💪' },
              { label: 'Calories Burned', value: `${(user?.stats?.totalCaloriesBurned || 0).toLocaleString()}`, icon: '🔥' },
              { label: 'Total Duration', value: `${Math.round((user?.stats?.totalDuration || 0) / 60)}h`, icon: '⏱️' },
              { label: 'Current Streak', value: `${user?.stats?.streak || 0} days`, icon: '⚡' },
              { label: 'BMI', value: user?.bmi || '—', icon: '📊' },
              { label: 'Category', value: user?.bmiCategory || '—', icon: '🎯' },
            ].map((s) => (
              <div key={s.label} className="p-4 bg-white/5 rounded-xl">
                <div className="text-2xl mb-1">{s.icon}</div>
                <p className="text-white font-bold text-lg">{s.value}</p>
                <p className="text-slate-500 text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
