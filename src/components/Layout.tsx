import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Grid3X3,
  LogOut,
  Menu,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const canViewAuditor = user?.role === 'auditor' || user?.role === 'admin';
  const canManageUsers = user?.role === 'admin';

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand" onClick={() => setMenuOpen(false)}>
            <span className="brand-icon" aria-hidden="true">
              <Warehouse size={18} />
            </span>
            <span>GridFlow WMS</span>
          </NavLink>

          <div className="user-controls">
            {user && (
              <div className="user-chip" data-testid="current-user-chip">
                <span>{user.username}</span>
                <span className={`role-pill ${user.role}`}>{user.role}</span>
              </div>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleLogout}
              data-testid="logout-button"
            >
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <nav
            className={`nav-links ${menuOpen ? 'open' : ''}`}
            aria-label="Main Navigation"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Grid3X3 size={16} aria-hidden="true" />
              <span>Warehouse Map</span>
            </NavLink>

            <NavLink
              to="/shuttle"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              <Bot size={16} aria-hidden="true" />
              <span>Shuttle Status</span>
            </NavLink>

            {canViewAuditor && (
              <NavLink
                to="/auditor"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <BarChart3 size={16} aria-hidden="true" />
                <span>Auditor Dashboard</span>
              </NavLink>
            )}

            {canManageUsers && (
              <NavLink
                to="/users"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
              >
                <Users size={16} aria-hidden="true" />
                <span>User Admin</span>
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
