'use client';

import { useState } from 'react';
import {
  Download,
  UploadCloud,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  X,
  FileArchive,
  Lock,
  Trash2,
  HardDrive,
} from 'lucide-react';

interface BackupSummary {
  createdAt: string;
  createdBy: string;
  reason: 'manual' | 'pre-reset';
  projectRef: string;
  counts: Record<string, number>;
  storageFilesCount: number;
}

const TABLE_LABELS: Record<string, string> = {
  site_settings: 'Profil & Pengaturan Situs',
  schedules: 'Jadwal Angkut Sampah',
  locations: 'Lokasi TPS / Bank Sampah',
  services: 'Daftar Layanan Publik',
  announcements: 'Pengumuman Dinas',
  faqs: 'FAQ Warga',
  citizen_users: 'Akun Masyarakat',
  complaints: 'Pengaduan Warga',
  service_submissions: 'Pengajuan Layanan Online',
  chat_messages: 'Pesan Chat Warga–Admin',
};

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function BackupResetPage() {
  // Export state
  const [exporting, setExporting] = useState(false);

  // Restore state
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifiedSummary, setVerifiedSummary] = useState<BackupSummary | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [restoring, setRestoring] = useState(false);

  // Reset modal state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetAcknowledge, setResetAcknowledge] = useState(false);
  const [resetAdminAccount, setResetAdminAccount] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetStepMsg, setResetStepMsg] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Orphan Storage audit & prune state
  const [scanningOrphans, setScanningOrphans] = useState(false);
  const [pruningOrphans, setPruningOrphans] = useState(false);
  const [orphanReport, setOrphanReport] = useState<{
    totalOrphansFound: number;
    totalDeleted: number;
    scannedBuckets: Record<
      string,
      {
        totalObjects: number;
        referencedObjects: number;
        orphanPaths: string[];
        deletedPaths: string[];
      }
    >;
  } | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleExportBackup = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/admin/backup/export?reason=manual');
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        showToast('error', json.error || 'Gagal membuat file backup ZIP.');
        return;
      }

      const blob = await res.blob();
      const filename =
        res.headers.get('X-Backup-Filename') || `dlh-toraja-backup-${Date.now()}.zip`;
      triggerBlobDownload(blob, filename);
      showToast('success', `Backup terverifikasi berhasil diunduh (${filename}).`);
    } catch {
      showToast('error', 'Gagal terhubung ke server saat membuat backup.');
    } finally {
      setExporting(false);
    }
  };

  const handleSelectRestoreFile = async (file: File | null) => {
    setRestoreFile(file);
    setVerifiedSummary(null);
    setRestoreError(null);
    setRestoreConfirmText('');
    if (!file) return;

    setVerifying(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mode', 'verify');
      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.valid) {
        setRestoreError(json.error || 'File backup ditolak oleh verifikasi keamanan.');
        return;
      }
      setVerifiedSummary(json.summary);
    } catch {
      setRestoreError('Gagal memeriksa file backup.');
    } finally {
      setVerifying(false);
    }
  };

  const handleExecuteRestore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreFile || !verifiedSummary) return;
    if (restoreConfirmText.trim() !== 'RESTORE BACKUP') {
      setRestoreError('Ketik RESTORE BACKUP dengan tepat untuk melanjutkan.');
      return;
    }

    setRestoring(true);
    setRestoreError(null);
    try {
      const fd = new FormData();
      fd.append('file', restoreFile);
      fd.append('mode', 'execute');
      fd.append('confirmText', restoreConfirmText.trim());

      const res = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setRestoreError(json.error || 'Gagal memulihkan data dari backup.');
        return;
      }

      setRestoreFile(null);
      setVerifiedSummary(null);
      setRestoreConfirmText('');
      window.location.replace('/login?reason=restore');
      return;
    } catch {
      setRestoreError('Gagal terhubung ke server saat proses restore.');
    } finally {
      setRestoring(false);
    }
  };

  const openResetModal = () => {
    setResetAcknowledge(false);
    setResetAdminAccount(false);
    setResetConfirmText('');
    setResetStepMsg(null);
    setResetError(null);
    setResetModalOpen(true);
  };

  const handleExecuteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetAcknowledge) {
      setResetError('Centang kotak pernyataan konfirmasi terlebih dahulu.');
      return;
    }
    if (resetConfirmText.trim() !== 'RESET DATA DEFAULT') {
      setResetError('Ketik RESET DATA DEFAULT dengan tepat untuk melanjutkan.');
      return;
    }

    setResetting(true);
    setResetError(null);

    try {
      // Tahap 1 WAJIB: Backup otomatis terlebih dahulu sebelum menghapus apa pun
      setResetStepMsg('Tahap 1/2: Membuat & mengunduh backup otomatis sebelum reset...');
      const exportRes = await fetch('/api/admin/backup/export?reason=pre-reset');
      if (!exportRes.ok) {
        const errJson = await exportRes.json().catch(() => ({}));
        setResetError(
          errJson.error ||
            'Backup otomatis sebelum reset gagal. Proses reset dibatalkan demi keamanan data.'
        );
        setResetStepMsg(null);
        return;
      }

      const backupToken = exportRes.headers.get('X-Backup-Token') || '';
      const filename =
        exportRes.headers.get('X-Backup-Filename') ||
        `dlh-toraja-pre-reset-backup-${Date.now()}.zip`;
      const blob = await exportRes.blob();

      if (!backupToken || blob.size === 0) {
        setResetError(
          'Token verifikasi backup pra-reset tidak valid atau file kosong. Proses reset dibatalkan.'
        );
        setResetStepMsg(null);
        return;
      }

      triggerBlobDownload(blob, filename);

      // Tahap 2: Jalankan Reset database dengan menyertakan backupToken terverifikasi
      setResetStepMsg('Tahap 2/2: Menghapus data baru & mengembalikan data default...');
      const resetRes = await fetch('/api/admin/backup/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmText: resetConfirmText.trim(),
          backupToken,
          resetAdminAccount,
        }),
      });
      const resetJson = await resetRes.json();
      if (!resetRes.ok) {
        setResetError(resetJson.error || 'Gagal mereset database.');
        setResetStepMsg(null);
        return;
      }

      setResetModalOpen(false);
      setResetStepMsg(null);

      window.location.replace('/login?reason=reset');
      return;
    } catch {
      setResetError('Terjadi kesalahan jaringan. Proses reset dihentikan.');
      setResetStepMsg(null);
    } finally {
      setResetting(false);
    }
  };

  const handleAuditStorage = async (dryRun: boolean) => {
    if (dryRun) setScanningOrphans(true);
    else setPruningOrphans(true);
    try {
      const res = await fetch('/api/admin/backup/prune-storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('error', json.error || 'Gagal memeriksa bucket storage.');
        return;
      }
      setOrphanReport(json);
      if (dryRun) {
        showToast(
          'success',
          json.totalOrphansFound === 0
            ? 'Semua file di bucket storage bersih dan terhubung ke database.'
            : `Ditemukan ${json.totalOrphansFound} file yatim di bucket yang sudah tidak tercatat di database.`
        );
      } else {
        showToast(
          'success',
          json.totalDeleted === 0
            ? 'Tidak ada file yatim yang perlu dihapus.'
            : `${json.totalDeleted} file yatim berhasil dihapus permanen dari bucket storage.`
        );
      }
    } catch {
      showToast('error', 'Gagal terhubung ke server saat memeriksa bucket storage.');
    } finally {
      setScanningOrphans(false);
      setPruningOrphans(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Backup, Restore &amp; Reset Sistem</h1>
        <p className="text-sm text-gray-600 mt-1">
          Unduh arsip backup terverifikasi dalam format <strong>.zip</strong>, pulihkan dari backup resmi, atau reset seluruh data ke kondisi default awal.
        </p>
      </div>

      {toast && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
            toast.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
              : 'bg-red-50 border-red-300 text-red-900'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* BAGIAN 1: BACKUP ZIP */}
      <section className="p-6 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-brand font-extrabold text-base">
              <FileArchive className="w-5 h-5" />
              <h2>1. Backup Data &amp; Berkas (.zip)</h2>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">
              Mengekspor seluruh data (Pengaduan, Pengajuan Layanan, Chat, Akun Warga, Jadwal, Lokasi, Layanan, Pengumuman, FAQ, Profil Dinas) beserta seluruh file lampiran di Supabase Storage menjadi 1 file <strong>.zip</strong> bertanda tangan digital (<code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">HMAC-SHA256</code> + <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">SHA-256</code>).
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportBackup}
            disabled={exporting}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11 shadow-sm whitespace-nowrap"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>{exporting ? 'Menyiapkan Backup...' : 'Download Backup (.zip)'}</span>
          </button>
        </div>
      </section>

      {/* BAGIAN 2: RESTORE KETAT */}
      <section className="p-6 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-gray-900 font-extrabold text-base">
            <ShieldCheck className="w-5 h-5 text-brand" />
            <h2>2. Restore dari File Backup Resmi (.zip)</h2>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">
            Sistem menerapkan validasi kriptografi ketat: arsip wajib berekstensi <strong>.zip</strong> asli hasil fitur Backup sistem ini, cocok dengan project Supabase ini, serta lolos verifikasi tanda tangan <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">SIGNATURE.sig</code> dan checksum tiap file. File ZIP lain atau file yang sudah dimodifikasi manual akan langsung ditolak.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-gray-50 border border-dashed border-gray-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-gray-700">
            {restoreFile ? (
              <span className="font-semibold text-gray-900">
                File dipilih: {restoreFile.name} ({Math.max(1, Math.round(restoreFile.size / 1024))} KB)
              </span>
            ) : (
              <span>Pilih file <strong>.zip</strong> hasil backup resmi DLH Tana Toraja (maks. 50 MB).</span>
            )}
          </div>
          <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-brand text-brand hover:bg-brand/5 text-xs font-bold min-h-11 cursor-pointer whitespace-nowrap bg-white">
            {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
            <span>{verifying ? 'Memverifikasi...' : 'Pilih & Verifikasi File (.zip)'}</span>
            <input
              type="file"
              accept=".zip"
              disabled={verifying || restoring}
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                handleSelectRestoreFile(f);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        {restoreError && (
          <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-900 flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block">Verifikasi File Backup Gagal</strong>
              <span>{restoreError}</span>
            </div>
          </div>
        )}

        {verifiedSummary && (
          <form onSubmit={handleExecuteRestore} className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-4">
            <div className="flex items-start gap-2.5 text-emerald-950">
              <ShieldCheck className="w-5 h-5 text-emerald-700 flex-shrink-0 mt-0.5" />
              <div className="text-sm space-y-1">
                <strong className="block text-base">File Backup Terverifikasi Asli &amp; Utuh</strong>
                <p className="text-xs text-emerald-900">
                  Dibuat pada{' '}
                  <strong>
                    {new Intl.DateTimeFormat('id-ID', {
                      dateStyle: 'long',
                      timeStyle: 'short',
                      timeZone: 'Asia/Makassar',
                    }).format(new Date(verifiedSummary.createdAt))}{' '}
                    WITA
                  </strong>{' '}
                  oleh <strong>{verifiedSummary.createdBy}</strong> (Mode:{' '}
                  {verifiedSummary.reason === 'pre-reset' ? 'Backup Otomatis Pra-Reset' : 'Backup Manual'})
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {Object.entries(verifiedSummary.counts).map(([tbl, count]) => (
                <div key={tbl} className="p-2.5 rounded-lg bg-white border border-emerald-200 text-xs">
                  <span className="block text-gray-500 truncate">{TABLE_LABELS[tbl] || tbl}</span>
                  <span className="text-sm font-extrabold text-gray-900">{count} baris</span>
                </div>
              ))}
              <div className="p-2.5 rounded-lg bg-white border border-emerald-200 text-xs">
                <span className="block text-gray-500 truncate">Berkas Storage</span>
                <span className="text-sm font-extrabold text-gray-900">
                  {verifiedSummary.storageFilesCount} file
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-200 space-y-3">
              <p className="text-xs text-emerald-900 font-medium">
                Catatan: Setelah restore selesai, seluruh sesi akun warga maupun admin yang sedang login otomatis dikeluarkan dan diminta masuk kembali.
              </p>
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Ketik <code className="bg-white px-1.5 py-0.5 rounded border">RESTORE BACKUP</code> untuk menimpa data saat ini dengan isi backup:
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={restoreConfirmText}
                    onChange={(e) => setRestoreConfirmText(e.target.value)}
                    placeholder="RESTORE BACKUP"
                    className="sm:w-72 px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-mono min-h-11"
                  />
                  <button
                    type="submit"
                    disabled={restoring || restoreConfirmText.trim() !== 'RESTORE BACKUP'}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-bold min-h-11"
                  >
                    {restoring && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{restoring ? 'Memulihkan Data...' : 'Pulihkan Data Sekarang'}</span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* BAGIAN 3: RESET KE DATA DEFAULT */}
      <section className="p-6 bg-red-50/60 rounded-2xl border border-red-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-red-800 font-extrabold text-base">
              <RotateCcw className="w-5 h-5" />
              <h2>3. Reset Sistem ke Data Default Awal</h2>
            </div>
            <p className="text-sm text-red-900/90 leading-relaxed max-w-2xl">
              Menghapus seluruh data baru (pengaduan warga, pengajuan layanan online, chat, akun warga, berkas upload di storage, serta perubahan jadwal/lokasi/layanan/pengumuman/FAQ/profil) dan mengembalikan data bawaan awal DLH Tana Toraja.
            </p>
            <p className="text-xs font-bold text-red-800 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              <span>
                Demi keamanan, sistem wajib melakukan backup otomatis (.zip) dan meminta konfirmasi sebelum reset dijalankan.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={openResetModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-bold min-h-11 shadow-sm whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset ke Default</span>
          </button>
        </div>
      </section>

      {/* BAGIAN 4: AUDIT & BERSIHKAN FILE YATIM STORAGE */}
      <section className="p-6 bg-white rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-gray-900 font-extrabold text-base">
              <HardDrive className="w-5 h-5 text-brand" />
              <h2>4. Audit &amp; Bersihkan File Yatim Storage</h2>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">
              Memeriksa seluruh bucket Supabase Storage (<code className="text-xs bg-gray-100 px-1 rounded">complaint-photos</code>, <code className="text-xs bg-gray-100 px-1 rounded">service-attachments</code>, <code className="text-xs bg-gray-100 px-1 rounded">service-results</code>) dan menghapus file yang sudah tidak tercatat/terhubung di mana pun di database.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleAuditStorage(true)}
              disabled={scanningOrphans || pruningOrphans}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 text-sm font-bold min-h-11"
            >
              {scanningOrphans ? <Loader2 className="w-4 h-4 animate-spin" /> : <HardDrive className="w-4 h-4" />}
              <span>{scanningOrphans ? 'Memindai...' : 'Scan File Yatim'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAuditStorage(false)}
              disabled={scanningOrphans || pruningOrphans}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-60 text-white text-sm font-bold min-h-11"
            >
              {pruningOrphans ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>{pruningOrphans ? 'Membersihkan...' : 'Bersihkan File Yatim'}</span>
            </button>
          </div>
        </div>

        {orphanReport && (
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {Object.entries(orphanReport.scannedBuckets).map(([bucketName, info]) => (
                <div key={bucketName} className="p-3 rounded-lg bg-white border border-gray-200 space-y-1">
                  <span className="font-mono font-bold text-gray-900 block">{bucketName}</span>
                  <div className="text-gray-600">
                    Total objek: <strong>{info.totalObjects}</strong> &bull; Terhubung DB: <strong>{info.referencedObjects}</strong>
                  </div>
                  <div className={info.orphanPaths.length > 0 ? 'text-amber-800 font-bold' : 'text-emerald-700 font-semibold'}>
                    {orphanReport.totalDeleted > 0
                      ? `Dihapus: ${info.deletedPaths.length} file`
                      : `File yatim: ${info.orphanPaths.length} file`}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* MODAL KONFIRMASI RESET */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-red-200 overflow-hidden">
            <div className="px-6 py-4 bg-red-50 border-b border-red-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5" />
                <h2 className="text-lg font-extrabold">Konfirmasi Reset Data Default</h2>
              </div>
              <button
                type="button"
                disabled={resetting}
                onClick={() => setResetModalOpen(false)}
                className="p-2 rounded-lg hover:bg-red-100 disabled:opacity-40"
              >
                <X className="w-5 h-5 text-red-900" />
              </button>
            </div>

            <form onSubmit={handleExecuteReset} className="p-6 space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
                <p className="font-bold text-sm">Tindakan yang akan dilakukan secara berurutan:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>
                    <strong>Backup Otomatis:</strong> Sistem mengunduh arsip backup <code className="bg-white px-1 rounded border">.zip</code> kondisi saat ini ke perangkat Anda terlebih dahulu.
                  </li>
                  <li>
                    <strong>Hapus Data Baru:</strong> Seluruh pengaduan, pengajuan layanan, pesan chat, akun masyarakat, token OTP, dan file lampiran storage dihapus permanen.
                  </li>
                  <li>
                    <strong>Pulihkan Default:</strong> Profil dinas, jadwal, lokasi TPS, layanan, pengumuman, dan FAQ dikembalikan ke data seed bawaan.
                  </li>
                  <li>
                    <strong>Logout Semua Akun:</strong> Seluruh sesi akun yang sedang aktif (warga maupun admin) otomatis dikeluarkan dan diminta login ulang.
                  </li>
                </ol>
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetAdminAccount}
                  disabled={resetting}
                  onChange={(e) => setResetAdminAccount(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-red-600"
                />
                <span>
                  Juga reset akun admin ke default awal (<code className="bg-white px-1 rounded border">admin@dlh-toraja.local</code> / <code className="bg-white px-1 rounded border">AdminDLH2026!</code>) — biarkan tidak tercentang agar login &amp; email admin Anda saat ini tetap aman.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs font-semibold text-gray-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetAcknowledge}
                  disabled={resetting}
                  onChange={(e) => setResetAcknowledge(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded text-red-600"
                />
                <span>
                  Saya yakin ingin mereset seluruh data baru ke default awal dan memahami proses ini diawali dengan unduhan backup otomatis.
                </span>
              </label>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Ketik frasa konfirmasi <code className="bg-gray-100 px-1.5 py-0.5 rounded border">RESET DATA DEFAULT</code>:
                </label>
                <input
                  type="text"
                  required
                  disabled={resetting}
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  placeholder="RESET DATA DEFAULT"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm font-mono min-h-11"
                />
              </div>

              {resetStepMsg && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-700 flex-shrink-0" />
                  <span>{resetStepMsg}</span>
                </div>
              )}

              {resetError && (
                <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {resetError}
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={resetting}
                  onClick={() => setResetModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-semibold min-h-11 disabled:opacity-40"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    resetting ||
                    !resetAcknowledge ||
                    resetConfirmText.trim() !== 'RESET DATA DEFAULT'
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-sm font-bold min-h-11"
                >
                  {resetting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RotateCcw className="w-4 h-4" />
                  )}
                  <span>{resetting ? 'Memproses Backup & Reset...' : 'Backup & Reset Sekarang'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
