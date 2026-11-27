import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { AuditorDashboardPage } from './pages/AuditorDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ShuttleStatusPage } from './pages/ShuttleStatusPage';
import { UserAdminPage } from './pages/UserAdminPage';
import { WarehouseMapPage } from './pages/WarehouseMapPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<WarehouseMapPage />} />
            <Route path="/shuttle" element={<ShuttleStatusPage />} />
            <Route
              path="/auditor"
              element={
                <ProtectedRoute allowedRoles={['auditor', 'admin']}>
                  <AuditorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UserAdminPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
