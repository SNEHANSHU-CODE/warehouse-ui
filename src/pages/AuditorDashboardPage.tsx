import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { OccupancyChart } from '../components/OccupancyChart';
import type { AuditorDashboardData } from '../types/warehouse';

export function AuditorDashboardPage() {
  const [data, setData] = useState<AuditorDashboardData | null>(null);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.getAuditorDashboard();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load auditor dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const timer = window.setInterval(() => {
      if (!document.hidden) fetchDashboard();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [fetchDashboard]);

  const filteredPallets = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();
    if (!query) return data.pallets;
    return data.pallets.filter(
      (p) =>
        p.pallet_number.toLowerCase().includes(query) ||
        p.barcode.toLowerCase().includes(query) ||
        p.item_name.toLowerCase().includes(query) ||
        p.location_code.toLowerCase().includes(query)
    );
  }, [data, search]);

  if (isLoading && !data) {
    return <div className="card">Loading auditor dashboard...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Auditor Dashboard</h1>
          <p className="page-subtitle">
            Read-only warehouse occupancy inspection, 7-day trend, and movement history
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={fetchDashboard}>
          <RefreshCw size={15} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-label">Occupied Slots</div>
              <div className="stat-value" data-testid="auditor-occupied-count">
                {data.summary.occupied_count} / {data.summary.total_capacity}
              </div>
              <div className="stat-meta">{data.summary.occupancy_percentage}% occupied</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Free Capacity</div>
              <div className="stat-value" data-testid="auditor-free-count">
                {data.summary.free_count} / {data.summary.total_capacity}
              </div>
              <div className="stat-meta">Available storage cells</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Units Stored</div>
              <div className="stat-value">{data.summary.total_units}</div>
              <div className="stat-meta">Across active pallets</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Unique Barcodes</div>
              <div className="stat-value">{data.summary.unique_skus}</div>
              <div className="stat-meta">Distinct product barcodes</div>
            </div>
          </div>

          <section className="card" style={{ marginBottom: '1rem' }}>
            <h2 style={{ margin: '0 0 0.35rem', fontSize: '1.1rem' }}>
              7-Day Occupancy &amp; Free Capacity Trend
            </h2>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {data.history_definition}
            </p>
            <OccupancyChart data={data.history_7_days} />
          </section>

          <section className="card" style={{ marginBottom: '1rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                flexWrap: 'wrap',
                marginBottom: '0.8rem',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                Stored Pallets ({filteredPallets.length})
              </h2>
              <div style={{ position: 'relative', minWidth: 230, flex: '0 1 300px' }}>
                <Search
                  size={15}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <input
                  type="search"
                  className="form-control"
                  style={{ paddingLeft: '2rem' }}
                  placeholder="Filter pallet, barcode, item, slot..."
                  aria-label="Filter stored pallets"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="table-scroll">
              <table className="data-table" data-testid="auditor-pallets-table">
                <thead>
                  <tr>
                    <th>Location</th>
                    <th>Pallet #</th>
                    <th>Barcode</th>
                    <th>Item / Product</th>
                    <th>Qty</th>
                    <th>Loaded By</th>
                    <th>Loaded At</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPallets.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No stored pallets match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredPallets.map((pallet) => (
                      <tr key={pallet.id}>
                        <td>
                          <strong>{pallet.location_code}</strong>
                        </td>
                        <td>{pallet.pallet_number}</td>
                        <td>
                          <code>{pallet.barcode}</code>
                        </td>
                        <td>{pallet.item_name}</td>
                        <td>{pallet.quantity}</td>
                        <td>{pallet.loaded_by_username || 'system'}</td>
                        <td>{new Date(pallet.loaded_at).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card">
            <h2 style={{ margin: '0 0 0.8rem', fontSize: '1.1rem' }}>
              Recent Transfer Activity (via A1)
            </h2>
            <div className="table-scroll">
              <table className="data-table" data-testid="auditor-movements-table">
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Location</th>
                    <th>Pallet #</th>
                    <th>Item</th>
                    <th>Qty</th>
                    <th>Operator</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_movements.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No movements recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.recent_movements.map((evt) => (
                      <tr key={evt.id}>
                        <td>
                          <span
                            className={`badge ${
                              evt.action === 'LOAD' ? 'badge-blue' : 'badge-amber'
                            }`}
                          >
                            {evt.action}
                          </span>
                        </td>
                        <td>
                          <strong>{evt.location_code}</strong>
                        </td>
                        <td>{evt.pallet_number}</td>
                        <td>{evt.item_name}</td>
                        <td>{evt.quantity}</td>
                        <td>{evt.performed_by_username}</td>
                        <td>{new Date(evt.created_at).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
