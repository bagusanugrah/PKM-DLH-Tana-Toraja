'use client';

import { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';

interface DateParts {
  year: number;
  month: number; // 0..11
  day: number; // 1..31
}

export const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MONTHS_SHORT_ID = [
  'jan',
  'feb',
  'mar',
  'apr',
  'mei',
  'jun',
  'jul',
  'agu',
  'sep',
  'okt',
  'nov',
  'des',
] as const;

const WEEKDAYS_ID = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as const;

export function getTodayWitaDateParts(): DateParts {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value) - 1;
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      return { year, month, day };
    }
  } catch {
    // Abaikan fallback Intl
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    day: now.getDate(),
  };
}

export function formatIndonesianDate(parts: DateParts): string {
  const monthName = MONTHS_ID[parts.month] || MONTHS_ID[0];
  return `${parts.day} ${monthName} ${parts.year}`;
}

export function parseIndonesianDate(raw: string): DateParts {
  const text = (raw || '').trim();
  if (!text) return getTodayWitaDateParts();

  // Format ISO YYYY-MM-DD
  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Math.min(11, Math.max(0, Number(isoMatch[2]) - 1));
    const day = Math.min(31, Math.max(1, Number(isoMatch[3])));
    return { year, month, day };
  }

  // Format DD/MM/YYYY atau DD-MM-YYYY
  const dmyMatch = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Math.min(31, Math.max(1, Number(dmyMatch[1])));
    const month = Math.min(11, Math.max(0, Number(dmyMatch[2]) - 1));
    const year = Number(dmyMatch[3]);
    return { year, month, day };
  }

  // Format "12 Desember 2026" atau "12 Des 2026"
  const idMatch = text.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (idMatch) {
    const day = Math.min(31, Math.max(1, Number(idMatch[1])));
    const monthWord = idMatch[2].toLowerCase();
    const year = Number(idMatch[3]);
    let monthIdx = MONTHS_ID.findIndex((m) => m.toLowerCase() === monthWord);
    if (monthIdx === -1) {
      monthIdx = MONTHS_SHORT_ID.findIndex((m) => monthWord.startsWith(m));
    }
    if (monthIdx !== -1) {
      return { year, month: monthIdx, day };
    }
  }

  return getTodayWitaDateParts();
}

interface IndonesianDatePickerProps {
  value: string;
  onChange: (formattedDate: string) => void;
}

export function IndonesianDatePicker({ value, onChange }: IndonesianDatePickerProps) {
  const selected = useMemo(() => parseIndonesianDate(value), [value]);
  const today = useMemo(() => getTodayWitaDateParts(), []);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState<number>(selected.year);
  const [viewMonth, setViewMonth] = useState<number>(selected.month);

  const toggleOpen = () => {
    if (!open) {
      setViewYear(selected.year);
      setViewMonth(selected.month);
    }
    setOpen((prev) => !prev);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  // Konversi Minggu=0..Sabtu=6 menjadi Senin=0..Minggu=6
  const firstWeekdayJs = new Date(viewYear, viewMonth, 1).getDay();
  const leadingEmpty = (firstWeekdayJs + 6) % 7;

  const yearOptions = useMemo(() => {
    const minY = Math.min(today.year - 2, selected.year, 2024);
    const maxY = Math.max(today.year + 5, selected.year);
    const list: number[] = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }, [today.year, selected.year]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handlePickDay = (day: number) => {
    onChange(formatIndonesianDate({ year: viewYear, month: viewMonth, day }));
    setOpen(false);
  };

  const handlePickToday = () => {
    const t = getTodayWitaDateParts();
    setViewYear(t.year);
    setViewMonth(t.month);
    onChange(formatIndonesianDate(t));
    setOpen(false);
  };

  const formattedCurrent = formatIndonesianDate(selected);

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={toggleOpen}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left min-h-11 transition-colors ${
          open
            ? 'border-brand ring-2 ring-brand/20 bg-brand-surface'
            : 'border-gray-300 bg-white hover:border-gray-400'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Calendar className="w-4 h-4 text-brand shrink-0" />
          <span className="text-sm font-bold text-gray-900 truncate">
            {formattedCurrent}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-brand shrink-0">
          <span>{open ? 'Tutup' : 'Pilih Tanggal'}</span>
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {open && (
        <div className="p-3.5 rounded-xl bg-gray-50 border border-brand/30 shadow-inner space-y-3">
          {/* Header Navigasi Bulan & Tahun */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 justify-center">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="Pilih bulan"
                className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-800"
              >
                {MONTHS_ID.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="Pilih tahun"
                className="px-2 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-bold text-gray-800"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={nextMonth}
              className="p-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 text-gray-700"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Nama Hari */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS_ID.map((w) => (
              <span key={w} className="text-[11px] font-bold text-gray-500 py-1">
                {w}
              </span>
            ))}
          </div>

          {/* Grid Tanggal */}
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingEmpty }).map((_, idx) => (
              <span key={`empty-${idx}`} className="h-9" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const isSelected =
                selected.year === viewYear &&
                selected.month === viewMonth &&
                selected.day === dayNum;
              const isToday =
                today.year === viewYear &&
                today.month === viewMonth &&
                today.day === dayNum;

              return (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => handlePickDay(dayNum)}
                  className={`h-9 rounded-lg text-xs font-bold transition-colors ${
                    isSelected
                      ? 'bg-brand text-white shadow-sm'
                      : isToday
                      ? 'bg-brand-surface text-brand border border-brand/40 hover:bg-brand-lighter'
                      : 'bg-white text-gray-800 border border-gray-200/70 hover:bg-gray-100'
                  }`}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-1 border-t border-gray-200">
            <span className="text-[11px] text-gray-600">
              Format: <strong className="text-gray-900">{formattedCurrent}</strong>
            </span>
            <button
              type="button"
              onClick={handlePickToday}
              className="px-2.5 py-1 rounded-lg bg-white border border-brand/40 hover:bg-brand-surface text-brand text-xs font-bold"
            >
              Hari Ini
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
