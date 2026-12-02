'use client';

import { RefreshCw } from 'lucide-react';

interface RefreshButtonProps {
  refreshing: boolean;
  onClick: () => void;
  label?: string;
}

export function RefreshButton({
  refreshing,
  onClick,
  label = 'Segarkan Data',
}: RefreshButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={refreshing}
      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 text-sm font-semibold min-h-11 shadow-sm w-fit transition-colors"
    >
      <RefreshCw
        className={`w-4 h-4 text-brand ${refreshing ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{refreshing ? 'Memperbarui...' : label}</span>
    </button>
  );
}
