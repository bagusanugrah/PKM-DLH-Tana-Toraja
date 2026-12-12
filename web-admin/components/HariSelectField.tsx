'use client';

import {
  CUSTOM_HARI_VALUE,
  DAYS_ORDER,
  parseDaysFromHariString,
  type DayName,
  type HariPresetOption,
} from '../lib/schedule-format';

interface HariSelectFieldProps {
  id: string;
  label: string;
  options: HariPresetOption[];
  selectedValue: string;
  onSelectValue: (nextValue: string, nextCustomDays?: DayName[]) => void;
  customDays: DayName[];
  onToggleCustomDay: (day: DayName) => void;
  previewText?: string;
}

export function HariSelectField({
  id,
  label,
  options,
  selectedValue,
  onSelectValue,
  customDays,
  onToggleCustomDay,
  previewText,
}: HariSelectFieldProps) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-bold text-gray-800">
        {label}
      </label>
      <select
        id={id}
        value={selectedValue}
        onChange={(e) => {
          const next = e.target.value;
          if (next === CUSTOM_HARI_VALUE) {
            onSelectValue(next);
          } else {
            const parsed = parseDaysFromHariString(next);
            onSelectValue(next, parsed.length > 0 ? parsed : undefined);
          }
        }}
        className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        <option value={CUSTOM_HARI_VALUE}>+ Pilih Kombinasi Hari Lainnya...</option>
      </select>

      {selectedValue === CUSTOM_HARI_VALUE && (
        <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {DAYS_ORDER.map((day) => {
              const picked = customDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => onToggleCustomDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    picked
                      ? 'bg-brand border-brand text-white shadow-sm'
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
          {previewText !== undefined && (
            <p className="text-xs text-gray-600">
              Format tersimpan:{' '}
              <strong className="text-gray-900">
                {previewText || 'Belum ada hari dipilih'}
              </strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
