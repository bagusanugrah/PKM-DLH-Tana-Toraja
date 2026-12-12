export const DAYS_ORDER = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
] as const;

export type DayName = (typeof DAYS_ORDER)[number];

export interface HariPresetOption {
  value: string;
  label: string;
}

export const HARI_PRESET_OPTIONS: HariPresetOption[] = [
  { value: 'Setiap Hari (Senin–Minggu)', label: 'Setiap Hari (Senin–Minggu)' },
  {
    value: 'Senin, Selasa, Rabu, Kamis, Jumat',
    label: 'Hari Kerja (Senin, Selasa, Rabu, Kamis, Jumat)',
  },
  {
    value: 'Senin, Selasa, Rabu, Kamis, Jumat, Sabtu',
    label: 'Senin s.d. Sabtu (Senin–Sabtu)',
  },
  { value: 'Senin, Rabu, Jumat', label: 'Senin, Rabu, Jumat' },
  { value: 'Selasa, Kamis, Sabtu', label: 'Selasa, Kamis, Sabtu' },
  { value: 'Senin & Kamis', label: 'Senin & Kamis' },
  { value: 'Selasa & Jumat', label: 'Selasa & Jumat' },
  { value: 'Selasa & Sabtu', label: 'Selasa & Sabtu' },
  { value: 'Rabu & Sabtu', label: 'Rabu & Sabtu' },
  { value: 'Senin', label: 'Senin' },
  { value: 'Selasa', label: 'Selasa' },
  { value: 'Rabu', label: 'Rabu' },
  { value: 'Kamis', label: 'Kamis' },
  { value: 'Jumat', label: 'Jumat' },
  { value: 'Sabtu', label: 'Sabtu' },
  { value: 'Minggu', label: 'Minggu' },
];

export const CUSTOM_HARI_VALUE = '__custom__';

export function formatCanonicalDays(days: DayName[]): string {
  const uniqueOrdered = DAYS_ORDER.filter((d) => days.includes(d));
  if (uniqueOrdered.length === 0) return '';
  if (uniqueOrdered.length === 7) return 'Setiap Hari (Senin–Minggu)';
  if (uniqueOrdered.length === 1) return uniqueOrdered[0];
  if (uniqueOrdered.length === 2) return `${uniqueOrdered[0]} & ${uniqueOrdered[1]}`;
  return uniqueOrdered.join(', ');
}

export function parseDaysFromHariString(raw: string): DayName[] {
  const text = (raw || '').trim();
  if (!text) return [];
  const lower = text.toLowerCase();

  if (lower.includes('setiap hari')) {
    return [...DAYS_ORDER];
  }

  const found = new Set<DayName>();

  // Tangani rentang seperti "Senin–Jumat" atau "Senin - Sabtu"
  const rangeRegex =
    /\b(senin|selasa|rabu|kamis|jumat|sabtu|minggu)\s*[–-]\s*(senin|selasa|rabu|kamis|jumat|sabtu|minggu)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = rangeRegex.exec(lower)) !== null) {
    const startIdx = DAYS_ORDER.findIndex((d) => d.toLowerCase() === match![1].toLowerCase());
    const endIdx = DAYS_ORDER.findIndex((d) => d.toLowerCase() === match![2].toLowerCase());
    if (startIdx !== -1 && endIdx !== -1 && startIdx <= endIdx) {
      for (let i = startIdx; i <= endIdx; i++) {
        found.add(DAYS_ORDER[i]);
      }
    }
  }

  for (const day of DAYS_ORDER) {
    if (lower.includes(day.toLowerCase())) {
      found.add(day);
    }
  }

  return DAYS_ORDER.filter((d) => found.has(d));
}

export function isPresetHariValue(canonicalValue: string): boolean {
  return HARI_PRESET_OPTIONS.some((opt) => opt.value === canonicalValue);
}

export interface TimeRangeValue {
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
}

export const DEFAULT_TIME_RANGE: TimeRangeValue = {
  startHour: 6,
  startMinute: 0,
  endHour: 8,
  endMinute: 30,
};

export function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

export function formatTimePoint(hour: number, minute: number): string {
  return `${pad2(hour)}.${pad2(minute)}`;
}

export function formatJamRange(range: TimeRangeValue): string {
  return `${formatTimePoint(range.startHour, range.startMinute)}–${formatTimePoint(
    range.endHour,
    range.endMinute
  )} WITA`;
}

export function isValidTimeRange(range: TimeRangeValue): boolean {
  const startTotal = range.startHour * 60 + range.startMinute;
  const endTotal = range.endHour * 60 + range.endMinute;
  return endTotal > startTotal;
}

export function parseJamRange(raw: string): TimeRangeValue {
  const text = (raw || '').trim();
  const match = text.match(/(\d{1,2})[:.](\d{2})\s*[–-]\s*(\d{1,2})[:.](\d{2})/);
  if (!match) return { ...DEFAULT_TIME_RANGE };

  const clampHour = (n: number) => Math.min(23, Math.max(0, n));
  const clampMin = (n: number) => Math.min(59, Math.max(0, n));

  return {
    startHour: clampHour(Number(match[1])),
    startMinute: clampMin(Number(match[2])),
    endHour: clampHour(Number(match[3])),
    endMinute: clampMin(Number(match[4])),
  };
}

export const EVERYDAY_VALUE = '__everyday__';

