import { useCallback, useEffect, useState } from 'react';
import { BatteryCharging, Bot, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { Shuttle } from '../types/warehouse';

export function ShuttleStatusPage() {
  const [shuttle, setShuttle] = useState<Shuttle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchShuttle = useCallback(async () => {
    try {
      const data = await api.getShuttleStatus();
      setShuttle(data);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load shuttle status.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchShuttle();
    const timer = window.setInterval(() => {
      if (!document.hidden) fetchShuttle();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [fetchShuttle]);

  if (isLoading && !shuttle) {
    return <div className="card">Loading shuttle telemetry...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Shuttle Status</h1>
          <p className="page-subtitle">
            Database-backed telemetry for the floor transfer shuttle
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchShuttle}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}

      {shuttle && (
        <div className="card" style={{ maxWidth: 680 }} data-testid="shuttle-status-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span className="brand-icon" aria-hidden="true">
                <Bot size={18} />
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem' }} data-testid="shuttle-identifier">
                  {shuttle.identifier}
                </h2>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {shuttle.name}
                </div>
              </div>
            </div>

            <span
              className={`badge ${
                shuttle.status === 'IDLE' || shuttle.status === 'ACTIVE'
                  ? 'badge-green'
                  : shuttle.status === 'CHARGING'
                  ? 'badge-amber'
                  : 'badge-red'
              }`}
              data-testid="shuttle-status-badge"
            >
              {shuttle.status}
            </span>
          </div>

          <div
            style={{
              padding: '0.9rem',
              background: '#f8fafc',
              border: '1px solid var(--border-light)',
              borderRadius: '8px',
              marginBottom: '1rem',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontWeight: 700,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <BatteryCharging size={18} aria-hidden="true" />
                Battery Level
              </span>
              <span data-testid="shuttle-battery">{shuttle.battery_percentage}%</span>
            </div>
            <div className="battery-track" role="progressbar" aria-valuenow={shuttle.battery_percentage} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="battery-fill"
                style={{ width: `${shuttle.battery_percentage}%` }}
              />
            </div>
          </div>

          <div className="detail-row">
            <span className="detail-key">Current Station</span>
            <span className="detail-val">{shuttle.current_location}</span>
          </div>
          <div className="detail-row">
            <span className="detail-key">Last Operation</span>
            <span className="detail-val">{shuttle.last_operation || 'None recorded'}</span>
          </div>
          <div className="detail-row">
            <span className="detail-key">Last Updated</span>
            <span className="detail-val">{new Date(shuttle.updated_at).toLocaleString()}</span>
          </div>
        </div>
      )}
    </div>
  );
}
