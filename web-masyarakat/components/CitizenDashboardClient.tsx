'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  MessageSquareWarning,
  Briefcase,
  UserCog,
  Plus,
  LogOut,
  MessageCircle,
  Download,
  Loader2,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  UploadCloud,
  X,
  Search,
  FileEdit,
  RefreshCw,
  Mail,
  Send,
  KeyRound,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import type { CitizenUserSession } from '../lib/citizen-auth';
import type { ExtendedLayanan } from '../lib/services';
import type { ServiceStepConfig } from '../lib/service-types';
import { daftarJenisMasalah } from '../content/jenisMasalah';
import { getValidCoordinates } from '../lib/toraja-bounds';
import { Pagination } from './Pagination';
import { ChatPanel } from './ChatPanel';
import { OnlineServiceWizard } from './OnlineServiceWizard';
import { ComplaintMapPicker } from './ComplaintMapPicker';
import { notifyCitizenSessionInvalid } from '../lib/citizen-session-client';

interface ComplaintItem {
  id: string;
  registration_number: string;
  source: 'web' | 'dashboard';
  problem_type: string;
  kecamatan: string;
  location_detail: string;
  location_lat: number | null;
  location_lng: number | null;
  description: string;
  photo_url: string | null;
  status: 'Baru' | 'Diproses' | 'Selesai' | 'Ditolak';
  assigned_officer: string;
  resolution_note: string;
  resolved_at: string | null;
  created_at: string;
}

interface SubmissionItem {
  id: string;
  registration_number: string;
  service_id: string;
  status: 'Menunggu' | 'Diproses' | 'Perlu Perbaikan' | 'Disetujui' | 'Ditolak';
  step_data: Record<string, Record<string, unknown>>;
  step_statuses: Record<string, string>;
  admin_note: string;
  assigned_officer: string;
  result_document_url: string | null;
  result_document_name: string | null;
  approved_at: string | null;
  created_at: string;
  service?: {
    id: string;
    slug: string;
    nama: string;
    deskripsi: string;
    biaya: string;
    lama_proses: string;
    requires_result_document: boolean;
    online_steps: ServiceStepConfig[];
  };
}

interface CitizenDashboardClientProps {
  initialUser: CitizenUserSession;
  onlineServices: ExtendedLayanan[];
}

