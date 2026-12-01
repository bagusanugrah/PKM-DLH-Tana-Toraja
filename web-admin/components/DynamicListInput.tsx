'use client';

import { useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface DynamicListInputProps {
  label: string;
  helperText?: string;
  items: string[];
  onChange: (nextItems: string[]) => void;
  placeholder?: string;
  addLabel?: string;
}

export function DynamicListInput({
  label,
  helperText,
  items,
  onChange,
  placeholder = 'Tulis poin di sini...',
  addLabel = 'Tambah Poin',
}: DynamicListInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const safeItems = items.length > 0 ? items : [''];

  const handleItemChange = (index: number, value: string) => {
    const next = [...safeItems];
    next[index] = value;
    onChange(next);
  };

  const handleAdd = () => {
    const next = [...safeItems, ''];
    onChange(next);
    setTimeout(() => {
      inputRefs.current[next.length - 1]?.focus();
    }, 0);
  };

  const handleRemove = (index: number) => {
    if (safeItems.length <= 1) {
      onChange(['']);
      return;
    }
    const next = safeItems.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : ['']);
  };

  return (
    <div className="space-y-2.5">
      <div>
        <span className="block text-sm font-bold text-gray-800">{label}</span>
        {helperText && <p className="text-xs text-gray-500 mt-0.5">{helperText}</p>}
      </div>

      <div className="space-y-2">
        {safeItems.map((val, idx) => {
          const isSingleEmpty = safeItems.length === 1 && val.trim() === '';
          return (
            <div key={idx} className="flex items-center gap-2">
              <span
                className="w-8 h-11 rounded-lg bg-brand/10 text-brand font-bold text-xs flex items-center justify-center flex-shrink-0 border border-brand/20"
                aria-hidden="true"
              >
                {idx + 1}
              </span>
              <input
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                value={val}
                onChange={(e) => handleItemChange(idx, e.target.value)}
                placeholder={`${placeholder} (${idx + 1})`}
                aria-label={`${label} nomor ${idx + 1}`}
                className="flex-1 min-w-0 px-3 py-2.5 rounded-lg border border-gray-300 text-sm text-gray-900 min-h-11 focus:ring-2 focus:ring-brand"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                disabled={isSingleEmpty}
                title={safeItems.length > 1 ? `Hapus nomor ${idx + 1}` : 'Kosongkan isian'}
                aria-label={`Hapus ${label} nomor ${idx + 1}`}
                className="p-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed min-h-11 min-w-11 flex items-center justify-center flex-shrink-0 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-dashed border-brand/50 bg-brand-surface hover:bg-brand/10 text-brand text-xs sm:text-sm font-bold min-h-11 transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>{addLabel} (No. {safeItems.length + 1})</span>
      </button>
    </div>
  );
}
