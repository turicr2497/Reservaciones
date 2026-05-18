import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import AdminWhatsApp from './pages/admin/AdminWhatsApp';
import AdminConversations from './pages/admin/AdminConversations';

// Auth
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

// Super Admin
import SuperAdminLayout from './components/superadmin/SuperAdminLayout';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';

// Admin
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminPlans from './pages/admin/AdminPlans';
import AdminSchedules from './pages/admin/AdminSchedules';
import AdminReservations from './pages/admin/AdminReservations';
import AdminEmailTemplates from './pages/admin/AdminEmailTemplates';
import AdminSettings from './pages/admin/AdminSettings';

// User
import UserLayout from './components/user/UserLayout';
import UserDashboard from './pages/user/UserDashboard';
import UserReservations from './pages/user/UserReservations';
import UserCalendar from './pages/user/UserCalendar';

const ProtectedRoute = ({ children, adminOnly = false, superAdminOnly = false }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (superAdminOnly && user?.role !== 'SUPERADMIN') return <Navigate to="/login" replace />;
  if (adminOnly && user?.role !== 'ADMIN' && user?.role !== 'SUPERADMIN') return <Navigate to="/dashboard" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, user } = useAuthStore();
  if (isAuthenticated) {
    if (user?.role === 'SUPERADMIN') return <Navigate to="/super-admin" replace />;
    if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a28',
            color: '#fff',
            border: '1px solid #252535',
            borderRadius: '10px',
            fontFamily: 'Barlow Condensed, sans-serif',
          },
          success: { iconTheme: { primary: '#FF2D4B', secondary: '#fff' } },
        }}
      />
      <Routes>
        {/* Rutas por slug de negocio */}
        <Route path="/:slug/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/:slug/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Rutas genéricas */}
        <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Super Admin */}
        <Route path="/super-admin" element={<ProtectedRoute superAdminOnly><SuperAdminLayout /></ProtectedRoute>}>
          <Route index element={<SuperAdminDashboard />} />
        </Route>

        {/* Admin */}
        <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="schedules" element={<AdminSchedules />} />
          <Route path="reservations" element={<AdminReservations />} />
          <Route path="email-templates" element={<AdminEmailTemplates />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="whatsapp" element={<AdminWhatsApp />} />
          <Route path="whatsapp/conversations" element={<AdminConversations />} />
        </Route>

        {/* User */}
        <Route path="/dashboard" element={<ProtectedRoute><UserLayout /></ProtectedRoute>}>
          <Route index element={<UserDashboard />} />
          <Route path="reservations" element={<UserReservations />} />
          <Route path="calendar" element={<UserCalendar />} />
        </Route>

        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
