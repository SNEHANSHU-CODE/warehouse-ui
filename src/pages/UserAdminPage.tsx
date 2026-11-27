import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Trash2, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { User, UserRole } from '../types/warehouse';

export function UserAdminPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Create user modal state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('technician');
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Reset password modal state
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const list = await api.listUsers();
      setUsers(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to fetch users.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setIsCreating(true);
    try {
      const created = await api.createUser({
        username: newUsername.trim(),
        password: newPassword,
        role: newRole,
        first_name: newFirstName.trim(),
        last_name: newLastName.trim(),
        email: newEmail.trim(),
        is_active: true,
      });
      setUsers((prev) => [...prev, created].sort((a, b) => a.username.localeCompare(b.username)));
      setIsCreateOpen(false);
      setNewUsername('');
      setNewPassword('');
      setNewRole('technician');
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
      setFeedback({
        type: 'success',
        text: `Created user ${created.username} with role ${created.role}.`,
      });
    } catch (err) {
      setCreateError(err instanceof ApiError ? err.message : 'Failed to create user.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleRoleChange = async (target: User, role: UserRole) => {
    try {
      const updated = await api.updateUser(target.id, { role });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      setFeedback({
        type: 'success',
        text: `Updated ${target.username} role to ${role}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update role.',
      });
    }
  };

  const handleToggleActive = async (target: User) => {
    try {
      const updated = await api.updateUser(target.id, { is_active: !target.is_active });
      setUsers((prev) => prev.map((u) => (u.id === target.id ? updated : u)));
      setFeedback({
        type: 'success',
        text: updated.is_active
          ? `Restored access for ${target.username}.`
          : `Revoked access for ${target.username}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to update user access.',
      });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetError(null);
    setIsResetting(true);
    try {
      await api.resetUserPassword(resetTarget.id, resetPasswordVal);
      setFeedback({
        type: 'success',
        text: `Password reset for ${resetTarget.username}. Active sessions invalidated.`,
      });
      setResetTarget(null);
      setResetPasswordVal('');
    } catch (err) {
      setResetError(err instanceof ApiError ? err.message : 'Failed to reset password.');
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await api.deleteUser(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      setFeedback({
        type: 'success',
        text: `Removed user ${deleteTarget.username} from system.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to remove user.',
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Administration</h1>
          <p className="page-subtitle">
            Create accounts, assign roles, reset passwords, and revoke or remove access
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setCreateError(null);
            setIsCreateOpen(true);
          }}
          data-testid="open-create-user-btn"
        >
          <UserPlus size={16} aria-hidden="true" />
          <span>Create User</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`banner ${feedback.type === 'success' ? 'banner-success' : 'banner-error'}`}
          role="status"
          data-testid="user-admin-feedback"
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="card">
        {isLoading ? (
          <div>Loading users...</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table" data-testid="users-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ') || '—';

                  return (
                    <tr key={u.id} data-testid={`user-row-${u.username}`}>
                      <td>
                        <strong>{u.username}</strong>{' '}
                        {isSelf && <span className="badge badge-blue">You</span>}
                      </td>
                      <td>{fullName}</td>
                      <td>
                        <select
                          aria-label={`Role for ${u.username}`}
                          className="form-control"
                          style={{ minWidth: 130, padding: '0.32rem 0.5rem' }}
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          data-testid={`role-select-${u.username}`}
                        >
                          <option value="technician">Technician</option>
                          <option value="auditor">Auditor</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td>
                        <span className={`badge ${u.is_active ? 'badge-green' : 'badge-red'}`}>
                          {u.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setResetError(null);
                              setResetPasswordVal('');
                              setResetTarget(u);
                            }}
                            data-testid={`reset-pw-${u.username}`}
                          >
                            <KeyRound size={14} aria-hidden="true" />
                            <span>Reset Password</span>
                          </button>

                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            data-testid={`toggle-active-${u.username}`}
                          >
                            {u.is_active ? (
                              <>
                                <UserX size={14} aria-hidden="true" />
                                <span>Disable</span>
                              </>
                            ) : (
                              <>
                                <UserCheck size={14} aria-hidden="true" />
                                <span>Enable</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(u)}
                            data-testid={`delete-user-${u.username}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isCreateOpen && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-user-title"
            data-testid="create-user-dialog"
          >
            <div className="modal-header">
              <h2 id="create-user-title" className="modal-title">
                Create New User
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setIsCreateOpen(false)}
                aria-label="Close create user dialog"
              >
                <X size={16} />
              </button>
            </div>

            {createError && (
              <div className="banner banner-error" role="alert">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateUser}>
              <div className="form-group">
                <label htmlFor="new-username" className="form-label">
                  Username
                </label>
                <input
                  id="new-username"
                  className="form-control"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-password" className="form-label">
                  Initial Password (min 8 characters)
                </label>
                <input
                  id="new-password"
                  type="password"
                  minLength={8}
                  className="form-control"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-role" className="form-label">
                  Role
                </label>
                <select
                  id="new-role"
                  className="form-control"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                >
                  <option value="technician">Technician</option>
                  <option value="auditor">Auditor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="new-first-name" className="form-label">
                  First Name (optional)
                </label>
                <input
                  id="new-first-name"
                  className="form-control"
                  value={newFirstName}
                  onChange={(e) => setNewFirstName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-last-name" className="form-label">
                  Last Name (optional)
                </label>
                <input
                  id="new-last-name"
                  className="form-control"
                  value={newLastName}
                  onChange={(e) => setNewLastName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="new-email" className="form-label">
                  Email (optional)
                </label>
                <input
                  id="new-email"
                  type="email"
                  className="form-control"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isCreating}
                  data-testid="submit-create-user-btn"
                >
                  {isCreating ? 'Creating...' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetTarget && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-pw-title"
            data-testid="reset-password-dialog"
          >
            <div className="modal-header">
              <h2 id="reset-pw-title" className="modal-title">
                Reset Password: {resetTarget.username}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setResetTarget(null)}
                aria-label="Close reset password dialog"
              >
                <X size={16} />
              </button>
            </div>

            {resetError && (
              <div className="banner banner-error" role="alert">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPassword}>
              <div className="form-group">
                <label htmlFor="reset-password-input" className="form-label">
                  New Password (min 8 characters)
                </label>
                <input
                  id="reset-password-input"
                  type="password"
                  minLength={8}
                  className="form-control"
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setResetTarget(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isResetting}
                  data-testid="submit-reset-pw-btn"
                >
                  {isResetting ? 'Updating...' : 'Set New Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-user-title"
            data-testid="delete-user-dialog"
          >
            <div className="modal-header">
              <h2 id="delete-user-title" className="modal-title">
                Remove User Access
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close remove user dialog"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
              Permanently remove user <strong>{deleteTarget.username}</strong>? They will
              immediately lose access and cannot sign in again.
            </p>
            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={isDeleting}
                onClick={handleDeleteUser}
                data-testid="confirm-delete-user-btn"
              >
                {isDeleting ? 'Removing...' : 'Remove User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
