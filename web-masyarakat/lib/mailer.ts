import nodemailer from 'nodemailer';
import { getSupabaseServer } from './supabase';

export interface ComplaintNotificationPayload {
  registrationNumber: string;
  reporterName: string;
  reporterPhone: string;
  problemType: string;
  kecamatan: string;
  locationDetail: string;
  description: string;
  photoUrl?: string | null;
  createdAt: string;
}

export function isSmtpConfigured(): boolean {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  return Boolean(user && pass && !user.includes('your-gmail') && !pass.includes('your-16-char'));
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

  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || '465');
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.trim();
  const from = process.env.SMTP_FROM?.trim() || `DLH Tana Toraja <${user}>`;
  const adminUrl = process.env.NEXT_PUBLIC_ADMIN_APP_URL?.trim() || '';

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });

  const subject = `[Pengaduan Baru #${payload.registrationNumber}] ${payload.problemType}`;

  const adminButtonHtml = adminUrl
    ? `<p style="margin-top:20px;"><a href="${escapeHtml(adminUrl)}" style="display:inline-block;background:#1F6B4A;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-weight:bold;">Buka Dashboard Admin DLH</a></p>`
    : '';

  const photoHtml = payload.photoUrl
    ? `<p><strong>Foto Bukti:</strong> <a href="${escapeHtml(payload.photoUrl)}">Lihat Foto Bukti</a></p>`
    : '<p><strong>Foto Bukti:</strong> Tidak dilampirkan</p>';

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#1F6B4A;color:#ffffff;padding:16px 20px;">
        <h2 style="margin:0;font-size:18px;">Laporan Pengaduan Lingkungan Baru</h2>
        <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Nomor Registrasi: <strong>${escapeHtml(payload.registrationNumber)}</strong></p>
      </div>
      <div style="padding:20px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:6px 0;width:150px;color:#4b5563;"><strong>Waktu Masuk</strong></td><td>${escapeHtml(payload.createdAt)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Nama Pelapor</strong></td><td>${escapeHtml(payload.reporterName)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Nomor HP / WA</strong></td><td>${escapeHtml(payload.reporterPhone)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Jenis Masalah</strong></td><td>${escapeHtml(payload.problemType)}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Kecamatan</strong></td><td>${escapeHtml(payload.kecamatan || '-')}</td></tr>
          <tr><td style="padding:6px 0;color:#4b5563;"><strong>Lokasi Detail</strong></td><td>${escapeHtml(payload.locationDetail)}</td></tr>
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
      text: `Laporan Pengaduan Baru #${payload.registrationNumber}\nPelapor: ${payload.reporterName} (${payload.reporterPhone})\nMasalah: ${payload.problemType}\nKecamatan: ${payload.kecamatan}\nLokasi: ${payload.locationDetail}\nUraian: ${payload.description}\nFoto: ${payload.photoUrl || '-'}\n${adminUrl ? `Dashboard Admin: ${adminUrl}` : ''}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Gagal mengirim email notifikasi pengaduan via SMTP:', err);
    return { sent: false, reason: 'Gagal mengirim email via Gmail SMTP' };
  }
}
