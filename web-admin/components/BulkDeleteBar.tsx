'use client';

import { CheckSquare, Square, Trash2, X } from 'lucide-react';

interface BulkDeleteBarProps {
  deletableCount: number;
  selectedCount: number;
  allSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onRequestDeleteSelected: () => void;
  entityLabel: string;
  allowedStatusHint: string;
}

export function BulkDeleteBar({
  deletableCount,
  selectedCount,
  allSelected,
  onToggleSelectAll,
  onClearSelection,
  onRequestDeleteSelected,
  entityLabel,
  allowedStatusHint,
}: BulkDeleteBarProps) {
  if (deletableCount === 0 && selectedCount === 0) return null;

  return (
    <div
      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
        selectedCount > 0
          ? 'bg-red-50 border-red-200'
          : 'bg-white border-gray-200 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
        <button
          type="button"
          onClick={onToggleSelectAll}
          disabled={deletableCount === 0}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 font-semibold text-gray-800 min-h-10"
        >
          {allSelected && deletableCount > 0 ? (
            <CheckSquare className="w-4 h-4 text-brand" />
          ) : (
            <Square className="w-4 h-4 text-gray-500" />
          )}
          <span>
            {allSelected && deletableCount > 0
              ? `Batal Pilih Semua (${deletableCount})`
              : `Pilih Semua yang Bisa Dihapus (${deletableCount})`}
          </span>
        </button>

        {selectedCount > 0 ? (
          <span className="font-bold text-red-900">
            {selectedCount} {entityLabel} dipilih
          </span>
        ) : (
          <span className="text-xs text-gray-500">{allowedStatusHint}</span>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearSelection}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 min-h-10"
          >
            <X className="w-3.5 h-3.5" />
            <span>Batal</span>
          </button>
          <button
            type="button"
            onClick={onRequestDeleteSelected}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold min-h-10 shadow-sm"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus Terpilih ({selectedCount})</span>
          </button>
        </div>
      )}
    </div>
  );
}
