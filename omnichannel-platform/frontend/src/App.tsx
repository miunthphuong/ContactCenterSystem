import { Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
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
import LoadingSpinner from './components/common/LoadingSpinner';
import { useAppSelector, useAppDispatch } from './hooks';
import { fetchCurrentUser } from './store/slices/authSlice';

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

export default function App() {
  const { accessToken } = useAppSelector((s) => s.auth);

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
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="conversations" element={<Conversations />} />
        <Route path="customers" element={<Customers />} />
        <Route path="customers/:id" element={<CustomerDetail />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="loyalty" element={<Loyalty />} />
        <Route path="knowledge" element={<Knowledge />} />
        <Route path="knowledge/data-sources" element={<DataSources />} />
        <Route path="reports" element={<Reports />} />
        <Route path="reports/analyses" element={<AIAnalyses />} />
        <Route path="reports/analyses/:id" element={<AIAnalysisDetail />} />
        <Route path="settings" element={<Settings />} />
        <Route path="system-health" element={<SystemHealth />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>

      <Route path="*" element={<Navigate to={accessToken ? '/dashboard' : '/login'} replace />} />
    </Routes>
  );
}