export const OPERATIONAL_HARI_OPTIONS: HariPresetOption[] = [
  { value: EVERYDAY_VALUE, label: 'Setiap Hari (Senin–Minggu)' },
  { value: 'Senin–Jumat', label: 'Hari Kerja (Senin–Jumat)' },
  { value: 'Senin–Sabtu', label: 'Senin–Sabtu' },
  { value: 'Senin, Rabu, Jumat', label: 'Senin, Rabu, Jumat' },
  { value: 'Selasa, Kamis, Sabtu', label: 'Selasa, Kamis, Sabtu' },
  { value: 'Senin & Kamis', label: 'Senin & Kamis' },
  { value: 'Selasa & Jumat', label: 'Selasa & Jumat' },
  { value: 'Rabu & Sabtu', label: 'Rabu & Sabtu' },
  { value: 'Senin', label: 'Senin' },
  { value: 'Selasa', label: 'Selasa' },
  { value: 'Rabu', label: 'Rabu' },
  { value: 'Kamis', label: 'Kamis' },
  { value: 'Jumat', label: 'Jumat' },
  { value: 'Sabtu', label: 'Sabtu' },
  { value: 'Minggu', label: 'Minggu' },
];

export function formatDaysCompact(days: DayName[]): string {
  const ordered = DAYS_ORDER.filter((d) => days.includes(d));
  if (ordered.length === 0) return '';
  if (ordered.length === 7) return 'Setiap Hari';
  if (ordered.length === 1) return ordered[0];
  if (ordered.length === 2) return `${ordered[0]} & ${ordered[1]}`;

  // Jika hari berurutan >= 3 hari (mis. Senin..Jumat / Senin..Sabtu), ringkas menjadi "Awal–Akhir"
  const indices = ordered.map((d) => DAYS_ORDER.indexOf(d));
  const isContiguous = indices.every(
    (idx, pos) => pos === 0 || idx === indices[pos - 1] + 1
  );
  if (isContiguous) {
    return `${ordered[0]}–${ordered[ordered.length - 1]}`;
  }

  return ordered.join(', ');
}

export function isOperationalPresetValue(val: string): boolean {
  return OPERATIONAL_HARI_OPTIONS.some((opt) => opt.value === val);
}

export function resolveOperationalDaySelection(
  selected: string,
  customDays: DayName[]
): string {
  if (selected === EVERYDAY_VALUE) return EVERYDAY_VALUE;
  if (selected === CUSTOM_HARI_VALUE) {
    if (customDays.length === 7) return EVERYDAY_VALUE;
    return formatDaysCompact(customDays);
  }
  return selected;
}

export function formatLocationJamBuka(
  selected: string,
  customDays: DayName[],
  range: TimeRangeValue
): string {
  const jamStr = formatJamRange(range);
  const resolvedDays = resolveOperationalDaySelection(selected, customDays);
  if (!resolvedDays || resolvedDays === EVERYDAY_VALUE) {
    return jamStr;
  }
  return `${jamStr} (${resolvedDays})`;
}

export function parseLocationJamBuka(raw: string): {
  hariSelect: string;
  customDays: DayName[];
  timeRange: TimeRangeValue;
} {
  const timeRange = parseJamRange(raw);
  const parsedDays = parseDaysFromHariString(raw);

  if (parsedDays.length === 0 || parsedDays.length === 7) {
    return {
      hariSelect: EVERYDAY_VALUE,
      customDays: [...DAYS_ORDER],
      timeRange,
    };
  }

  const compact = formatDaysCompact(parsedDays);
  if (isOperationalPresetValue(compact)) {
    return {
      hariSelect: compact,
      customDays: parsedDays,
      timeRange,
    };
  }

  return {
    hariSelect: CUSTOM_HARI_VALUE,
    customDays: parsedDays,
    timeRange,
  };
}

export function formatOfficeJamLayanan(
  selected: string,
  customDays: DayName[],
  range: TimeRangeValue
): string {
  const jamStr = formatJamRange(range);
  const resolvedDays = resolveOperationalDaySelection(selected, customDays);
  const dayLabel =
    !resolvedDays || resolvedDays === EVERYDAY_VALUE ? 'Setiap Hari' : resolvedDays;
  return `${dayLabel}, ${jamStr}`;
}

export function parseOfficeJamLayanan(raw: string): {
  hariSelect: string;
  customDays: DayName[];
  timeRange: TimeRangeValue;
} {
  const text = (raw || '').trim();
  const timeRange = text
    ? parseJamRange(text)
    : { startHour: 8, startMinute: 0, endHour: 16, endMinute: 0 };
  const parsedDays = parseDaysFromHariString(text);

  if (parsedDays.length === 7 || text.toLowerCase().includes('setiap hari')) {
    return {
      hariSelect: EVERYDAY_VALUE,
      customDays: [...DAYS_ORDER],
      timeRange,
    };
  }

  if (parsedDays.length === 0) {
    return {
      hariSelect: 'Senin–Jumat',
      customDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
      timeRange,
    };
  }

  const compact = formatDaysCompact(parsedDays);
  if (isOperationalPresetValue(compact)) {
    return {
      hariSelect: compact,
      customDays: parsedDays,
      timeRange,
    };
  }

  return {
    hariSelect: CUSTOM_HARI_VALUE,
    customDays: parsedDays,
    timeRange,
  };
}
