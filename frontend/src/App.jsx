import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';

import useAuthStore          from './store/authStore';
import { useSocket }         from './hooks/useSocket';
import DashboardLayout       from './components/layout/DashboardLayout';

import LoginPage             from './pages/LoginPage';
import RegisterPage          from './pages/RegisterPage';
import DashboardPage         from './pages/DashboardPage';
import WorkoutsPage          from './pages/WorkoutsPage';
import NutritionPage         from './pages/NutritionPage';
import GoalsPage             from './pages/GoalsPage';
import ProfilePage           from './pages/ProfilePage';
import AdminPage             from './pages/AdminPage';
import AISuggestionsPage     from './pages/AISuggestionsPage';
import BMICalculatorPage     from './pages/BMICalculatorPage';
import WaterTrackerPage      from './pages/WaterTrackerPage';
import ProgressPhotosPage    from './pages/ProgressPhotosPage';

// Route guards
const ProtectedRoute = ({ children, adminRequired = false }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (adminRequired && user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

const SocketInit = () => { useSocket(); return null; };

export default function App() {
  const { fetchMe, token, isAuthenticated } = useAuthStore();

  // Restore session on page load
  useEffect(() => { if (token) fetchMe(); }, []);

  return (
    <Router>
      {isAuthenticated && <SocketInit />}

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background:     'rgba(13, 17, 23, 0.96)',
            color:          '#f1f5f9',
            border:         '1px solid rgba(255,255,255,0.10)',
            backdropFilter: 'blur(12px)',
            borderRadius:   '12px',
            fontFamily:     'DM Sans, sans-serif',
            fontSize:       '14px',
            boxShadow:      '0 8px 32px rgba(0,0,0,0.4)',
          },
          success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#fff' } },
        }}
      />

      <AnimatePresence mode="wait">
        <Routes>
          {/* ── Public ── */}
          <Route path="/login"    element={<PublicRoute><LoginPage    /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

          {/* ── Protected with sidebar layout ── */}
          <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard"       element={<DashboardPage       />} />
            <Route path="workouts"        element={<WorkoutsPage        />} />
            <Route path="nutrition"       element={<NutritionPage       />} />
            <Route path="goals"          element={<GoalsPage            />} />
            <Route path="ai-coach"       element={<AISuggestionsPage   />} />
            <Route path="bmi"            element={<BMICalculatorPage   />} />
            <Route path="water"          element={<WaterTrackerPage    />} />
            <Route path="progress"       element={<ProgressPhotosPage  />} />
            <Route path="profile"        element={<ProfilePage         />} />
            <Route path="admin" element={
              <ProtectedRoute adminRequired>
                <AdminPage />
              </ProtectedRoute>
            } />
          </Route>

          {/* ── Catch-all ── */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AnimatePresence>
    </Router>
  );
}
