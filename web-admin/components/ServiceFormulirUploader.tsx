'use client';

import { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  Trash2,
  ExternalLink,
  Loader2,
  Plus,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Link2,
} from 'lucide-react';
import type { ServiceFormFile } from '../lib/service-types';

interface ServiceFormulirUploaderProps {
  files: ServiceFormFile[];
  onChange: (next: ServiceFormFile[]) => void;
  onTrackUploadedUrl?: (url: string) => void;
  onDiscardUploadedUrl?: (url: string) => void;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function buildDefaultLabel(fileName: string, size?: number): string {
  const parts = fileName.split('.');
  const ext = parts.length > 1 ? parts.pop()?.toUpperCase() : '';
  const baseName = parts.join('.').replace(/[-_]+/g, ' ').trim() || 'Formulir Layanan';
  const sizeText = formatFileSize(size);
  const meta = [ext, sizeText].filter(Boolean).join(', ');
  return meta ? `${baseName} (${meta})` : baseName;
}

export function ServiceFormulirUploader({
  files,
  onChange,
  onTrackUploadedUrl,
  onDiscardUploadedUrl,
}: ServiceFormulirUploaderProps) {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploadSingleFile = async (file: File): Promise<ServiceFormFile | null> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/services/upload-formulir', {
      method: 'POST',
      body: fd,
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || `Gagal mengunggah ${file.name}.`);
    }
    return {
      id: `form_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      url: json.url,
      fileName: json.fileName,
      size: json.size,
      label: buildDefaultLabel(json.fileName, json.size),
    };
  };

  const handleMultiUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);
    setUploading(true);
    try {
      const uploaded: ServiceFormFile[] = [];
      for (const file of Array.from(fileList)) {
        const item = await uploadSingleFile(file);
        if (item) {
          onTrackUploadedUrl?.(item.url);
          uploaded.push(item);
        }
      }
      if (uploaded.length > 0) {
        onChange([...files, ...uploaded]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah berkas.');
    } finally {
      setUploading(false);
      if (multiInputRef.current) multiInputRef.current.value = '';
    }
  };

  const handleReplaceFile = async (id: string, file: File) => {
    setUploadError(null);
    setReplacingId(id);
    try {
      const previous = files.find((f) => f.id === id);
      const item = await uploadSingleFile(file);
      if (item) {
        onTrackUploadedUrl?.(item.url);
        if (previous?.url) {
          onDiscardUploadedUrl?.(previous.url);
        }
        onChange(
          files.map((f) =>
            f.id === id
              ? {
                  ...f,
                  url: item.url,
                  fileName: item.fileName,
                  size: item.size,
                  label: f.label.trim() ? f.label : item.label,
                }
              : f
          )
        );
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengganti berkas.');
    } finally {
      setReplacingId(null);
    }
  };

  const updateItem = (id: string, patch: Partial<ServiceFormFile>) => {
    onChange(files.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeItem = (id: string) => {
    const target = files.find((f) => f.id === id);
    if (target?.url) {
      onDiscardUploadedUrl?.(target.url);
    }
    onChange(files.filter((f) => f.id !== id));
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const addManualLink = () => {
    onChange([
      ...files,
      {
        id: `link_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        label: '',
        url: '',
      },
    ]);
  };

  return (
    <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <span className="block text-sm font-extrabold text-gray-900">
            Berkas / Formulir Unduhan untuk Pemohon (Opsional)
          </span>
          <p className="text-xs text-gray-600 mt-0.5">
            Tidak wajib diisi jika layanan <strong>full online</strong> tanpa formulir kertas. Bisa unggah{' '}
            <strong>lebih dari 1 file</strong> sekaligus (PDF, Word, Excel, atau Gambar, maks. 10 MB/file).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold min-h-10 cursor-pointer shadow-sm transition-colors">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>{uploading ? 'Mengunggah...' : 'Upload Berkas'}</span>
            <input
              ref={multiInputRef}
              type="file"
              multiple
              disabled={uploading}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
              className="hidden"
              onChange={(e) => handleMultiUpload(e.target.files)}
            />
          </label>
          <button
            type="button"
            onClick={addManualLink}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-xs font-semibold text-gray-700 min-h-10"
            title="Tambahkan tautan URL dokumen secara manual (opsional)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Link URL</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}

      {files.length === 0 ? (
        <div className="p-4 rounded-lg bg-white border border-dashed border-gray-300 text-center text-xs text-gray-500">
          Belum ada berkas unduhan — layanan akan tampil tanpa tombol unduh formulir kertas (cocok untuk layanan full online).
        </div>
      ) : (
        <div className="space-y-3">
          {files.map((item, idx) => {
            const isReplacing = replacingId === item.id;
            return (
              <div
                key={item.id}
                className="p-3.5 bg-white rounded-xl border border-gray-200 shadow-sm space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-md bg-brand/10 text-brand text-xs font-extrabold flex items-center justify-center flex-shrink-0">
                      {idx + 1}
                    </span>
                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline truncate"
                      >
                        <FileText className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">
                          {item.fileName || item.url}
                        </span>
                        {item.size ? (
                          <span className="text-gray-500 font-normal flex-shrink-0">
                            ({formatFileSize(item.size)})
                          </span>
                        ) : null}
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Tautan manual atau upload file di bawah</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-30"
                      title="Geser ke atas"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === files.length - 1}
                      className="p-1.5 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-30"
                      title="Geser ke bawah"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50"
                      title="Hapus berkas ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Label Tombol Unduh di Halaman Publik
                    </label>
                    <input
                      type="text"
                      value={item.label}
                      onChange={(e) => updateItem(item.id, { label: e.target.value })}
                      placeholder="Contoh: Formulir Permohonan SPPL (PDF)"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 text-xs min-h-10"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      File / URL Dokumen
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.url}
                        onChange={(e) => updateItem(item.id, { url: e.target.value })}
                        placeholder="https://... atau upload file"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-gray-300 text-xs min-h-10"
                      />
                      <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-brand text-brand hover:bg-brand/5 text-xs font-bold min-h-10 cursor-pointer whitespace-nowrap">
                        {isReplacing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-3.5 h-3.5" />
                        )}
                        <span>{item.url ? 'Ganti' : 'Upload'}</span>
                        <input
                          type="file"
                          disabled={isReplacing}
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleReplaceFile(item.id, f);
                            e.currentTarget.value = '';
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
