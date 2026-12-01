'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';

export interface DeleteTargetItem {
  id: string;
  label: string;
  sublabel?: string;
}

interface DeleteConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  items: DeleteTargetItem[];
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  open,
  title,
  description,
  items,
  deleting,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (open) setChecked(false);
  }, [open, items]);

  if (!open || items.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-confirm-title"
        className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-red-200 overflow-hidden"
      >
        <div className="px-5 py-4 bg-red-50 border-b border-red-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-red-800">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <h2 id="delete-confirm-title" className="text-base font-extrabold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="p-1.5 rounded-lg hover:bg-red-100 text-red-900 disabled:opacity-40"
            aria-label="Tutup konfirmasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-gray-700 leading-relaxed">{description}</p>

          <div className="max-h-40 overflow-y-auto p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-xs bg-white px-2.5 py-1.5 rounded-lg border border-gray-200"
              >
                <span className="font-mono font-bold text-gray-900 truncate">{item.label}</span>
                {item.sublabel && (
                  <span className="text-gray-600 flex-shrink-0">{item.sublabel}</span>
                )}
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
            <strong>Peringatan:</strong> Penghapusan bersifat permanen dan tidak dapat dibatalkan (termasuk riwayat chat terkait).
          </div>

          <label className="flex items-start gap-2.5 text-xs font-semibold text-gray-900 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={checked}
              disabled={deleting}
              onChange={(e) => setChecked(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded text-red-600 focus:ring-red-500"
            />
            <span>
              Saya yakin ingin menghapus permanen {items.length} data di atas.
            </span>
          </label>

          <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={deleting}
              onClick={onCancel}
              className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-800 min-h-11 disabled:opacity-40"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting || !checked}
              onClick={onConfirm}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-bold min-h-11"
            >
              {deleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              <span>
                {deleting
                  ? 'Menghapus...'
                  : `Ya, Hapus (${items.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
