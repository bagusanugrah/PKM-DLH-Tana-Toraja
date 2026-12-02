import nodemailer from 'nodemailer';
import { getSupabaseServer } from './supabase';

export interface ComplaintNotificationPayload {
  registrationNumber: string;
  reporterName: string;
  reporterPhone: string;
  problemType: string;
  kecamatan: string;
  locationDetail: string;
  locationLat?: number | null;
  locationLng?: number | null;
  description: string;
  photoUrl?: string | null;
  createdAt: string;
  source?: 'web' | 'dashboard';
}

export function isSmtpConfigured(): boolean {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  return Boolean(user && pass && !user.includes('your-gmail') && !pass.includes('your-16-char'));
}

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || '465');
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();

  return {
    transporter: nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    }),
    from: process.env.SMTP_FROM?.trim() || `DLH Tana Toraja <${user}>`,
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function getActiveAdminEmail(): Promise<{ email: string; isDefault: boolean } | null> {
  const supabase = getSupabaseServer();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('admin_users')
    .select('email, is_default_email')
    .order('is_default_email', { ascending: true })
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data?.email) {
    return null;
  }

  return {
    email: data.email,
    isDefault: Boolean(data.is_default_email),
  };
}

export async function sendNewComplaintNotification(
  payload: ComplaintNotificationPayload
): Promise<{ sent: boolean; reason?: string }> {
  if (!isSmtpConfigured()) {
    return { sent: false, reason: 'SMTP belum dikonfigurasi di .env' };
  }

  const adminTarget = await getActiveAdminEmail();
  if (!adminTarget) {
    return { sent: false, reason: 'Email admin belum ditemukan di Supabase' };
  }

  if (adminTarget.isDefault || adminTarget.email.endsWith('.local')) {
    return {
      sent: false,
      reason: 'Email admin masih menggunakan alamat dummy default (.local)',
    };
  }

  const { transporter, from } = getTransporter();
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_APP_URL?.trim() || '';
  const sourceLabel = payload.source === 'dashboard' ? 'Dashboard Warga (Punya Akun & Chat)' : 'Web Publik (Tanpa Akun)';

  const subject = `[Pengaduan Baru #${payload.registrationNumber}] ${payload.problemType}`;

  const adminButtonHtml = adminUrl
    ? `<p style="margin-top:20px;"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#1F6B4A;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;">Buka Dashboard Admin DLH</a></p>`
    : '';

  const photoHtml = payload.photoUrl
    ? `<p><strong>Foto Bukti:</strong> <a href="${escapeHtml(payload.photoUrl)}">Lihat Foto Bukti</a></p>`
    : '<p><strong>Foto Bukti:</strong> Tidak dilampirkan</p>';

  const hasCoords =
    typeof payload.locationLat === 'number' &&
    typeof payload.locationLng === 'number' &&
    Number.isFinite(payload.locationLat) &&
    Number.isFinite(payload.locationLng);
  const gmapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${payload.locationLat},${payload.locationLng}`
    : '';
  const coordsHtml = hasCoords
    ? `<tr><td style="padding:6px 0;color:#4b5563;"><strong>Titik Peta</strong></td><td><a href="${escapeHtml(gmapsUrl)}" style="color:#1F6B4A;font-weight:bold;">Buka Lokasi di Google Maps (${payload.locationLat}, ${payload.locationLng})</a></td></tr>`
    : '';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#1F6B4A;color:#ffffff;padding:16px 20px;">
        <h2 style="margin:0;font-size:18px;">Laporan Pengaduan Lingkungan Baru</h2>
        <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Nomor Registrasi: <strong>${escapeHtml(payload.registrationNumber)}</strong></p>
      </div>
      <div style="padding:20px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:6px 0;width:150px;color:#4b5563;"><strong>Sumber</strong></td><td>${escapeHtml(sourceLabel)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Waktu Masuk</strong></td><td>${escapeHtml(payload.createdAt)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Nama Pelapor</strong></td><td>${escapeHtml(payload.reporterName)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Nomor HP / WA</strong></td><td>${escapeHtml(payload.reporterPhone)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Jenis Masalah</strong></td><td>${escapeHtml(payload.problemType)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Kecamatan</strong></td><td>${escapeHtml(payload.kecamatan || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Lokasi Detail</strong></td><td>${escapeHtml(payload.locationDetail)}</td></tr>
          ${coordsHtml}
        </table>
        <div style="margin-top:14px;padding:12px;background:#f9fafb;border-left:4px solid #1F6B4A;border-radius:4px;">
          <strong style="display:block;margin-bottom:4px;font-size:13px;color:#374151;">Uraian Laporan:</strong>
          <p style="margin:0;font-size:14px;white-space:pre-line;">${escapeHtml(payload.description)}</p>
        </div>
        ${photoHtml}
        ${adminButtonHtml}
      </div>
      <div style="background:#f3f4f6;padding:12px 20px;font-size:12px;color:#6b7280;">
        Email ini dikirim otomatis oleh Portal Pengaduan Masyarakat DLH Kabupaten Tana Toraja.
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: adminTarget.email,
      subject,
      text: `Laporan Pengaduan Baru #${payload.registrationNumber}\nSumber: ${sourceLabel}\nPelapor: ${payload.reporterName} (${payload.reporterPhone})\nMasalah: ${payload.problemType}\nKecamatan: ${payload.kecamatan}\nLokasi: ${payload.locationDetail}\n${gmapsUrl ? `Titik Google Maps: ${gmapsUrl}\n` : ''}Uraian: ${payload.description}\nFoto: ${payload.photoUrl || '-'}\n${adminUrl ? `Dashboard Admin: ${adminUrl}` : ''}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Gagal mengirim email notifikasi pengaduan via SMTP:', err);
    return { sent: false, reason: 'Gagal mengirim email via Gmail SMTP' };
  }
}

