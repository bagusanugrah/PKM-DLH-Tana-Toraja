'use client';

import { Plus, Trash2, ArrowUp, ArrowDown, Layers, FileText, Info, CheckCircle2 } from 'lucide-react';
import type { CustomFieldType, CustomFormField, ServiceStepConfig } from '../lib/service-types';

interface OnlineServiceBuilderProps {
  steps: ServiceStepConfig[];
  onChange: (nextSteps: ServiceStepConfig[]) => void;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const FIELD_TYPES: { value: CustomFieldType; label: string }[] = [
  { value: 'text', label: 'Teks Singkat (Text)' },
  { value: 'textarea', label: 'Teks Panjang (Long Text)' },
  { value: 'file', label: 'Upload Berkas (PDF / Gambar)' },
  { value: 'number', label: 'Angka' },
  { value: 'date', label: 'Tanggal' },
  { value: 'select', label: 'Dropdown Pilihan' },
];

export function OnlineServiceBuilder({ steps, onChange }: OnlineServiceBuilderProps) {
  const addStep = (type: ServiceStepConfig['type']) => {
    const newStep: ServiceStepConfig = {
      id: makeId('step'),
      title: '',
      type,
      content: '',
      fields:
        type === 'form'
          ? [
              {
                id: makeId('field'),
                label: '',
                type: 'text',
                required: true,
                placeholder: '',
              },
            ]
          : undefined,
    };
    onChange([...steps, newStep]);
  };

  const updateStep = (index: number, patch: Partial<ServiceStepConfig>) => {
    const next = [...steps];
    next[index] = { ...next[index], ...patch };
    if (patch.type === 'form' && !next[index].fields) {
      next[index].fields = [];
    }
    onChange(next);
  };

  const removeStep = (index: number) => {
    onChange(steps.filter((_, i) => i !== index));
  };

  const moveStep = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= steps.length) return;
    const next = [...steps];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const addField = (stepIndex: number) => {
    const step = steps[stepIndex];
    const currentFields = step.fields || [];
    const nextField: CustomFormField = {
      id: makeId('field'),
      label: '',
      type: 'text',
      required: true,
      placeholder: '',
    };
    updateStep(stepIndex, { fields: [...currentFields, nextField] });
  };

  const updateField = (stepIndex: number, fieldIndex: number, patch: Partial<CustomFormField>) => {
    const step = steps[stepIndex];
    const fields = [...(step.fields || [])];
    fields[fieldIndex] = { ...fields[fieldIndex], ...patch };
    updateStep(stepIndex, { fields });
  };

