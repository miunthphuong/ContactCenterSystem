import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import MainLayout from './layouts/MainLayout';
import Login from './pages/Auth/Login';
import Dashboard from './pages/Dashboard';
import Conversations from './pages/Conversations';
import Customers from './pages/Customers';
import CustomerDetail from './pages/Customers/CustomerDetail';
import Tickets from './pages/Tickets';
import TicketDetail from './pages/Tickets/TicketDetail';
import Campaigns from './pages/Campaigns';
import Loyalty from './pages/Loyalty';
import Knowledge from './pages/Knowledge';
import DataSources from './pages/Knowledge/DataSources';
import Reports from './pages/Reports';
import AIAnalyses from './pages/Reports/AIAnalyses';
import AIAnalysisDetail from './pages/Reports/AIAnalysisDetail';
import Settings from './pages/Settings';
import SystemHealth from './pages/SystemHealth';
import RoleManagement from './pages/Admin/RoleManagement';
import UserManagement from './pages/Admin/UserManagement';
import DataManagement from './pages/Admin/DataManagement';
import Profile from './pages/Profile';
import LoadingSpinner from './components/common/LoadingSpinner';
import { useAppSelector, useAppDispatch } from './hooks';
import { fetchCurrentUser } from './store/slices/authSlice';
import { authApi } from './services/api';
import { cachePermissionMatrixFromApi, cacheUserPageAccessFromApi, canAccessFeature, FeatureKey } from './utils/rbac';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { accessToken, user, loading } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (accessToken && !user) {
      dispatch(fetchCurrentUser());
    }
  }, [accessToken, user, dispatch]);

  if (!accessToken) return <Navigate to="/login" replace />;
  if (accessToken && !user && loading) return <LoadingSpinner fullPage />;

  return <>{children}</>;
}

function FeatureRoute({
  feature,
  permissionsReady,
  children,
}: {
  feature: FeatureKey;
  permissionsReady: boolean;
  children: React.ReactNode;
}) {
  const user = useAppSelector((s) => s.auth.user);
  if (!user || !permissionsReady) {
    return <LoadingSpinner fullPage />;
  }
  if (!canAccessFeature(user, feature)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const { accessToken } = useAppSelector((s) => s.auth);
  const user = useAppSelector((s) => s.auth.user);
  const [permissionsReady, setPermissionsReady] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setPermissionsReady(false);
      return;
    }

    let mounted = true;
    authApi.getRolePermissions()
      .then((response) => {
        cachePermissionMatrixFromApi(response.data?.data || []);
      })
      .catch(() => {
        // Keep default matrix when API is not available.
      })
      .finally(() => {
        if (mounted) setPermissionsReady(true);
      });

    return () => {
      mounted = false;
    };
  }, [accessToken]);

  // Load current user's individual page access override when user is known
  useEffect(() => {
    if (!user?.id) return;
    authApi.getUserPageAccess(user.id)
      .then((response) => {
        const dto = response.data?.data;
        if (dto) cacheUserPageAccessFromApi(user.id, dto);
      })
      .catch(() => {
        // Silently ignore — role-based access remains the fallback
      });
  }, [user?.id]);

  return (
    <Routes>
      <Route
        path="/login"
        element={accessToken ? <Navigate to="/dashboard" replace /> : <Login />}
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<FeatureRoute feature="dashboard" permissionsReady={permissionsReady}><Dashboard /></FeatureRoute>} />
        <Route path="conversations" element={<FeatureRoute feature="conversations" permissionsReady={permissionsReady}><Conversations /></FeatureRoute>} />
        <Route path="customers" element={<FeatureRoute feature="customers" permissionsReady={permissionsReady}><Customers /></FeatureRoute>} />
        <Route path="customers/:id" element={<FeatureRoute feature="customers" permissionsReady={permissionsReady}><CustomerDetail /></FeatureRoute>} />
        <Route path="tickets" element={<FeatureRoute feature="tickets" permissionsReady={permissionsReady}><Tickets /></FeatureRoute>} />
        <Route path="tickets/:id" element={<FeatureRoute feature="tickets" permissionsReady={permissionsReady}><TicketDetail /></FeatureRoute>} />
        <Route path="campaigns" element={<FeatureRoute feature="campaigns" permissionsReady={permissionsReady}><Campaigns /></FeatureRoute>} />
        <Route path="loyalty" element={<FeatureRoute feature="loyalty" permissionsReady={permissionsReady}><Loyalty /></FeatureRoute>} />
        <Route path="knowledge" element={<FeatureRoute feature="knowledge" permissionsReady={permissionsReady}><Knowledge /></FeatureRoute>} />
        <Route path="knowledge/data-sources" element={<FeatureRoute feature="chatbotData" permissionsReady={permissionsReady}><DataSources /></FeatureRoute>} />
        <Route path="reports" element={<FeatureRoute feature="reports" permissionsReady={permissionsReady}><Reports /></FeatureRoute>} />
        <Route path="reports/analyses" element={<FeatureRoute feature="aiAnalyses" permissionsReady={permissionsReady}><AIAnalyses /></FeatureRoute>} />
        <Route path="reports/analyses/:id" element={<FeatureRoute feature="aiAnalyses" permissionsReady={permissionsReady}><AIAnalysisDetail /></FeatureRoute>} />
        <Route path="settings" element={<FeatureRoute feature="settings" permissionsReady={permissionsReady}><Settings /></FeatureRoute>} />
        <Route path="system-health" element={<FeatureRoute feature="systemHealth" permissionsReady={permissionsReady}><SystemHealth /></FeatureRoute>} />
        <Route path="admin/roles" element={<FeatureRoute feature="roleManagement" permissionsReady={permissionsReady}><RoleManagement /></FeatureRoute>} />
        <Route path="admin/users" element={<FeatureRoute feature="userManagement" permissionsReady={permissionsReady}><UserManagement /></FeatureRoute>} />
        <Route path="admin/data" element={<FeatureRoute feature="dataManagement" permissionsReady={permissionsReady}><DataManagement /></FeatureRoute>} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>

      <Route path="*" element={<Navigate to={accessToken ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
