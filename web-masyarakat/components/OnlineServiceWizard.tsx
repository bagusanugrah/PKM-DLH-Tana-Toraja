'use client';

import { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  UploadCloud,
  Loader2,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Send,
  ExternalLink,
  Download,
} from 'lucide-react';
import type { ExtendedLayanan } from '../lib/services';
import { normalizeServiceFormulirFiles, type ServiceStepConfig } from '../lib/service-types';
import { notifyCitizenSessionInvalid } from '../lib/citizen-session-client';

export interface FileAnswer {
  url: string;
  name: string;
  size?: number;
}

interface OnlineServiceWizardProps {
  service: ExtendedLayanan;
  initialStepData?: Record<string, Record<string, unknown>>;
  submissionId?: string;
  onCancel: () => void;
  onSuccess: (registrationNumber: string) => void;
}

export function OnlineServiceWizard({
  service,
  initialStepData = {},
  submissionId,
  onCancel,
  onSuccess,
}: OnlineServiceWizardProps) {
  const steps: ServiceStepConfig[] = Array.isArray(service.onlineSteps)
    ? service.onlineSteps
    : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const [stepData, setStepData] = useState<Record<string, Record<string, unknown>>>(initialStepData);
  const [uploadingFieldKey, setUploadingFieldKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unsavedUploadUrlsRef = useRef<Set<string>>(new Set());

  const deleteUnsavedUploads = (urls: string[]) => {
    const clean = urls.filter(Boolean);
    if (clean.length === 0) return;
    void fetch('/api/citizen/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: clean }),
    }).catch(() => null);
  };

  const handleCancelWizard = () => {
    const remaining = Array.from(unsavedUploadUrlsRef.current);
    unsavedUploadUrlsRef.current.clear();
    if (remaining.length > 0) {
      deleteUnsavedUploads(remaining);
    }
    onCancel();
  };

  const currentStep = steps[activeIndex];

  const updateFieldValue = (stepId: string, fieldId: string, value: unknown) => {
    setStepData((prev) => ({
      ...prev,
      [stepId]: {
        ...(prev[stepId] || {}),
        [fieldId]: value,
      },
    }));
  };

  const handleFileUpload = async (stepId: string, fieldId: string, file: File) => {
    const key = `${stepId}:${fieldId}`;
    setUploadingFieldKey(key);
    setError(null);
    try {
      const previousVal = stepData[stepId]?.[fieldId] as FileAnswer | undefined;
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/citizen/upload', { method: 'POST', body: fd });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal mengunggah berkas.');
        return;
      }
      unsavedUploadUrlsRef.current.add(json.url);
      if (previousVal?.url && unsavedUploadUrlsRef.current.has(previousVal.url)) {
        unsavedUploadUrlsRef.current.delete(previousVal.url);
        deleteUnsavedUploads([previousVal.url]);
      }
      updateFieldValue(stepId, fieldId, {
        url: json.url,
        name: json.name,
        size: json.size,
      });
    } catch {
      setError('Gagal terhubung saat mengunggah berkas.');
    } finally {
      setUploadingFieldKey(null);
    }
  };

  const validateCurrentStep = (): boolean => {
    if (!currentStep || currentStep.type !== 'form' || !currentStep.fields) return true;
    const answers = stepData[currentStep.id] || {};
    for (const field of currentStep.fields) {
      if (field.required) {
        const val = answers[field.id];
        const empty =
          val === undefined ||
          val === null ||
          (typeof val === 'string' && val.trim() === '') ||
          (typeof val === 'object' && !('url' in val));
        if (empty) {
          setError(`Kolom "${field.label}" wajib diisi sebelum melanjutkan.`);
          return false;
        }
      }
    }
    return true;
  };

  const handleNext = () => {
    setError(null);
    if (!validateCurrentStep()) return;
    setActiveIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handleSubmit = async () => {
    setError(null);
    for (const step of steps) {
      if (step.type === 'form' && step.fields) {
        const answers = stepData[step.id] || {};
        for (const field of step.fields) {
          if (field.required) {
            const val = answers[field.id];
            const empty =
              val === undefined ||
              val === null ||
              (typeof val === 'string' && val.trim() === '') ||
              (typeof val === 'object' && !('url' in val));
            if (empty) {
              setError(`Kolom "${field.label}" pada tahap "${step.title}" wajib diisi.`);
              return;
            }
          }
        }
      }
    }

    setSubmitting(true);
    try {
      const url = '/api/citizen/submissions';
      const method = submissionId ? 'PATCH' : 'POST';
      const payload = submissionId
        ? { submissionId, stepData }
        : { serviceId: service.dbId, stepData };

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Gagal mengirim pengajuan layanan.');
        return;
      }
      unsavedUploadUrlsRef.current.clear();
      onSuccess(json.data?.registration_number || '');
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (steps.length === 0) {
    return (
      <div className="p-6 bg-white rounded-xl border border-gray-200 space-y-4">
        <p className="text-sm text-gray-700">
          Alur formulir online untuk layanan ini belum dikonfigurasi oleh admin.
        </p>
        <button type="button" onClick={handleCancelWizard} className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-semibold min-h-11">
          Kembali
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-5 sm:p-6 bg-brand-surface border-b border-brand/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">
            {submissionId ? 'Perbaikan Pengajuan Layanan' : 'Pengajuan Layanan Online'}
          </span>
          <h3 className="text-xl font-extrabold text-gray-900 mt-0.5">{service.nama}</h3>
        </div>
        <button
          type="button"
          onClick={handleCancelWizard}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-800 min-h-11 w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar</span>
        </button>
      </div>

      {/* Stepper Indicator */}
      <div className="px-5 sm:px-6 py-4 bg-gray-50 border-b border-gray-200 overflow-x-auto">
        <ol className="flex items-center gap-2 min-w-max">
          {steps.map((s, idx) => {
            const active = idx === activeIndex;
            const passed = idx < activeIndex;
            return (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-colors min-h-9 ${
                    active
                      ? 'bg-brand text-white shadow-sm'
                      : passed
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-white border border-gray-300 text-gray-600'
                  }`}
                >
                  <span>{idx + 1}.</span>
                  <span>{s.title}</span>
                </button>
                {idx < steps.length - 1 && <span className="text-gray-400">&rarr;</span>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {(() => {
          const attachments = normalizeServiceFormulirFiles(
            service.formulirFiles,
            service.formulirUrl,
            service.formulirNama
          );
          if (attachments.length === 0) return null;
          return (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <p className="text-xs font-bold text-amber-900">
                Berkas / Formulir Pendukung untuk Diunduh ({attachments.length} file):
              </p>
              <div className="flex flex-wrap gap-2">
                {attachments.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-xs font-semibold text-amber-950 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-brand flex-shrink-0" />
                    <span>{file.label}</span>
                  </a>
                ))}
              </div>
            </div>
          );
        })()}

        {error && (
          <div role="alert" className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {currentStep && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand/10 text-brand uppercase">
                Tahap {activeIndex + 1} dari {steps.length} —{' '}
                {currentStep.type === 'info'
                  ? 'Informasi'
                  : currentStep.type === 'form'
                  ? 'Formulir Isian'
                  : 'Proses & Penerbitan'}
              </span>
            </div>

            <h4 className="text-lg font-bold text-gray-900">{currentStep.title}</h4>

            {currentStep.content && (
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {currentStep.content}
              </div>
            )}

            {/* Custom Dynamic Form Fields */}
            {currentStep.type === 'form' && currentStep.fields && (
              <div className="space-y-4 pt-2">
                {currentStep.fields.map((field) => {
                  const val = (stepData[currentStep.id] || {})[field.id];
                  const uploadKey = `${currentStep.id}:${field.id}`;
                  const isUploading = uploadingFieldKey === uploadKey;

                  return (
                    <div key={field.id} className="space-y-1.5">
                      <label className="block text-sm font-bold text-gray-900">
                        {field.label}{' '}
                        {field.required && <span className="text-red-600">*</span>}
                      </label>
                      {field.helpText && (
                        <p className="text-xs text-gray-500">{field.helpText}</p>
                      )}

                      {field.type === 'text' && (
                        <input
                          type="text"
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            updateFieldValue(currentStep.id, field.id, e.target.value)
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11 focus:ring-2 focus:ring-brand"
                        />
                      )}

                      {field.type === 'number' && (
                        <input
                          type="number"
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            updateFieldValue(currentStep.id, field.id, e.target.value)
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11 focus:ring-2 focus:ring-brand"
                        />
                      )}

                      {field.type === 'date' && (
                        <input
                          type="date"
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            updateFieldValue(currentStep.id, field.id, e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11 focus:ring-2 focus:ring-brand"
                        />
                      )}

                      {field.type === 'textarea' && (
                        <textarea
                          rows={4}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            updateFieldValue(currentStep.id, field.id, e.target.value)
                          }
                          placeholder={field.placeholder || ''}
                          className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm focus:ring-2 focus:ring-brand"
                        />
                      )}

                      {field.type === 'select' && (
                        <select
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            updateFieldValue(currentStep.id, field.id, e.target.value)
                          }
                          className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11 focus:ring-2 focus:ring-brand"
                        >
                          <option value="">-- Pilih salah satu --</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}

                      {field.type === 'file' && (
                        <div className="space-y-2">
                          {val && typeof val === 'object' && 'url' in val ? (
                            <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                                <a
                                  href={String((val as FileAnswer).url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-sm font-semibold text-emerald-900 hover:underline truncate inline-flex items-center gap-1"
                                >
                                  <span className="truncate">{(val as FileAnswer).name}</span>
                                  <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
                                </a>
                              </div>
                              <label className="text-xs font-bold text-brand hover:underline cursor-pointer">
                                Ganti Berkas
                                <input
                                  type="file"
                                  accept=".pdf,image/jpeg,image/png,image/webp"
                                  className="sr-only"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) handleFileUpload(currentStep.id, field.id, f);
                                  }}
                                />
                              </label>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-2 p-4 rounded-xl border-2 border-dashed border-gray-300 hover:border-brand bg-gray-50 cursor-pointer text-sm font-semibold text-gray-700">
                              {isUploading ? (
                                <>
                                  <Loader2 className="w-5 h-5 animate-spin text-brand" />
                                  <span>Mengunggah berkas...</span>
                                </>
                              ) : (
                                <>
                                  <UploadCloud className="w-5 h-5 text-brand" />
                                  <span>Unggah Berkas (PDF / JPG / PNG, Maks. 10 MB)</span>
                                </>
                              )}
                              <input
                                type="file"
                                disabled={isUploading}
                                accept=".pdf,image/jpeg,image/png,image/webp"
                                className="sr-only"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleFileUpload(currentStep.id, field.id, f);
                                }}
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {currentStep.type === 'status' && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-sm text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                <div>
                  <strong className="block">Tahap Verifikasi &amp; Persetujuan Petugas DLH</strong>
                  <span>
                    Setelah Anda menekan tombol <strong>Kirim Pengajuan</strong>, tahap ini akan ditinjau oleh petugas DLH. Anda dapat memantau status dan mengunduh surat hasil di Dashboard Warga.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-4 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
            disabled={activeIndex === 0}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 text-sm font-semibold min-h-11"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Tahap Sebelumnya</span>
          </button>

          {activeIndex < steps.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11"
            >
              <span>Lanjut ke Tahap Berikutnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || uploadingFieldKey !== null}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold min-h-11 shadow-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{submissionId ? 'Kirim Perbaikan Pengajuan' : 'Kirim Pengajuan Layanan'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
