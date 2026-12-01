export type CustomFieldType = 'text' | 'textarea' | 'file' | 'number' | 'date' | 'select';

export interface CustomFormField {
  id: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  placeholder?: string;
  helpText?: string;
  options?: string[];
}

export interface ServiceFormFile {
  id: string;
  label: string;
  url: string;
  fileName?: string;
  size?: number;
}

export interface ServiceStepConfig {
  id: string;
  title: string;
  type: 'info' | 'form' | 'status';
  content: string;
  fields?: CustomFormField[];
}

export function sanitizeFormulirFiles(raw: unknown): ServiceFormFile[] {
  if (!Array.isArray(raw)) return [];
  const result: ServiceFormFile[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const url = typeof obj.url === 'string' ? obj.url.trim() : '';
    if (!url) continue;
    const fileName = typeof obj.fileName === 'string' ? obj.fileName.trim() : undefined;
    const labelRaw = typeof obj.label === 'string' ? obj.label.trim() : '';
    const label = labelRaw || fileName || `Formulir Layanan ${result.length + 1}`;
    const id =
      typeof obj.id === 'string' && obj.id.trim()
        ? obj.id.trim()
        : `formulir-${Date.now()}-${i}`;
    const size =
      typeof obj.size === 'number' && Number.isFinite(obj.size) && obj.size > 0
        ? obj.size
        : undefined;
    result.push({ id, label, url, ...(fileName ? { fileName } : {}), ...(size ? { size } : {}) });
  }
  return result;
}

export function normalizeServiceFormulirFiles(
  rawFiles: unknown,
  legacyUrl?: string | null,
  legacyLabel?: string | null
): ServiceFormFile[] {
  const cleaned = sanitizeFormulirFiles(rawFiles);
  if (cleaned.length > 0) return cleaned;
  const trimmedUrl = (legacyUrl || '').trim();
  if (!trimmedUrl) return [];
  return [
    {
      id: 'formulir-1',
      url: trimmedUrl,
      label: (legacyLabel || '').trim() || 'Unduh Formulir Layanan',
    },
  ];
}
