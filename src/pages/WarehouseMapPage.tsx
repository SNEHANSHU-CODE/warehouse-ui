import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Package,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { LoadPalletModal } from '../components/LoadPalletModal';
import { UnloadConfirmModal } from '../components/UnloadConfirmModal';
import { useAuth } from '../context/AuthContext';
import type { LoadPalletPayload, StorageLocation, WarehouseState } from '../types/warehouse';

const POLL_INTERVAL_MS = 3000;

export function WarehouseMapPage() {
  const { user } = useAuth();
  const canOperateStock = user?.role === 'technician' || user?.role === 'admin';

  const [state, setState] = useState<WarehouseState | null>(null);
  const [selectedCode, setSelectedCode] = useState<string>('A1');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);
  const [defaultLoadLocation, setDefaultLoadLocation] = useState<string | undefined>(undefined);
  const [isSubmittingLoad, setIsSubmittingLoad] = useState(false);
  const [loadModalError, setLoadModalError] = useState<string | null>(null);

  const [unloadTarget, setUnloadTarget] = useState<StorageLocation | null>(null);
  const [isSubmittingUnload, setIsSubmittingUnload] = useState(false);

  const fetchState = useCallback(async (silent = false) => {
    try {
      const data = await api.getWarehouseState();
      setState(data);
      setLoadError(null);
    } catch (err) {
      if (!silent) {
        setLoadError(
          err instanceof ApiError ? err.message : 'Unable to load warehouse state.'
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState(false);
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        fetchState(true);
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (!document.hidden) {
        fetchState(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchState]);

  const freeLocations = useMemo(
    () => state?.locations.filter((loc) => loc.status === 'FREE') ?? [],
    [state]
  );

  const selectedLocation = useMemo(
    () => state?.locations.find((loc) => loc.code === selectedCode) ?? null,
    [state, selectedCode]
  );

  const openLoadDialog = (preferredCode?: string) => {
    setLoadModalError(null);
    setDefaultLoadLocation(preferredCode);
    setIsLoadModalOpen(true);
  };

  const handleLoadSubmit = async (payload: LoadPalletPayload) => {
    setIsSubmittingLoad(true);
    setLoadModalError(null);
    try {
      const updated = await api.loadPallet(payload);
      setState(updated);
      setSelectedCode(payload.location_code);
      setIsLoadModalOpen(false);
      setFeedback({
        type: 'success',
        text:
          updated.message ||
          `Loaded ${payload.pallet_number} via A1 into ${payload.location_code}.`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load pallet.';
      setLoadModalError(msg);
    } finally {
      setIsSubmittingLoad(false);
    }
  };

  const handleConfirmUnload = async () => {
    if (!unloadTarget) return;
    setIsSubmittingUnload(true);
    try {
      const updated = await api.unloadPallet(unloadTarget.code);
      setState(updated);
      setUnloadTarget(null);
      setFeedback({
        type: 'success',
        text:
          updated.message ||
          `Unloaded pallet from ${unloadTarget.code} back to A1.`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to unload pallet.';
      setFeedback({ type: 'error', text: msg });
      setUnloadTarget(null);
      fetchState(true);
    } finally {
      setIsSubmittingUnload(false);
    }
  };

  if (isLoading && !state) {
    return <div className="card">Loading 5×5 warehouse map...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Warehouse Floor Map (5×5)</h1>
          <p className="page-subtitle">
            24 storage locations plus transfer point A1 · Auto-syncs every 3 seconds
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => fetchState(false)}
            data-testid="refresh-map-btn"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Refresh</span>
          </button>

          {canOperateStock ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openLoadDialog(selectedLocation?.status === 'FREE' ? selectedLocation.code : undefined)}
              disabled={freeLocations.length === 0}
              data-testid="open-load-dialog-btn"
            >
              <Plus size={16} aria-hidden="true" />
              <span>Load Pallet</span>
            </button>
          ) : (
            <span className="badge badge-slate" data-testid="readonly-indicator">
              Read-Only Access ({user?.role})
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`banner ${feedback.type === 'success' ? 'banner-success' : 'banner-error'}`}
          role="status"
          data-testid="warehouse-feedback-banner"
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

      {loadError && (
        <div className="banner banner-error" role="alert">
          {loadError}
        </div>
      )}

      {state && (
        <>
          <div className="stats-row">
            <div className="stat-card">
              <div className="stat-label">Occupied Storage</div>
              <div className="stat-value" data-testid="summary-occupied">
                {state.summary.occupied_count} / {state.summary.total_storage}
              </div>
              <div className="stat-meta">{state.summary.occupancy_percentage}% utilized</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Free Storage</div>
              <div className="stat-value" data-testid="summary-free">
                {state.summary.free_count} / {state.summary.total_storage}
              </div>
              <div className="stat-meta">Available slots</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Shuttle Status</div>
              <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                {state.shuttle.identifier} · {state.shuttle.status}
              </div>
              <div className="stat-meta">Battery: {state.shuttle.battery_percentage}%</div>
            </div>
          </div>

          <div className="legend-bar" aria-label="Warehouse Grid Legend">
            <span className="legend-item">
              <span className="legend-swatch free" aria-hidden="true" />
              <span>Green · FREE (Available)</span>
            </span>
            <span className="legend-item">
              <span className="legend-swatch occupied" aria-hidden="true" />
              <span>Red · OCCUPIED (Stored Pallet)</span>
            </span>
            <span className="legend-item">
              <span className="legend-swatch transfer" aria-hidden="true" />
              <span>Blue · TRANSFER POINT (A1 In/Out)</span>
            </span>
          </div>

          <div className="warehouse-layout">
            <section className="card floor-wrapper" aria-label="5 by 5 warehouse floor grid">
              <div className="floor-grid-table">
                <div className="axis-header" aria-hidden="true" />
                {state.grid.cols.map((col) => (
                  <div key={col} className="axis-header">
                    Col {col}
                  </div>
                ))}

                {state.grid.rows.map((row) => (
                  <React.Fragment key={row}>
                    <div className="axis-header">{row}</div>
                    {state.grid.cols.map((col) => {
                      const code = `${col}${row}`;
                      const loc = state.locations.find((item) => item.code === code);
                      if (!loc) return <div key={code} />;

                      const isSelected = selectedCode === loc.code;
                      const variantClass =
                        loc.status === 'TRANSFER_POINT'
                          ? 'transfer'
                          : loc.status === 'OCCUPIED'
                          ? 'occupied'
                          : 'free';

                      const stateText =
                        loc.status === 'TRANSFER_POINT'
                          ? 'TRANSFER'
                          : loc.status === 'OCCUPIED'
                          ? 'OCCUPIED'
                          : 'FREE';

                      const ariaLabel =
                        loc.status === 'TRANSFER_POINT'
                          ? `Location ${loc.code}, Transfer point`
                          : loc.status === 'OCCUPIED' && loc.pallet
                          ? `Location ${loc.code}, Occupied, Pallet ${loc.pallet.pallet_number}`
                          : `Location ${loc.code}, Free storage`;

                      return (
                        <button
                          key={loc.code}
                          type="button"
                          onClick={() => setSelectedCode(loc.code)}
                          className={`grid-cell ${variantClass} ${isSelected ? 'selected' : ''}`}
                          aria-label={ariaLabel}
                          aria-pressed={isSelected}
                          data-testid={`grid-cell-${loc.code}`}
                          data-status={loc.status}
                        >
                          <div className="cell-top">
                            <span className="cell-code">{loc.code}</span>
                            <span className="cell-badge">{stateText}</span>
                          </div>

                          <div
                            className="cell-sub"
                            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            {loc.status === 'TRANSFER_POINT' && (
                              <>
                                <ArrowLeftRight size={12} aria-hidden="true" />
                                <span>In / Out</span>
                              </>
                            )}
                            {loc.status === 'FREE' && (
                              <>
                                <CheckCircle2 size={12} aria-hidden="true" />
                                <span>Open slot</span>
                              </>
                            )}
                            {loc.status === 'OCCUPIED' && loc.pallet && (
                              <>
                                <Package size={12} aria-hidden="true" />
                                <span>{loc.pallet.pallet_number}</span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </section>

            <aside className="card" aria-label="Selected Location Details" data-testid="location-details-panel">
              {selectedLocation ? (
                <>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.75rem',
                    }}
                  >
                    <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                      Location {selectedLocation.code}
                    </h2>
                    {selectedLocation.status === 'TRANSFER_POINT' && (
                      <span className="badge badge-blue">TRANSFER POINT</span>
                    )}
                    {selectedLocation.status === 'FREE' && (
                      <span className="badge badge-green">FREE</span>
                    )}
                    {selectedLocation.status === 'OCCUPIED' && (
                      <span className="badge badge-red">OCCUPIED</span>
                    )}
                  </div>

                  {selectedLocation.status === 'TRANSFER_POINT' && (
                    <div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 0 }}>
                        <strong>A1</strong> is the warehouse transfer point. Incoming pallets are
                        palletized here and moved to storage by shuttle <strong>{state.shuttle.identifier}</strong>.
                        Unloaded pallets return to A1 and leave stock immediately.
                      </p>
                      <div className="detail-row">
                        <span className="detail-key">Shuttle</span>
                        <span className="detail-val">{state.shuttle.identifier}</span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Last Shuttle Action</span>
                        <span className="detail-val">
                          {state.shuttle.last_operation || 'Ready'}
                        </span>
                      </div>
                    </div>
                  )}

                  {selectedLocation.status === 'FREE' && (
                    <div>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 0 }}>
                        Storage slot <strong>{selectedLocation.code}</strong> is currently empty and
                        ready to accept one pallet.
                      </p>
                      {canOperateStock && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          onClick={() => openLoadDialog(selectedLocation.code)}
                          data-testid="load-into-selected-btn"
                        >
                          <Plus size={16} aria-hidden="true" />
                          <span>Load to {selectedLocation.code}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {selectedLocation.status === 'OCCUPIED' && selectedLocation.pallet && (
                    <div>
                      <div className="detail-row">
                        <span className="detail-key">Pallet Number</span>
                        <span className="detail-val" data-testid="detail-pallet-number">
                          {selectedLocation.pallet.pallet_number}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Barcode</span>
                        <span className="detail-val" data-testid="detail-barcode">
                          {selectedLocation.pallet.barcode}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Item / Product</span>
                        <span className="detail-val" data-testid="detail-item-name">
                          {selectedLocation.pallet.item_name}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Quantity</span>
                        <span className="detail-val" data-testid="detail-quantity">
                          {selectedLocation.pallet.quantity}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Loaded By</span>
                        <span className="detail-val">
                          {selectedLocation.pallet.loaded_by_username || 'system'}
                        </span>
                      </div>
                      <div className="detail-row">
                        <span className="detail-key">Loaded At</span>
                        <span className="detail-val">
                          {new Date(selectedLocation.pallet.loaded_at).toLocaleString()}
                        </span>
                      </div>

                      {canOperateStock && (
                        <div style={{ marginTop: '1rem' }}>
                          <button
                            type="button"
                            className="btn btn-danger"
                            style={{ width: '100%' }}
                            onClick={() => setUnloadTarget(selectedLocation)}
                            data-testid="unload-pallet-btn"
                          >
                            <Trash2 size={16} aria-hidden="true" />
                            <span>Unload Pallet to A1</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                  Select any cell on the 5×5 warehouse grid to inspect its status or pallet details.
                </p>
              )}
            </aside>
          </div>
        </>
      )}

      <LoadPalletModal
        isOpen={isLoadModalOpen}
        freeLocations={freeLocations}
        defaultLocationCode={defaultLoadLocation}
        isSubmitting={isSubmittingLoad}
        errorMessage={loadModalError}
        onClose={() => setIsLoadModalOpen(false)}
        onSubmit={handleLoadSubmit}
      />

      <UnloadConfirmModal
        location={unloadTarget}
        isSubmitting={isSubmittingUnload}
        onCancel={() => setUnloadTarget(null)}
        onConfirm={handleConfirmUnload}
      />
    </div>
  );
}
