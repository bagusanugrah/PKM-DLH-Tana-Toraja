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

export function normalizeServiceFormulirFiles(
  rawFiles: unknown,
  legacyUrl?: string | null,
  legacyLabel?: string | null
): ServiceFormFile[] {
  if (Array.isArray(rawFiles) && rawFiles.length > 0) {
    const cleaned: ServiceFormFile[] = [];
    for (let i = 0; i < rawFiles.length; i++) {
      const item = rawFiles[i];
      if (!item || typeof item !== 'object') continue;
      const obj = item as Record<string, unknown>;
      const url = typeof obj.url === 'string' ? obj.url.trim() : '';
      if (!url) continue;
      const fileName = typeof obj.fileName === 'string' ? obj.fileName.trim() : undefined;
      const label =
        (typeof obj.label === 'string' ? obj.label.trim() : '') ||
        fileName ||
        `Unduh Formulir ${cleaned.length + 1}`;
      cleaned.push({
        id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `formulir-${i + 1}`,
        url,
        label,
        ...(fileName ? { fileName } : {}),
        ...(typeof obj.size === 'number' && obj.size > 0 ? { size: obj.size } : {}),
      });
    }
    if (cleaned.length > 0) return cleaned;
  }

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
