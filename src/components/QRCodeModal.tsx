import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';
import { useFoodCore } from '../context/FoodCoreContext';

interface QRCodeModalProps {
  open: boolean;
  onClose: () => void;
  defaultTable?: string;
}

export function QRCodeModal({ open, onClose, defaultTable = 'T1' }: QRCodeModalProps) {
  const { settings } = useFoodCore();
  const [tableNo, setTableNo] = useState(defaultTable);

  if (!open) return null;

  const url = `${window.location.origin}/menu?table=${encodeURIComponent(tableNo.trim() || '1')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="fc-card max-w-sm w-full p-6 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 id="qr-modal-title" className="text-lg font-semibold">
            Table Menu QR Code
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR dialog"
            className="no-print fc-muted hover:text-[var(--fc-ink)]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <label className="no-print block text-left text-xs font-medium fc-muted mb-4">
          Table Number / Label
          <input
            type="text"
            value={tableNo}
            onChange={(e) => setTableNo(e.target.value)}
            className="fc-input mt-1"
            placeholder="e.g. T4 or Patio 2"
          />
        </label>

        <div className="bg-white p-6 rounded-lg border fc-border inline-flex flex-col items-center mb-4">
          <QRCodeSVG value={url} size={184} level="M" includeMargin={false} />
          <p className="font-display text-base font-semibold text-[#181818] mt-3">{settings.restaurantName}</p>
          <p className="text-xs text-[#5C5852]">Scan to view digital menu · Table {tableNo || '1'}</p>
        </div>

        <p className="text-xs fc-muted break-all mb-4">{url}</p>

        <div className="no-print flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="fc-btn-primary px-4 py-2 text-sm font-medium inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            Print Table Card
          </button>
          <button type="button" onClick={onClose} className="fc-btn-secondary px-4 py-2 text-sm font-medium">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
