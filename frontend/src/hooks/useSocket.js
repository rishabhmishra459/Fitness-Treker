import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import useAppStore from '../store/appStore';

let socket = null;

export const useSocket = () => {
  const { token, isAuthenticated } = useAuthStore();
  const { addNotification } = useAppStore();
  const initialized = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || initialized.current) return;

    // Connect to socket
    const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
    const socketUrl = rawApiUrl ? rawApiUrl.replace(/\/api$/, '') : '/';

    socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
    });

    initialized.current = true;

    socket.on('connect', () => {
      console.log('🔌 Socket connected');
    });

    socket.on('connected', (data) => {
      console.log(data.message);
    });

    // Real-time workout events
    socket.on('workoutAdded', (data) => {
      toast.success(data.message, { icon: '💪', duration: 4000 });
      addNotification({ type: 'workout', title: 'Workout Logged', message: data.message });
    });

    // Goal milestones
    socket.on('milestoneAchieved', (data) => {
      toast.success(data.message, { icon: '🏆', duration: 5000 });
      addNotification({ type: 'milestone', title: 'Milestone Reached!', message: data.message });
    });

    socket.on('goalCreated', (data) => {
      addNotification({ type: 'goal', title: 'Goal Set', message: data.message });
    });

    socket.on('goalAchieved', (data) => {
      toast.success(data.message, { icon: '🎯', duration: 5000 });
      addNotification({ type: 'achievement', title: 'Goal Achieved!', message: data.message });
    });

    // Reminders
    socket.on('dailyReminder', (data) => {
      toast(data.message, { icon: '⏰', duration: 6000 });
      addNotification({ type: 'reminder', title: 'Daily Reminder', message: data.message });
    });

    socket.on('reminder', (data) => {
      toast(data.message, { icon: '🔔', duration: 5000 });
      addNotification({ type: 'reminder', title: 'Reminder', message: data.message });
    });

    // Admin announcements
    socket.on('announcement', (data) => {
      toast(data.message || 'New announcement from admin', { icon: '📢', duration: 8000 });
      addNotification({ type: 'admin', title: 'Announcement', message: data.message });
    });

    socket.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
    });

    return () => {
      socket?.disconnect();
      initialized.current = false;
    };
  }, [isAuthenticated, token]);

  return socket;
};

export const getSocket = () => socket;
