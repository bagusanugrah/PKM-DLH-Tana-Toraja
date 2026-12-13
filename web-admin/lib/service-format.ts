export type BiayaMode = 'gratis' | 'paid' | 'perda' | 'lab';

export const ONLINE_SERVICE_TEMPAT = 'Online via Dashboard Warga DLH Tana Toraja';

export const BIAYA_MODE_OPTIONS: Array<{ value: BiayaMode; label: string }> = [
  { value: 'gratis', label: 'Gratis (Tidak Dipungut Biaya)' },
  { value: 'paid', label: 'Berbayar (Tarif Tetap Rupiah)' },
  { value: 'perda', label: 'Sesuai Peraturan Daerah (Retribusi)' },
  { value: 'lab', label: 'Sesuai Tarif Uji Laboratorium' },
];

export const CUSTOM_LAMA_VALUE = '__custom__';

export const LAMA_PROSES_PRESETS: Array<{ value: string; label: string }> = [
  { value: 'Hari yang sama (Selesai di tempat)', label: 'Hari yang sama (Selesai di tempat)' },
  { value: '1 hari kerja', label: '1 hari kerja' },
  { value: '1–3 hari kerja', label: '1–3 hari kerja' },
  { value: '3 hari kerja', label: '3 hari kerja' },
  { value: '3–5 hari kerja', label: '3–5 hari kerja' },
  { value: '5 hari kerja', label: '5 hari kerja' },
  { value: '7 hari kerja', label: '7 hari kerja' },
  { value: '7–14 hari kerja', label: '7–14 hari kerja' },
  { value: '14 hari kerja', label: '14 hari kerja' },
  { value: '30 hari kerja', label: '30 hari kerja' },
];

export const LAMA_UNIT_OPTIONS = [
  'jam',
  'hari kerja',
  'hari kalender',
  'minggu',
  'bulan',
] as const;

export type LamaUnit = (typeof LAMA_UNIT_OPTIONS)[number];

export function formatRupiahDigits(digitsOnly: string): string {
  const clean = digitsOnly.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!clean) return '';
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatBiayaValue(mode: BiayaMode, amountDigits: string): string {
  switch (mode) {
    case 'gratis':
      return 'Gratis (Tidak dipungut biaya)';
    case 'paid': {
      const formatted = formatRupiahDigits(amountDigits);
      return formatted ? `Rp ${formatted}` : '';
    }
    case 'perda':
      return 'Sesuai Peraturan Daerah tentang Retribusi Jasa Umum Pelayanan Persampahan';
    case 'lab':
      return 'Sesuai tarif pengujian laboratorium yang berlaku';
  }
}

export function parseBiayaValue(raw: string): { mode: BiayaMode; amountDigits: string } {
  const text = (raw || '').trim();
  const lower = text.toLowerCase();

  if (!text || lower.includes('gratis')) {
    return { mode: 'gratis', amountDigits: '' };
  }
  if (lower.includes('peraturan daerah') || lower.includes('perda') || lower.includes('retribusi')) {
    return { mode: 'perda', amountDigits: '' };
  }
  if (lower.includes('laboratorium')) {
    return { mode: 'lab', amountDigits: '' };
  }

  const digits = text.replace(/\D/g, '');
  if (digits && Number(digits) > 0) {
    return { mode: 'paid', amountDigits: digits.replace(/^0+(?=\d)/, '') };
  }

  return { mode: 'gratis', amountDigits: '' };
}

export function formatLamaProsesValue(
  selectedPreset: string,
  customCountDigits: string,
  customUnit: LamaUnit
): string {
  if (selectedPreset !== CUSTOM_LAMA_VALUE) {
    return selectedPreset;
  }
  const cleanNum = Number(customCountDigits.replace(/\D/g, ''));
  if (!Number.isFinite(cleanNum) || cleanNum <= 0) return '';
  return `${cleanNum} ${customUnit}`;
}

export function parseLamaProsesValue(raw: string): {
  preset: string;
  customCount: string;
  customUnit: LamaUnit;
} {
  const text = (raw || '').trim();
  if (!text) {
    return { preset: '3 hari kerja', customCount: '3', customUnit: 'hari kerja' };
  }

  const exactPreset = LAMA_PROSES_PRESETS.find(
    (p) => p.value.toLowerCase() === text.toLowerCase()
  );
  if (exactPreset) {
    return { preset: exactPreset.value, customCount: '3', customUnit: 'hari kerja' };
  }

  // Cocokkan teks seed yang memiliki penjelasan tambahan di belakangnya, mis. "1–3 hari kerja (...)"
  const matchedRangePreset = LAMA_PROSES_PRESETS.find((p) =>
    text.toLowerCase().startsWith(p.value.toLowerCase())
  );
  if (matchedRangePreset) {
    return {
      preset: matchedRangePreset.value,
      customCount: '3',
      customUnit: 'hari kerja',
    };
  }

  // Ekstrak angka + satuan pertama jika ada
  const match = text.match(/(\d+)\s*(jam|hari kerja|hari kalender|hari|minggu|bulan)/i);
  if (match) {
    const count = String(Math.max(1, Number(match[1])));
    const unitRaw = match[2].toLowerCase();
    const mappedUnit: LamaUnit =
      unitRaw === 'hari'
        ? 'hari kerja'
        : ((LAMA_UNIT_OPTIONS.find((u) => u === unitRaw) || 'hari kerja') as LamaUnit);

    const candidate = `${count} ${mappedUnit}`;
    const candidatePreset = LAMA_PROSES_PRESETS.find((p) => p.value === candidate);
    if (candidatePreset) {
      return { preset: candidatePreset.value, customCount: count, customUnit: mappedUnit };
    }
    return { preset: CUSTOM_LAMA_VALUE, customCount: count, customUnit: mappedUnit };
  }

  return { preset: '3 hari kerja', customCount: '3', customUnit: 'hari kerja' };
}