export async function sendServiceSubmissionNotification(payload: {
  registrationNumber: string;
  serviceName: string;
  applicantName: string;
  applicantEmail: string;
  createdAt: string;
}): Promise<{ sent: boolean }> {
  if (!isSmtpConfigured()) return { sent: false };
  const adminTarget = await getActiveAdminEmail();
  if (!adminTarget || adminTarget.isDefault || adminTarget.email.endsWith('.local')) {
    return { sent: false };
  }

  const { transporter, from } = getTransporter();
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_APP_URL?.trim() || '';

  try {
    await transporter.sendMail({
      from,
      to: adminTarget.email,
      subject: `[Pengajuan Layanan Baru #${payload.registrationNumber}] ${payload.serviceName}`,
      text: `Pengajuan Layanan Online Baru #${payload.registrationNumber}\nLayanan: ${payload.serviceName}\nPemohon: ${payload.applicantName} (${payload.applicantEmail})\nWaktu: ${payload.createdAt}\n${adminUrl ? `Dashboard Admin: ${adminUrl}/pengajuan-layanan` : ''}`,
      html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
        <div style="background:#1F6B4A;color:#fff;padding:16px 20px;">
          <h2 style="margin:0;font-size:17px;">Pengajuan Layanan Online Baru</h2>
          <p style="margin:4px 0 0;font-size:13px;">No. Reg: <strong>${escapeHtml(payload.registrationNumber)}</strong></p>
        </div>
        <div style="padding:18px;font-size:14px;line-height:1.6;">
          <p><strong>Layanan:</strong> ${escapeHtml(payload.serviceName)}</p>
          <p><strong>Pemohon:</strong> ${escapeHtml(payload.applicantName)} (${escapeHtml(payload.applicantEmail)})</p>
          <p><strong>Waktu Pengajuan:</strong> ${escapeHtml(payload.createdAt)}</p>
          ${adminUrl ? `<p style="margin-top:16px;"><a href="${escapeHtml(adminUrl)}/pengajuan-layanan" style="display:inline-block;background:#1F6B4A;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:bold;">Tinjau Pengajuan di Admin</a></p>` : ''}
        </div>
      </div>`,
    });
    return { sent: true };
  } catch {
    return { sent: false };
  }
}

interface CitizenOtpTemplateOptions {
  toEmail: string;
  otpCode: string;
  citizenName: string;
  heading: string;
  introText: string;
  footerNote: string;
  subjectPrefix: string;
  textSummary: string;
  logLabel: string;
  failError: string;
}

async function sendCitizenOtpTemplate(
  opts: CitizenOtpTemplateOptions
): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      error: 'Layanan pengiriman email OTP (SMTP Gmail) belum dikonfigurasi oleh admin server.',
    };
  }

  const { transporter, from } = getTransporter();
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#1F6B4A;color:#ffffff;padding:18px 22px;">
        <h2 style="margin:0;font-size:18px;">${escapeHtml(opts.heading)}</h2>
      </div>
      <div style="padding:22px;line-height:1.6;">
        <p>Halo <strong>${escapeHtml(opts.citizenName)}</strong>,</p>
        <p>${escapeHtml(opts.introText)}</p>
        <div style="margin:20px 0;text-align:center;">
          <span style="display:inline-block;padding:14px 28px;background:#E8F5EE;border:2px dashed #1F6B4A;border-radius:8px;font-size:28px;font-weight:bold;letter-spacing:6px;color:#0F3525;font-family:monospace;">
            ${escapeHtml(opts.otpCode)}
          </span>
        </div>
        <p style="font-size:13px;color:#4b5563;">Kode berlaku selama <strong>10 menit</strong>. ${escapeHtml(opts.footerNote)}</p>
      </div>
      <div style="background:#f3f4f6;padding:12px 22px;font-size:12px;color:#6b7280;">
        Dinas Lingkungan Hidup Kabupaten Tana Toraja
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: opts.toEmail,
      subject: `[OTP: ${opts.otpCode}] ${opts.subjectPrefix}`,
      text: `Halo ${opts.citizenName},\n\n${opts.textSummary}: ${opts.otpCode}\nKode berlaku 10 menit. ${opts.footerNote}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error(`${opts.logLabel}:`, err);
    return {
      sent: false,
      error: opts.failError,
    };
  }
}

export async function sendCitizenOtpEmail(
  toEmail: string,
  otpCode: string,
  citizenName: string
): Promise<{ sent: boolean; error?: string }> {
  return sendCitizenOtpTemplate({
    toEmail,
    otpCode,
    citizenName,
    heading: 'Kode OTP Pendaftaran Akun Warga',
    introText:
      'Terima kasih telah mendaftar di Portal Masyarakat DLH Kabupaten Tana Toraja. Masukkan kode OTP berikut untuk mengaktifkan akun Anda:',
    footerNote: 'Jika verifikasi tidak diselesaikan, akun tidak akan dibuat.',
    subjectPrefix: 'Verifikasi Pendaftaran Akun Warga DLH Tana Toraja',
    textSummary: 'Kode OTP pendaftaran akun warga DLH Tana Toraja Anda adalah',
    logLabel: 'Gagal kirim OTP warga',
    failError:
      'Gagal mengirim kode OTP ke email Anda. Periksa alamat email atau konfigurasi SMTP.',
  });
}

export async function sendCitizenEmailChangeOtpEmail(
  toEmail: string,
  otpCode: string,
  citizenName: string
): Promise<{ sent: boolean; error?: string }> {
  return sendCitizenOtpTemplate({
    toEmail,
    otpCode,
    citizenName,
    heading: 'Kode OTP Verifikasi Email Baru Warga',
    introText:
      'Anda mengajukan pergantian alamat email akun warga DLH Kabupaten Tana Toraja ke alamat ini. Masukkan kode OTP berikut untuk menyelesaikannya:',
    footerNote:
      'Jika Anda tidak meminta pergantian email ini, abaikan pesan ini dan email akun Anda tidak akan berubah.',
    subjectPrefix: 'Verifikasi Pergantian Email Akun Warga DLH Tana Toraja',
    textSummary: 'Kode OTP pergantian email akun warga DLH Tana Toraja Anda adalah',
    logLabel: 'Gagal kirim OTP ganti email warga',
    failError:
      'Gagal mengirim kode OTP ke alamat email baru. Periksa alamat email atau konfigurasi SMTP.',
  });
}

export async function sendCitizenPasswordResetEmail(
  toEmail: string,
  resetUrl: string,
  citizenName: string
): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      error: 'Layanan email SMTP belum dikonfigurasi.',
    };
  }

  const { transporter, from } = getTransporter();
  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: 'Reset Password Akun Warga — DLH Tana Toraja',
      text: `Halo ${citizenName},\n\nKlik tautan berikut untuk membuat password baru (berlaku 30 menit):\n${resetUrl}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
          <div style="background:#1F6B4A;color:#ffffff;padding:18px 22px;">
            <h2 style="margin:0;font-size:18px;">Reset Password Akun Warga</h2>
          </div>
          <div style="padding:22px;line-height:1.6;">
            <p>Halo <strong>${escapeHtml(citizenName)}</strong>,</p>
            <p>Kami menerima permintaan atur ulang password untuk akun Anda. Klik tombol di bawah ini:</p>
            <p style="text-align:center;margin:20px 0;">
              <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 24px;background:#1F6B4A;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:6px;">
                Buat Password Baru
              </a>
            </p>
            <p style="font-size:13px;color:#4b5563;">Tautan berlaku 30 menit. Abaikan jika Anda tidak meminta reset password.</p>
          </div>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    console.error('Gagal kirim reset password warga:', err);
    return { sent: false, error: 'Gagal mengirim email reset password.' };
  }
}
