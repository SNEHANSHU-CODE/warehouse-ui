import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types/warehouse';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="card" style={{ margin: '2rem auto', maxWidth: 420, textAlign: 'center' }}>
        Verifying session...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="card" data-testid="access-denied-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#991b1b' }}>
          <ShieldAlert size={22} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Access Restricted</h2>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.6rem' }}>
          Your current role (<strong>{user.role}</strong>) does not have permission to view this page.
        </p>
        <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none' }}>
          Return to Warehouse Map
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
