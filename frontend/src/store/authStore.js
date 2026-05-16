import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      // ── Actions ──────────────────────────────────────────────────────────────
      login: async (credentials) => {
        set({ isLoading: true });
        try {
          const { data } = await authAPI.login(credentials);
          localStorage.setItem('fitpulse_token', data.token);
          set({ user: data.user, token: data.token, isAuthenticated: true, isLoading: false });
          toast.success(`Welcome back, ${data.user.name}! 💪`);
          return { success: true };
        } catch (error) {
          set({ isLoading: false });
          const message = error.response?.data?.message || 'Login failed';
          toast.error(message);
          return { success: false, message };
        }
      },

      register: async (userData) => {
        set({ isLoading: true });
        try {
          const { data } = await authAPI.register(userData);
          localStorage.setItem('fitpulse_token', data.token);
          set({ user: data.user, token: data.token, isAuthenticated: true, isLoading: false });
          toast.success(`Welcome to FitPulse, ${data.user.name}! 🎉`);
          return { success: true };
        } catch (error) {
          set({ isLoading: false });
          const message = error.response?.data?.message || 'Registration failed';
          toast.error(message);
          return { success: false, message };
        }
      },

      logout: async () => {
        try {
          await authAPI.logout();
        } catch (_) {}
        localStorage.removeItem('fitpulse_token');
        set({ user: null, token: null, isAuthenticated: false });
        toast.success('Logged out successfully');
      },

      fetchMe: async () => {
        set({ isLoading: true });
        try {
          const { data } = await authAPI.getMe();
          set({ user: data.user, isAuthenticated: true, isLoading: false });
        } catch (_) {
          set({ user: null, token: null, isAuthenticated: false, isLoading: false });
          localStorage.removeItem('fitpulse_token');
        }
      },

      updateUser: (userData) => {
        set((state) => ({ user: { ...state.user, ...userData } }));
      },

      updateWater: async (amount) => {
        try {
          const { data } = await authAPI.updateWater(amount);
          set((state) => ({
            user: { ...state.user, waterIntake: data.waterIntake },
          }));
        } catch (error) {
          toast.error('Failed to update water intake');
        }
      },
    }),
    {
      name: 'fitpulse-auth',
      partialize: (state) => ({ token: state.token }),
    }
  )
);

export default useAuthStore;
