import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = rawApiUrl
  ? (rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`)
  : '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fitpulse_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('fitpulse_token');
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register:       (data)     => api.post('/auth/register', data),
  login:          (data)     => api.post('/auth/login', data),
  logout:         ()         => api.post('/auth/logout'),
  getMe:          ()         => api.get('/auth/me'),
  updateProfile:  (data)     => api.put('/auth/update-profile', data),
  updatePassword: (data)     => api.put('/auth/update-password', data),
  uploadAvatar:   (form)     => api.post('/auth/upload-avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  updateWater:    (amount)   => api.post('/auth/water', { amount }),
};

export const workoutAPI = {
  getAll:         (params)   => api.get('/workouts', { params }),
  getOne:         (id)       => api.get(`/workouts/${id}`),
  create:         (data)     => api.post('/workouts', data),
  update:         (id, data) => api.put(`/workouts/${id}`, data),
  delete:         (id)       => api.delete(`/workouts/${id}`),
  toggleFavorite: (id)       => api.patch(`/workouts/${id}/favorite`),
  getStats:       (params)   => api.get('/workouts/stats', { params }),
};

export const nutritionAPI = {
  getToday:     (date)                    => api.get('/nutrition', { params: { date } }),
  getHistory:   (days)                    => api.get('/nutrition/history', { params: { days } }),
  getAnalytics: (days)                    => api.get('/nutrition/analytics', { params: { days } }),
  addMeal:      (data)                    => api.post('/nutrition/meal', data),
  deleteMeal:   (logId, mealType, itemId) => api.delete(`/nutrition/meal/${logId}/${mealType}/${itemId}`),
};

export const goalAPI = {
  getAll:         ()           => api.get('/goals'),
  create:         (data)       => api.post('/goals', data),
  update:         (id, data)   => api.put(`/goals/${id}`, data),
  delete:         (id)         => api.delete(`/goals/${id}`),
  updateProgress: (id, value)  => api.patch(`/goals/${id}/progress`, { value }),
};

export const dashboardAPI = {
  get: () => api.get('/dashboard'),
};

export const aiAPI = {
  getWorkoutSuggestions: ()                        => api.get('/ai/suggestions/workouts'),
  getDietTips:           ()                        => api.get('/ai/suggestions/diet'),
  calculateFood:         (name, amount, unit)      => api.post('/ai/nutrition/calculate', { name, amount, unit }),
  calculateMeal:         (items)                   => api.post('/ai/nutrition/calculate-bulk', { items }),
  searchFood:            (q, limit = 8)            => api.get('/ai/nutrition/search', { params: { q, limit } }),
  getNutritionProfile:   ()                        => api.get('/ai/nutrition/profile'),
  calculateBMI:          (data)                    => api.post('/ai/bmi', data),
};

export const adminAPI = {
  getStats:      ()       => api.get('/admin/stats'),
  getUsers:      (params) => api.get('/admin/users', { params }),
  toggleUser:    (id)     => api.patch(`/admin/users/${id}/toggle`),
  deleteUser:    (id)     => api.delete(`/admin/users/${id}`),
  deleteWorkout: (id)     => api.delete(`/admin/workouts/${id}`),
};

export default api;