export function CitizenDashboardClient({
  initialUser,
  onlineServices,
}: CitizenDashboardClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const initialTab =
    initialTabParam === 'layanan'
      ? 'layanan'
      : initialTabParam === 'profil'
        ? 'profil'
        : 'pengaduan';
  const preselectedServiceId = searchParams.get('service');

  const [user, setUser] = useState<CitizenUserSession>(initialUser);
  const [activeTab, setActiveTab] = useState<'pengaduan' | 'layanan' | 'profil'>(initialTab);

  // Complaints state + pagination
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [cTotal, setCTotal] = useState(0);
  const [cPage, setCPage] = useState(1);
  const [cLimit, setCLimit] = useState(10);
  const [cStatus, setCStatus] = useState('Semua');
  const [cSearch, setCSearch] = useState('');
  const [cLoading, setCLoading] = useState(true);
  const [cRefreshing, setCRefreshing] = useState(false);
  const [openChatComplaintId, setOpenChatComplaintId] = useState<string | null>(null);

  // New complaint inside dashboard
  const [showNewComplaint, setShowNewComplaint] = useState(false);
  const [problemType, setProblemType] = useState(daftarJenisMasalah[0]?.label || '');
  const [kecamatan, setKecamatan] = useState(initialUser.kecamatan || 'Makale');
  const [locationDetail, setLocationDetail] = useState('');
  const [locationLat, setLocationLat] = useState<number | null>(null);
  const [locationLng, setLocationLng] = useState<number | null>(null);
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [sendingComplaint, setSendingComplaint] = useState(false);

  // Submissions state + pagination
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [sTotal, setSTotal] = useState(0);
  const [sPage, setSPage] = useState(1);
  const [sLimit, setSLimit] = useState(10);
  const [sStatus, setSStatus] = useState('Semua');
  const [sSearch, setSSearch] = useState('');
  const [sLoading, setSLoading] = useState(true);
  const [sRefreshing, setSRefreshing] = useState(false);
  const [openChatSubmissionId, setOpenChatSubmissionId] = useState<string | null>(null);

  // Active wizard (new or revise)
  const [wizardService, setWizardService] = useState<ExtendedLayanan | null>(() => {
    if (preselectedServiceId) {
      return onlineServices.find((s) => s.dbId === preselectedServiceId) || null;
    }
    return null;
  });
  const [reviseSubmission, setReviseSubmission] = useState<SubmissionItem | null>(null);

  // Profile edit
  const [pNama, setPNama] = useState(initialUser.nama);
  const [pPhone, setPPhone] = useState(initialUser.phone);
  const [pKecamatan, setPKecamatan] = useState(initialUser.kecamatan);
  const [pAlamat, setPAlamat] = useState(initialUser.alamat);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Email change + OTP
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailOtpId, setEmailOtpId] = useState<string | null>(null);
  const [emailOtpTarget, setEmailOtpTarget] = useState('');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [requestingEmailOtp, setRequestingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const loadComplaints = async (silent = false) => {
    if (silent) {
      setCRefreshing(true);
    } else {
      setCLoading(true);
    }
    try {
      const p = new URLSearchParams({
        page: String(cPage),
        limit: String(cLimit),
        status: cStatus,
      });
      if (cSearch.trim()) p.set('q', cSearch.trim());
      const res = await fetch(`/api/citizen/complaints?${p.toString()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (res.ok) {
        setComplaints(json.data || []);
        setCTotal(json.total || 0);
      }
    } finally {
      if (silent) {
        setCRefreshing(false);
      } else {
        setCLoading(false);
      }
    }
  };

  const loadSubmissions = async (silent = false) => {
    if (silent) {
      setSRefreshing(true);
    } else {
      setSLoading(true);
    }
    try {
      const p = new URLSearchParams({
        page: String(sPage),
        limit: String(sLimit),
        status: sStatus,
      });
      if (sSearch.trim()) p.set('q', sSearch.trim());
      const res = await fetch(`/api/citizen/submissions?${p.toString()}`, {
        cache: 'no-store',
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (res.ok) {
        setSubmissions(json.data || []);
        setSTotal(json.total || 0);
      }
    } finally {
      if (silent) {
        setSRefreshing(false);
      } else {
        setSLoading(false);
      }
    }
  };

  useEffect(() => {
    loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cPage, cLimit, cStatus]);

  useEffect(() => {
    loadSubmissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sPage, sLimit, sStatus]);

  const handleLogout = async () => {
    await fetch('/api/citizen/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingComplaint(true);
    try {
      const fd = new FormData();
      fd.append('source', 'dashboard');
      fd.append('reporterName', user.nama);
      fd.append('reporterPhone', user.phone);
      fd.append('problemType', problemType);
      fd.append('kecamatan', kecamatan);
      fd.append('locationDetail', locationDetail);
      if (locationLat !== null && locationLng !== null) {
        fd.append('locationLat', String(locationLat));
        fd.append('locationLng', String(locationLng));
      }
      fd.append('description', description);
      fd.append('consentAccepted', 'true');
      if (photoFile) fd.append('photo', photoFile);

      const res = await fetch('/api/complaints', { method: 'POST', body: fd });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        showToast('error', json.error || 'Gagal mengirim pengaduan.');
        return;
      }

      setShowNewComplaint(false);
      setLocationDetail('');
      setLocationLat(null);
      setLocationLng(null);
      setDescription('');
      setPhotoFile(null);
      setCPage(1);
      showToast('success', `Pengaduan berhasil dikirim (${json.registrationNumber}).`);
      await loadComplaints();
    } finally {
      setSendingComplaint(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch('/api/citizen/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'profile',
          nama: pNama,
          phone: pPhone,
          kecamatan: pKecamatan,
          alamat: pAlamat,
        }),
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) return showToast('error', json.error);
      setUser(json.user);
      showToast('success', json.message);
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestingEmailOtp(true);
    try {
      const res = await fetch('/api/citizen/me/request-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newEmail,
          currentPassword: emailPassword,
        }),
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) return showToast('error', json.error);
      setEmailOtpId(json.otpId);
      setEmailOtpTarget(json.targetEmail);
      setEmailOtpCode('');
      showToast('success', json.message);
    } finally {
      setRequestingEmailOtp(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOtpId) return;
    setVerifyingEmailOtp(true);
    try {
      const res = await fetch('/api/citizen/me/verify-email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otpId: emailOtpId,
          otpCode: emailOtpCode,
        }),
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) return showToast('error', json.error);
      if (json.user) {
        setUser(json.user);
      }
      setEmailOtpId(null);
      setEmailOtpTarget('');
      setEmailOtpCode('');
      setNewEmail('');
      setEmailPassword('');
      showToast('success', json.message);
      router.refresh();
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      return showToast('error', 'Konfirmasi password baru tidak cocok.');
    }
    setSavingProfile(true);
    try {
      const res = await fetch('/api/citizen/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'password',
          currentPassword: curPass,
          newPassword: newPass,
          confirmPassword: confirmPass,
        }),
      });
      if (res.status === 401) {
        notifyCitizenSessionInvalid();
        return;
      }
      const json = await res.json();
      if (!res.ok) return showToast('error', json.error);
      setCurPass('');
      setNewPass('');
      setConfirmPass('');
      showToast('success', json.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '-';
    return (
      new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Asia/Makassar',
      }).format(new Date(iso)) + ' WITA'
    );
  };

  const statusBadge = (st: string) => {
    switch (st) {
      case 'Baru':
      case 'Menunggu':
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case 'Diproses':
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case 'Perlu Perbaikan':
        return 'bg-orange-100 text-orange-900 border-orange-300';
      case 'Selesai':
      case 'Disetujui':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case 'Ditolak':
        return 'bg-red-100 text-red-900 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="py-8 bg-gray-50 min-h-[80vh]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl space-y-6">
        {/* Top Welcome Banner */}
        <div className="p-6 bg-white rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Dashboard Akun Warga
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-0.5">
              Selamat Datang, {user.nama}
            </h1>
            <p className="text-sm text-gray-600 mt-0.5">
              {user.email} &bull; {user.phone}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-bold min-h-11 w-fit"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </div>

        {toast && (
          <div
            role="alert"
            className={`p-4 rounded-xl border text-sm flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-red-50 border-red-300 text-red-900'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('pengaduan')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold min-h-11 transition-colors ${
              activeTab === 'pengaduan'
                ? 'bg-brand text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <MessageSquareWarning className="w-4 h-4" />
            <span>Pengaduan Saya ({cTotal})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('layanan')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold min-h-11 transition-colors ${
              activeTab === 'layanan'
                ? 'bg-brand text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Layanan Online ({sTotal})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profil')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold min-h-11 transition-colors ${
              activeTab === 'profil'
                ? 'bg-brand text-white shadow-sm'
                : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <UserCog className="w-4 h-4" />
            <span>Profil Akun</span>
          </button>
        </div>

        {/* TAB 1: PENGADUAN SAYA */}
        {activeTab === 'pengaduan' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Pengaduan Lingkungan dari Dashboard
                </h2>
                <p className="text-sm text-gray-600">
                  Pantau progres laporan Anda dan gunakan fitur <strong>Chat Admin</strong> jika ada pertanyaan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadComplaints(true)}
                  disabled={cRefreshing}
                  className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 text-sm font-semibold min-h-11 shadow-sm"
                >
                  <RefreshCw className={`w-4 h-4 text-brand ${cRefreshing ? 'animate-spin' : ''}`} />
                  <span>{cRefreshing ? 'Memperbarui...' : 'Segarkan Data'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewComplaint(!showNewComplaint)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 w-fit shadow-sm"
                >
                  {showNewComplaint ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{showNewComplaint ? 'Tutup Form' : 'Buat Pengaduan Baru'}</span>
                </button>
              </div>
            </div>

            {showNewComplaint && (
              <form
                onSubmit={handleSubmitComplaint}
                className="p-6 bg-white rounded-2xl border-2 border-brand/30 shadow-sm space-y-4"
              >
                <h3 className="text-lg font-extrabold text-gray-900">
                  Kirim Pengaduan Baru (Terhubung ke Akun &amp; Chat Admin)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">Jenis Masalah *</label>
                    <select
                      value={problemType}
                      onChange={(e) => setProblemType(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 bg-white text-sm min-h-11"
                    >
                      {daftarJenisMasalah.map((j) => (
                        <option key={j.id} value={j.label}>
                          {j.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-800 mb-1">Kecamatan</label>
                    <input
                      type="text"
                      value={kecamatan}
                      onChange={(e) => setKecamatan(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Lokasi Detail / Patokan *</label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    value={locationDetail}
                    onChange={(e) => setLocationDetail(e.target.value)}
                    placeholder="Contoh: Depan Pasar Sentral Makale..."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                  />
                </div>
                <ComplaintMapPicker
                  lat={locationLat}
                  lng={locationLng}
                  onChange={(lat, lng, suggestedAddress) => {
                    setLocationLat(lat);
                    setLocationLng(lng);
                    if (suggestedAddress && !locationDetail.trim()) {
                      setLocationDetail(suggestedAddress);
                    }
                  }}
                  onClear={() => {
                    setLocationLat(null);
                    setLocationLng(null);
                  }}
                />
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Uraian Laporan *</label>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Jelaskan kondisi masalah..."
                    className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Foto Bukti (Opsional, Maks 5 MB)</label>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 cursor-pointer text-xs font-semibold min-h-11">
                    <UploadCloud className="w-4 h-4 text-brand" />
                    <span>{photoFile ? photoFile.name : 'Pilih Foto JPG/PNG/WEBP'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={sendingComplaint}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white font-bold text-sm min-h-11"
                >
                  {sendingComplaint && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Kirim Pengaduan</span>
                </button>
              </form>
            )}

            {/* Filter & Search */}
            <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
              <div className="flex flex-wrap gap-1.5">
                {['Semua', 'Baru', 'Diproses', 'Selesai', 'Ditolak'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setCStatus(st);
                      setCPage(1);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold min-h-11 sm:min-h-9 ${
                      cStatus === st
                        ? 'bg-brand text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setCPage(1);
                  loadComplaints();
                }}
                className="flex-1 flex gap-2"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={cSearch}
                    onChange={(e) => setCSearch(e.target.value)}
                    placeholder="Cari nomor reg atau lokasi..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11 sm:min-h-9"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-bold min-h-11 sm:min-h-9">
                  Cari
                </button>
              </form>
            </div>

            {cLoading ? (
              <div className="py-12 flex items-center justify-center gap-2 text-gray-600">
                <Loader2 className="w-5 h-5 animate-spin text-brand" />
                <span>Memuat riwayat pengaduan...</span>
              </div>
            ) : complaints.length === 0 ? (
              <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
                Belum ada pengaduan pada akun ini. Klik <strong>Buat Pengaduan Baru</strong> di atas untuk melapor.
              </div>
            ) : (
              <div className="space-y-4">
                {complaints.map((item) => {
                  const chatOpen = openChatComplaintId === item.id;
                  const coords = getValidCoordinates(item.location_lat, item.location_lng);
                  return (
                    <div key={item.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-sm font-extrabold text-brand">
                            {item.registration_number}
                          </span>
                          <span className="text-xs text-gray-500 block">
                            Dikirim: {formatDate(item.created_at)}
                          </span>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold border w-fit ${statusBadge(item.status)}`}>
                          {item.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-gray-900">{item.problem_type}</h3>
                        <p className="text-sm text-gray-700 mt-1">
                          <strong>Lokasi:</strong> {item.kecamatan ? `Kec. ${item.kecamatan} — ` : ''}
                          {item.location_detail}
                        </p>
                        {coords && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-mono text-xs bg-gray-50 px-2.5 py-1 rounded border border-gray-200 text-gray-700">
                              <MapPin className="w-3.5 h-3.5 text-brand" />
                              {coords.lat}, {coords.lng}
                            </span>
                            <a
                              href={coords.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand/10 hover:bg-brand/20 text-brand text-xs font-bold transition-colors"
                            >
                              <span>Buka Titik di Google Maps</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        )}
                        <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{item.description}</p>
                      </div>

                      {item.resolution_note && (
                        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm">
                          <span className="text-xs font-bold text-emerald-800 uppercase block">
                            Tindak Lanjut Petugas {item.assigned_officer ? `(${item.assigned_officer})` : ''}:
                          </span>
                          <p className="text-gray-800 mt-0.5 whitespace-pre-line">{item.resolution_note}</p>
                        </div>
                      )}

                      <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                        {item.photo_url ? (
                          <a
                            href={item.photo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-brand hover:underline"
                          >
                            Lihat Foto Bukti &rarr;
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">Tanpa lampiran foto</span>
                        )}

                        <button
                          type="button"
                          onClick={() => setOpenChatComplaintId(chatOpen ? null : item.id)}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold min-h-11 transition-colors ${
                            chatOpen
                              ? 'bg-gray-900 text-white'
                              : 'bg-brand/10 text-brand hover:bg-brand/20'
                          }`}
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>{chatOpen ? 'Tutup Chat Admin' : 'Chat dengan Admin'}</span>
                        </button>
                      </div>

                      {chatOpen && (
                        <ChatPanel
                          contextType="complaint"
                          refId={item.id}
                          title={`Chat Pengaduan ${item.registration_number}`}
                        />
                      )}
                    </div>
                  );
                })}

                <Pagination
                  page={cPage}
                  limit={cLimit}
                  total={cTotal}
                  onPageChange={setCPage}
                  onLimitChange={(next) => {
                    setCLimit(next);
                    setCPage(1);
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LAYANAN ONLINE */}
        {activeTab === 'layanan' && (
          <div className="space-y-6">
            {wizardService ? (
              <OnlineServiceWizard
                service={wizardService}
                initialStepData={reviseSubmission?.step_data || {}}
                submissionId={reviseSubmission?.id}
                onCancel={() => {
                  setWizardService(null);
                  setReviseSubmission(null);
                }}
                onSuccess={async (reg) => {
                  setWizardService(null);
                  setReviseSubmission(null);
                  setSPage(1);
                  showToast('success', `Pengajuan layanan berhasil dikirim (${reg}).`);
                  await loadSubmissions();
                }}
              />
            ) : (
              <>
                {/* Katalog Layanan Online */}
                <div className="space-y-3">
                  <h2 className="text-xl font-bold text-gray-900">
                    Pilih Layanan Online yang Tersedia
                  </h2>
                  {onlineServices.length === 0 ? (
                    <div className="p-6 bg-white rounded-xl border border-gray-200 text-sm text-gray-600">
                      Saat ini belum ada layanan yang dibuka dalam mode pengajuan online.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {onlineServices.map((srv) => (
                        <div key={srv.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                                Online ({srv.onlineSteps?.length || 0} Tahap)
                              </span>
                              <span className="text-xs text-gray-500">{srv.biaya}</span>
                            </div>
                            <h3 className="text-base font-bold text-gray-900">{srv.nama}</h3>
                            <p className="text-sm text-gray-600 mt-1">{srv.deskripsi}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setReviseSubmission(null);
                              setWizardService(srv);
                            }}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white text-sm font-bold min-h-11 w-full sm:w-fit"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Ajukan Layanan Ini</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Riwayat Pengajuan Layanan */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-gray-900">
                      Riwayat Pengajuan Layanan Saya
                    </h2>
                    <button
                      type="button"
                      onClick={() => void loadSubmissions(true)}
                      disabled={sRefreshing}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 text-gray-800 text-xs sm:text-sm font-semibold min-h-10 shadow-sm w-fit"
                    >
                      <RefreshCw className={`w-4 h-4 text-brand ${sRefreshing ? 'animate-spin' : ''}`} />
                      <span>{sRefreshing ? 'Memperbarui...' : 'Segarkan Data'}</span>
                    </button>
                  </div>

                  <div className="p-4 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {['Semua', 'Menunggu', 'Diproses', 'Perlu Perbaikan', 'Disetujui', 'Ditolak'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            setSStatus(st);
                            setSPage(1);
                          }}
                          className={`px-3 py-2 rounded-lg text-xs font-bold min-h-11 sm:min-h-9 ${
                            sStatus === st
                              ? 'bg-brand text-white'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        setSPage(1);
                        loadSubmissions();
                      }}
                      className="flex-1 flex gap-2"
                    >
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                        <input
                          type="text"
                          value={sSearch}
                          onChange={(e) => setSSearch(e.target.value)}
                          placeholder="Cari no. registrasi layanan..."
                          className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm min-h-11 sm:min-h-9"
                        />
                      </div>
                      <button type="submit" className="px-4 py-2 rounded-lg bg-gray-900 text-white text-xs font-bold min-h-11 sm:min-h-9">
                        Cari
                      </button>
                    </form>
                  </div>

                  {sLoading ? (
                    <div className="py-12 flex items-center justify-center gap-2 text-gray-600">
                      <Loader2 className="w-5 h-5 animate-spin text-brand" />
                      <span>Memuat pengajuan layanan...</span>
                    </div>
                  ) : submissions.length === 0 ? (
                    <div className="p-10 bg-white rounded-xl border border-dashed border-gray-300 text-center text-gray-500">
                      Belum ada pengajuan layanan online.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {submissions.map((sub) => {
                        const chatOpen = openChatSubmissionId === sub.id;
                        const steps = sub.service?.online_steps || [];

                        return (
                          <div key={sub.id} className="p-5 bg-white rounded-xl border border-gray-200 shadow-sm space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <span className="font-mono text-sm font-extrabold text-brand">
                                  {sub.registration_number}
                                </span>
                                <h3 className="text-base font-bold text-gray-900 mt-0.5">
                                  {sub.service?.nama || 'Layanan Online'}
                                </h3>
                                <span className="text-xs text-gray-500">
                                  Diajukan: {formatDate(sub.created_at)}
                                </span>
                              </div>
                              <span className={`px-3 py-1 rounded-full text-xs font-bold border w-fit ${statusBadge(sub.status)}`}>
                                {sub.status}
                              </span>
                            </div>

                            {/* Step Progress Chips */}
                            {steps.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {steps.map((st, idx) => {
                                  const stStatus = sub.step_statuses?.[st.id] || 'Menunggu';
                                  return (
                                    <span
                                      key={st.id}
                                      className="px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-200 text-xs text-gray-700"
                                    >
                                      <strong>{idx + 1}. {st.title}:</strong> {stStatus}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {sub.admin_note && (
                              <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-sm">
                                <span className="text-xs font-bold text-blue-900 uppercase block">
                                  Catatan Petugas {sub.assigned_officer ? `(${sub.assigned_officer})` : ''}:
                                </span>
                                <p className="text-gray-800 mt-0.5 whitespace-pre-line">{sub.admin_note}</p>
                              </div>
                            )}

                            {/* Surat Hasil jika Disetujui & diupload admin */}
                            {sub.result_document_url && (
                              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                  <CheckCircle2 className="w-5 h-5 text-emerald-700 flex-shrink-0" />
                                  <div>
                                    <span className="text-xs font-bold uppercase text-emerald-800 block">
                                      Dokumen / Surat Hasil Tersedia
                                    </span>
                                    <span className="text-sm font-semibold text-gray-900">
                                      {sub.result_document_name || 'Surat Persetujuan Resmi'}
                                    </span>
                                  </div>
                                </div>
                                <a
                                  href={sub.result_document_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold min-h-11"
                                >
                                  <Download className="w-4 h-4" />
                                  <span>Unduh Dokumen / Surat</span>
                                </a>
                              </div>
                            )}

                            <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2">
                              {sub.status === 'Perlu Perbaikan' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const matched = onlineServices.find((s) => s.dbId === sub.service_id);
                                    if (matched) {
                                      setReviseSubmission(sub);
                                      setWizardService(matched);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold min-h-11"
                                >
                                  <FileEdit className="w-4 h-4" />
                                  <span>Perbaiki Data / Berkas</span>
                                </button>
                              ) : (
                                <span className="text-xs text-gray-400">
                                  {sub.status === 'Ditolak'
                                    ? 'Pengajuan ditolak admin.'
                                    : sub.status === 'Disetujui'
                                    ? 'Pengajuan telah disetujui.'
                                    : 'Sedang dalam antrean/proses dinas.'}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => setOpenChatSubmissionId(chatOpen ? null : sub.id)}
                                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold min-h-11 transition-colors ${
                                  chatOpen
                                    ? 'bg-gray-900 text-white'
                                    : 'bg-brand/10 text-brand hover:bg-brand/20'
                                }`}
                              >
                                <MessageCircle className="w-4 h-4" />
                                <span>{chatOpen ? 'Tutup Chat Admin' : 'Chat dengan Admin'}</span>
                              </button>
                            </div>

                            {chatOpen && (
                              <ChatPanel
                                contextType="service_submission"
                                refId={sub.id}
                                title={`Chat Layanan ${sub.registration_number}`}
                              />
                            )}
                          </div>
                        );
                      })}

                      <Pagination
                        page={sPage}
                        limit={sLimit}
                        total={sTotal}
                        onPageChange={setSPage}
                        onLimitChange={(next) => {
                          setSLimit(next);
                          setSPage(1);
                        }}
                      />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: PROFIL AKUN */}
        {activeTab === 'profil' && (
          <div className="space-y-6">
            {/* Ganti Email Akun Warga (Wajib OTP Email Baru) */}
            <section className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-brand-surface text-brand mt-0.5">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Ganti Email Akun (Wajib Verifikasi OTP)
                    </h2>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Email hanya akan berubah setelah kode OTP 6 digit yang dikirim ke alamat email baru berhasil diverifikasi.
                    </p>
                  </div>
                </div>
                <div className="text-xs bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 shrink-0">
                  <span className="text-gray-500 block">Email aktif saat ini:</span>
                  <span className="font-bold text-gray-900">{user.email}</span>
                </div>
              </div>

              {!emailOtpId ? (
                <form onSubmit={handleRequestEmailOtp} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-800 mb-1">
                        Alamat Email Baru
                      </label>
                      <input
                        type="email"
                        required
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="email.baru@gmail.com"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-800 mb-1">
                        Konfirmasi Password Saat Ini
                      </label>
                      <input
                        type="password"
                        required
                        value={emailPassword}
                        onChange={(e) => setEmailPassword(e.target.value)}
                        placeholder="Masukkan password akun Anda saat ini"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={requestingEmailOtp}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11"
                  >
                    {requestingEmailOtp ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Kirim Kode OTP ke Email Baru</span>
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={handleVerifyEmailOtp}
                  className="p-5 rounded-xl bg-brand-surface border border-brand/30 space-y-4"
                >
                  <div>
                    <span className="text-xs font-bold uppercase text-brand block">
                      Langkah 2 dari 2: Verifikasi OTP Email Baru
                    </span>
                    <p className="text-sm text-gray-800 mt-1">
                      Masukkan 6 digit kode OTP yang telah dikirim ke{' '}
                      <strong>{emailOtpTarget}</strong> (berlaku 10 menit, maksimal 5x percobaan).
                    </p>
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                      Jika email kode OTP belum terlihat di Kotak Masuk (Inbox), silakan periksa folder{' '}
                      <strong>Spam</strong> atau <strong>Junk</strong>.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="\d{6}"
                      maxLength={6}
                      required
                      value={emailOtpCode}
                      onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6 digit kode OTP"
                      className="sm:w-56 px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-center font-mono text-lg font-bold tracking-widest min-h-11"
                    />
                    <button
                      type="submit"
                      disabled={verifyingEmailOtp || emailOtpCode.length !== 6}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light disabled:opacity-60 text-white text-sm font-bold min-h-11"
                    >
                      {verifyingEmailOtp && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>Verifikasi &amp; Simpan Email</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailOtpId(null);
                        setEmailOtpTarget('');
                        setEmailOtpCode('');
                      }}
                      className="px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-sm font-semibold text-gray-700 min-h-11"
                    >
                      Batalkan
                    </button>
                  </div>
                </form>
              )}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleSaveProfile} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4">
                <h2 className="text-lg font-bold text-gray-900 border-b pb-2">Data Diri Akun Warga</h2>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">
                    Email Terdaftar (Diubah lewat OTP di atas)
                  </label>
                  <input type="email" disabled value={user.email} className="w-full px-3 py-2.5 rounded-lg border border-gray-200 bg-gray-100 text-gray-600 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Nama Lengkap</label>
                  <input type="text" required value={pNama} onChange={(e) => setPNama(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Nomor HP / WA</label>
                  <input type="tel" required value={pPhone} onChange={(e) => setPPhone(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Kecamatan</label>
                  <input type="text" value={pKecamatan} onChange={(e) => setPKecamatan(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Alamat</label>
                  <input type="text" value={pAlamat} onChange={(e) => setPAlamat(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <button type="submit" disabled={savingProfile} className="px-5 py-2.5 rounded-lg bg-brand hover:bg-brand-light text-white font-bold text-sm min-h-11">
                  Simpan Profil
                </button>
              </form>

              <form onSubmit={handleChangePassword} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 space-y-4 h-fit">
                <div className="flex items-center gap-2 border-b pb-2">
                  <KeyRound className="w-5 h-5 text-brand" />
                  <h2 className="text-lg font-bold text-gray-900">Ubah Password Akun</h2>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Password Saat Ini</label>
                  <input type="password" required value={curPass} onChange={(e) => setCurPass(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Password Baru (Min. 8 karakter)</label>
                  <input type="password" required minLength={8} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm min-h-11" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-1">Konfirmasi Password Baru</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder="Ketik ulang password baru"
                    className={`w-full px-3 py-2.5 rounded-lg border text-sm min-h-11 ${
                      confirmPass && newPass !== confirmPass
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-gray-300'
                    }`}
                  />
                  {confirmPass && newPass !== confirmPass && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      Konfirmasi password tidak sama dengan password baru.
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingProfile || (Boolean(confirmPass) && newPass !== confirmPass)}
                  className="px-5 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-60 text-white font-bold text-sm min-h-11"
                >
                  Perbarui Password
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
