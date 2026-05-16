import { create } from 'zustand';

const useAppStore = create((set) => ({
  sidebarOpen: true,
  theme: 'dark',
  notifications: [],
  unreadCount: 0,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  toggleTheme: () => set((s) => {
    const newTheme = s.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
    return { theme: newTheme };
  }),

  addNotification: (notification) => set((s) => ({
    notifications: [{ id: Date.now(), read: false, timestamp: new Date(), ...notification }, ...s.notifications].slice(0, 50),
    unreadCount: s.unreadCount + 1,
  })),

  markAllRead: () => set((s) => ({
    notifications: s.notifications.map((n) => ({ ...n, read: true })),
    unreadCount: 0,
  })),

  clearNotifications: () => set({ notifications: [], unreadCount: 0 }),
}));

export default useAppStore;
