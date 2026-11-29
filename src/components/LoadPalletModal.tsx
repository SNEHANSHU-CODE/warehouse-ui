import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { LoadPalletPayload, StorageLocation } from '../types/warehouse';

interface LoadPalletModalProps {
  isOpen: boolean;
  freeLocations: StorageLocation[];
  defaultLocationCode?: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: LoadPalletPayload) => Promise<void>;
}

export function LoadPalletModal({
  isOpen,
  freeLocations,
  defaultLocationCode,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: LoadPalletModalProps) {
  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [locationCode, setLocationCode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPalletNumber('');
    setBarcode('');
    setItemName('');
    setQuantity('1');
    setLocalError(null);
    const preferred =
      defaultLocationCode && freeLocations.some((l) => l.code === defaultLocationCode)
        ? defaultLocationCode
        : freeLocations[0]?.code ?? '';
    setLocationCode(preferred);
    // Intentionally depend only on isOpen so background 3s polling does not wipe user input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedPallet = palletNumber.trim();
    const trimmedBarcode = barcode.trim();
    const trimmedItem = itemName.trim();
    const qtyNum = Number(quantity);

    if (!trimmedPallet || !trimmedBarcode || !trimmedItem) {
      setLocalError('Pallet number, barcode, and item/product name are required.');
      return;
    }
    if (!Number.isInteger(qtyNum) || qtyNum < 1) {
      setLocalError('Quantity must be a whole number of at least 1.');
      return;
    }
    if (!locationCode) {
      setLocalError('Please select a free destination storage location.');
      return;
    }

    await onSubmit({
      pallet_number: trimmedPallet,
      barcode: trimmedBarcode,
      item_name: trimmedItem,
      quantity: qtyNum,
      location_code: locationCode,
    });
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="load-dialog-title"
        data-testid="load-pallet-dialog"
      >
        <div className="modal-header">
          <h2 id="load-dialog-title" className="modal-title">
            Load Pallet via Transfer Point A1
          </h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            aria-label="Close load dialog"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 0 }}>
          Submitting palletizes stock at <strong>A1</strong> and immediately dispatches shuttle{' '}
          <strong>SH-01</strong> to the destination slot.
        </p>

        {(localError || errorMessage) && (
          <div className="banner banner-error" role="alert" data-testid="load-error-banner">
            {localError || errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="load-pallet-number" className="form-label">
              Pallet Number
            </label>
            <input
              id="load-pallet-number"
              className="form-control"
              value={palletNumber}
              onChange={(e) => setPalletNumber(e.target.value)}
              placeholder="e.g. PLT-2048"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <label htmlFor="load-barcode" className="form-label">
              Barcode
            </label>
            <input
              id="load-barcode"
              className="form-control"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="e.g. 8901234567890"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="load-item-name" className="form-label">
              Item / Product Name
            </label>
            <input
              id="load-item-name"
              className="form-control"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Stepper Motor Assembly"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="load-quantity" className="form-label">
              Quantity
            </label>
            <input
              id="load-quantity"
              type="number"
              min={1}
              step={1}
              className="form-control"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="load-location" className="form-label">
              Destination Storage Location
            </label>
            <select
              id="load-location"
              className="form-control"
              value={locationCode}
              onChange={(e) => setLocationCode(e.target.value)}
              disabled={freeLocations.length === 0}
              required
            >
              {freeLocations.length === 0 ? (
                <option value="">No free storage locations available</option>
              ) : (
                freeLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.code} (Free)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || freeLocations.length === 0}
              data-testid="submit-load-btn"
            >
              {isSubmitting ? 'Transferring...' : 'Load Pallet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