  const removeField = (stepIndex: number, fieldIndex: number) => {
    const step = steps[stepIndex];
    const fields = (step.fields || []).filter((_, i) => i !== fieldIndex);
    updateStep(stepIndex, { fields });
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-brand-surface border border-brand/25 space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand" />
          <span>Perancang Alur &amp; Formulir Layanan Online (Custom)</span>
        </h3>
        <p className="text-xs text-gray-600 mt-1">
          Susun langkah apa saja yang akan dilewati masyarakat di Dashboard Warga: bisa berupa <strong>Info</strong>, <strong>Formulir Custom</strong> (text, long text, upload berkas, dll.), maupun <strong>Status / Penerbitan Surat</strong>.
        </p>
      </div>

      {steps.length === 0 ? (
        <div className="p-6 bg-white rounded-xl border border-dashed border-gray-300 text-center text-sm text-gray-500">
          Belum ada tahap alur. Tambahkan tahap di bawah ini!
        </div>
      ) : (
        <div className="space-y-4">
          {steps.map((step, sIdx) => (
            <div key={step.id} className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm space-y-3">
              {/* Step Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-brand text-white text-xs font-extrabold flex items-center justify-center">
                    {sIdx + 1}
                  </span>
                  <span className="text-xs font-bold uppercase px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800">
                    {step.type === 'info'
                      ? 'Informasi'
                      : step.type === 'form'
                      ? 'Formulir Custom'
                      : 'Status / Verifikasi'}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveStep(sIdx, -1)}
                    disabled={sIdx === 0}
                    className="p-1.5 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-30"
                    title="Geser ke atas"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveStep(sIdx, 1)}
                    disabled={sIdx === steps.length - 1}
                    className="p-1.5 rounded border border-gray-200 hover:bg-gray-100 disabled:opacity-30"
                    title="Geser ke bawah"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeStep(sIdx)}
                    className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50"
                    title="Hapus tahap ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">Judul Tahap</label>
                  <input
                    type="text"
                    required
                    value={step.title}
                    onChange={(e) => updateStep(sIdx, { title: e.target.value })}
                    placeholder={
                      step.type === 'info'
                        ? `Contoh: Tahap ${sIdx + 1}: Informasi & Ketentuan`
                        : step.type === 'form'
                        ? `Contoh: Tahap ${sIdx + 1}: Formulir Pendaftaran`
                        : `Contoh: Tahap ${sIdx + 1}: Verifikasi & Penerbitan`
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tipe Tahap</label>
                  <select
                    value={step.type}
                    onChange={(e) =>
                      updateStep(sIdx, {
                        type: e.target.value as ServiceStepConfig['type'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                  >
                    <option value="info">Sekedar Info / Panduan</option>
                    <option value="form">Formulir Isian Custom</option>
                    <option value="status">Status / Verifikasi Admin</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Isi Teks / Penjelasan Tahap Ini
                </label>
                <textarea
                  rows={2}
                  value={step.content}
                  onChange={(e) => updateStep(sIdx, { content: e.target.value })}
                  placeholder="Tulis informasi, petunjuk pengisian, atau keterangan status tahap ini..."
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm"
                />
              </div>

              {/* Form Fields Builder when step.type === 'form' */}
              {step.type === 'form' && (
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase text-gray-800">
                      Daftar Kolom Formulir ({(step.fields || []).length})
                    </span>
                    <button
                      type="button"
                      onClick={() => addField(sIdx)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand text-white text-xs font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Field</span>
                    </button>
                  </div>

                  {(step.fields || []).length === 0 ? (
                    <p className="text-xs text-gray-500">Belum ada field isian. Klik Tambah Field.</p>
                  ) : (
                    <div className="space-y-3">
                      {(step.fields || []).map((field, fIdx) => (
                        <div key={field.id} className="p-3 bg-white rounded-lg border border-gray-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-brand">Field #{fIdx + 1}</span>
                            <button
                              type="button"
                              onClick={() => removeField(sIdx, fIdx)}
                              className="text-xs text-red-700 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Hapus Field
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 mb-0.5">
                                Label Pertanyaan / Berkas
                              </label>
                              <input
                                type="text"
                                required
                                value={field.label}
                                onChange={(e) =>
                                  updateField(sIdx, fIdx, { label: e.target.value })
                                }
                                placeholder="Contoh: Nama Pemohon / Surat Permohonan"
                                className="w-full px-2.5 py-2 rounded border border-gray-300 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 mb-0.5">
                                Jenis Input
                              </label>
                              <select
                                value={field.type}
                                onChange={(e) =>
                                  updateField(sIdx, fIdx, {
                                    type: e.target.value as CustomFieldType,
                                  })
                                }
                                className="w-full px-2.5 py-2 rounded border border-gray-300 bg-white text-xs"
                              >
                                {FIELD_TYPES.map((ft) => (
                                  <option key={ft.value} value={ft.value}>
                                    {ft.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 mb-0.5">
                                Placeholder / Contoh (Opsional)
                              </label>
                              <input
                                type="text"
                                value={field.placeholder || ''}
                                onChange={(e) =>
                                  updateField(sIdx, fIdx, { placeholder: e.target.value })
                                }
                                placeholder="Contoh: Masukkan nama lengkap sesuai KTP"
                                className="w-full px-2.5 py-2 rounded border border-gray-300 text-xs"
                              />
                            </div>
                            <div className="flex items-end pb-1">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={field.required}
                                  onChange={(e) =>
                                    updateField(sIdx, fIdx, { required: e.target.checked })
                                  }
                                  className="w-4 h-4 rounded text-brand"
                                />
                                <span>Wajib Diisi / Diunggah</span>
                              </label>
                            </div>
                          </div>

                          {field.type === 'select' && (
                            <div>
                              <label className="block text-[11px] font-bold text-gray-600 mb-0.5">
                                Daftar Pilihan (pisahkan dengan koma)
                              </label>
                              <input
                                type="text"
                                value={(field.options || []).join(', ')}
                                onChange={(e) =>
                                  updateField(sIdx, fIdx, {
                                    options: e.target.value
                                      .split(',')
                                      .map((s) => s.trim())
                                      .filter(Boolean),
                                  })
                                }
                                placeholder="Pilihan A, Pilihan B, Pilihan C"
                                className="w-full px-2.5 py-2 rounded border border-gray-300 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Step Action Buttons */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => addStep('info')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 min-h-11"
        >
          <Info className="w-4 h-4 text-blue-600" />
          <span>+ Tahap Info</span>
        </button>
        <button
          type="button"
          onClick={() => addStep('form')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-brand bg-white hover:bg-brand/5 text-xs font-bold text-brand min-h-11"
        >
          <FileText className="w-4 h-4" />
          <span>+ Tahap Formulir Custom</span>
        </button>
        <button
          type="button"
          onClick={() => addStep('status')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-400 bg-white hover:bg-emerald-50 text-xs font-bold text-emerald-800 min-h-11"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>+ Tahap Status / Penerbitan</span>
        </button>
      </div>
    </div>
  );
}
