import nodemailer from 'nodemailer';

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
    from: process.env.SMTP_FROM?.trim() || `Admin DLH Tana Toraja <${user}>`,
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

export async function sendOtpEmail(
  toEmail: string,
  otpCode: string,
  adminName: string
): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      error: 'Pengaturan Gmail SMTP (SMTP_USER / SMTP_PASS) di .env belum diisi.',
    };
  }

  const { transporter, from } = getTransporter();

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#1F6B4A;color:#ffffff;padding:18px 22px;">
        <h2 style="margin:0;font-size:18px;">Verifikasi Pergantian Email Admin DLH</h2>
      </div>
      <div style="padding:22px;line-height:1.6;">
        <p>Halo <strong>${escapeHtml(adminName)}</strong>,</p>
        <p>Anda mengajukan perubahan alamat email admin ke <strong>${escapeHtml(toEmail)}</strong>. Gunakan kode OTP di bawah ini untuk menyelesaikan verifikasi:</p>
        <div style="margin:20px 0;text-align:center;">
          <span style="display:inline-block;padding:14px 28px;background:#E8F5EE;border:2px dashed #1F6B4A;border-radius:8px;font-size:28px;font-weight:bold;letter-spacing:6px;color:#0F3525;font-family:monospace;">
            ${escapeHtml(otpCode)}
          </span>
        </div>
        <p style="font-size:13px;color:#4b5563;">Kode OTP ini berlaku selama <strong>10 menit</strong>. Jika Anda tidak merasa melakukan permintaan ini, abaikan email ini — email admin Anda tidak akan berubah.</p>
      </div>
      <div style="background:#f3f4f6;padding:12px 22px;font-size:12px;color:#6b7280;">
        Portal Admin Dinas Lingkungan Hidup Kabupaten Tana Toraja
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: `[OTP: ${otpCode}] Verifikasi Ganti Email Admin DLH Tana Toraja`,
      text: `Halo ${adminName},\n\nKode OTP verifikasi pergantian email admin Anda adalah: ${otpCode}\nKode berlaku selama 10 menit.\n\nJika Anda tidak meminta perubahan ini, abaikan pesan ini.`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Gagal mengirim email OTP:', err);
    return {
      sent: false,
      error: 'Gagal mengirim OTP melalui Gmail SMTP. Periksa SMTP_USER, App Password, dan koneksi jaringan.',
    };
  }
}

export async function sendPasswordResetEmail(
  toEmail: string,
  resetUrl: string,
  adminName: string
): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      error: 'Pengaturan Gmail SMTP (SMTP_USER / SMTP_PASS) di .env belum diisi.',
    };
  }

  const { transporter, from } = getTransporter();

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
      <div style="background:#1F6B4A;color:#ffffff;padding:18px 22px;">
        <h2 style="margin:0;font-size:18px;">Reset Password Admin DLH Tana Toraja</h2>
      </div>
      <div style="padding:22px;line-height:1.6;">
        <p>Halo <strong>${escapeHtml(adminName)}</strong>,</p>
        <p>Kami menerima permintaan untuk mengatur ulang password akun Admin DLH Tana Toraja Anda. Klik tombol di bawah untuk membuat password baru:</p>
        <div style="margin:22px 0;text-align:center;">
          <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:12px 24px;background:#1F6B4A;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:6px;">
            Atur Ulang Password
          </a>
        </div>
        <p style="font-size:13px;color:#4b5563;">Atau salin tautan ini ke browser:<br/><a href="${escapeHtml(resetUrl)}" style="color:#1F6B4A;word-break:break-all;">${escapeHtml(resetUrl)}</a></p>
        <p style="font-size:13px;color:#4b5563;">Tautan ini hanya berlaku selama <strong>30 menit</strong> dan hanya dapat dipakai satu kali. Abaikan email ini jika Anda tidak meminta reset password.</p>
      </div>
      <div style="background:#f3f4f6;padding:12px 22px;font-size:12px;color:#6b7280;">
        Portal Admin Dinas Lingkungan Hidup Kabupaten Tana Toraja
      </div>
    </div>
  `;

  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: 'Link Reset Password Admin — DLH Tana Toraja',
      text: `Halo ${adminName},\n\nKlik atau buka tautan berikut untuk mengatur ulang password admin Anda (berlaku 30 menit):\n${resetUrl}\n\nJika Anda tidak meminta reset password, abaikan email ini.`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('Gagal mengirim email reset password:', err);
    return {
      sent: false,
      error: 'Gagal mengirim email reset password melalui Gmail SMTP.',
    };
  }
}

export async function sendTestEmail(toEmail: string): Promise<{ sent: boolean; error?: string }> {
  if (!isSmtpConfigured()) {
    return {
      sent: false,
      error: 'Pengaturan Gmail SMTP (SMTP_USER / SMTP_PASS) di .env belum diisi.',
    };
  }

  const { transporter, from } = getTransporter();
  try {
    await transporter.sendMail({
      from,
      to: toEmail,
      subject: 'Uji Koneksi Gmail SMTP — Portal Admin DLH Tana Toraja',
      text: 'Koneksi Gmail SMTP berhasil! Website Admin DLH Tana Toraja siap mengirim OTP, reset password, dan notifikasi pengaduan.',
      html: '<p><strong>Koneksi Gmail SMTP berhasil!</strong> Website Admin DLH Kabupaten Tana Toraja siap mengirim OTP verifikasi, tautan reset password, dan notifikasi pengaduan.</p>',
    });
    return { sent: true };
  } catch (err) {
    console.error('Test email SMTP gagal:', err);
    return {
      sent: false,
      error: 'Koneksi Gmail SMTP gagal. Periksa SMTP_USER, App Password 16 digit, dan port SMTP.',
    };
  }
}
