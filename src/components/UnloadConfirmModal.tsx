import { X } from 'lucide-react';
import type { StorageLocation } from '../types/warehouse';

interface UnloadConfirmModalProps {
  location: StorageLocation | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function UnloadConfirmModal({
  location,
  isSubmitting,
  onCancel,
  onConfirm,
}: UnloadConfirmModalProps) {
  if (!location || !location.pallet) return null;

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unload-dialog-title"
        data-testid="unload-confirm-dialog"
      >
        <div className="modal-header">
          <h2 id="unload-dialog-title" className="modal-title">
            Confirm Pallet Unload
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCancel}
            aria-label="Close unload confirmation"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          The shuttle will return pallet <strong>{location.pallet.pallet_number}</strong> from{' '}
          <strong>{location.code}</strong> to transfer point <strong>A1</strong> and remove it
          from warehouse stock.
        </p>

        <div
          style={{
            background: '#f8fafc',
            border: '1px solid var(--border-light)',
            borderRadius: '8px',
            padding: '0.75rem',
          }}
        >
          <div className="detail-row">
            <span className="detail-key">Pallet Number</span>
            <span className="detail-val">{location.pallet.pallet_number}</span>
          </div>
          <div className="detail-row">
            <span className="detail-key">Item</span>
            <span className="detail-val">{location.pallet.item_name}</span>
          </div>
          <div className="detail-row">
            <span className="detail-key">Quantity</span>
            <span className="detail-val">{location.pallet.quantity}</span>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={isSubmitting}
            onClick={onConfirm}
            data-testid="confirm-unload-btn"
          >
            {isSubmitting ? 'Unloading...' : 'Confirm Unload'}
          </button>
        </div>
      </div>
    </div>
  );
}
