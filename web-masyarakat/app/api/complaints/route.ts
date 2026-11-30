import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSupabaseServer } from '../../../lib/supabase';
import { sendNewComplaintNotification } from '../../../lib/mailer';

const ALLOWED_IMAGE_TYPES = new Map<string, string>([
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function generateRegistrationNumber(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const dateCompact = parts.replace(/-/g, '');
  const suffix = crypto.randomInt(1000, 9999).toString();
  return `DLH-${dateCompact}-${suffix}`;
}

export async function POST(request: NextRequest) {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          'Layanan penyimpanan pengaduan (Supabase) belum dikonfigurasi oleh pengelola server.',
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Format data formulir tidak valid.' },
      { status: 400 }
    );
  }

  const reporterName = String(formData.get('reporterName') || '').trim();
  const reporterPhone = String(formData.get('reporterPhone') || '').trim();
  const problemType = String(formData.get('problemType') || '').trim();
  const kecamatan = String(formData.get('kecamatan') || '').trim();
  const locationDetail = String(formData.get('locationDetail') || '').trim();
  const description = String(formData.get('description') || '').trim();
  const consentAccepted = String(formData.get('consentAccepted') || '') === 'true';
  const photoEntry = formData.get('photo');

  if (!reporterName || reporterName.length < 2) {
    return NextResponse.json(
      { error: 'Nama pelapor wajib diisi (minimal 2 huruf).' },
      { status: 400 }
    );
  }
  const normalizedPhone = reporterPhone.replace(/[^0-9+]/g, '');
  if (!normalizedPhone || normalizedPhone.length < 9) {
    return NextResponse.json(
      { error: 'Nomor HP / WhatsApp wajib diisi dengan benar (minimal 9 digit).' },
      { status: 400 }
    );
  }
  if (!problemType) {
    return NextResponse.json(
      { error: 'Pilih jenis masalah lingkungan yang dilaporkan.' },
      { status: 400 }
    );
  }
  if (!locationDetail || locationDetail.length < 5) {
    return NextResponse.json(
      { error: 'Lokasi kejadian wajib diisi dengan jelas (minimal 5 karakter).' },
      { status: 400 }
    );
  }
  if (!description || description.length < 10) {
    return NextResponse.json(
      { error: 'Uraian laporan wajib diisi (minimal 10 karakter).' },
      { status: 400 }
    );
  }
  if (!consentAccepted) {
    return NextResponse.json(
      {
        error:
          'Anda harus mencentang kotak persetujuan penggunaan data pribadi sebelum mengirim laporan.',
      },
      { status: 400 }
    );
  }

  // Generate unique registration number
  let registrationNumber = generateRegistrationNumber();
  for (let i = 0; i < 3; i++) {
    const { data: existing } = await supabase
      .from('complaints')
      .select('id')
      .eq('registration_number', registrationNumber)
      .maybeSingle();
    if (!existing) break;
    registrationNumber = generateRegistrationNumber();
  }

  // Optional photo upload to Supabase Storage
  let photoUrl: string | null = null;
  if (photoEntry && typeof photoEntry === 'object' && 'arrayBuffer' in photoEntry && photoEntry.size > 0) {
    const ext = ALLOWED_IMAGE_TYPES.get(photoEntry.type);
    if (!ext) {
      return NextResponse.json(
        { error: 'Format foto harus JPG, PNG, atau WEBP.' },
        { status: 400 }
      );
    }
    if (photoEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran foto maksimal 5 MB.' },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await photoEntry.arrayBuffer());
    const storagePath = `complaints/${registrationNumber}-${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('complaint-photos')
      .upload(storagePath, fileBuffer, {
        contentType: photoEntry.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload foto gagal:', uploadError);
      return NextResponse.json(
        { error: 'Gagal mengunggah foto bukti. Coba lagi atau kirim tanpa foto.' },
        { status: 500 }
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from('complaint-photos')
      .getPublicUrl(storagePath);

    photoUrl = publicUrlData.publicUrl;
  }

  const { data: inserted, error: insertError } = await supabase
    .from('complaints')
    .insert({
      registration_number: registrationNumber,
      reporter_name: reporterName,
      reporter_phone: reporterPhone,
      problem_type: problemType,
      kecamatan,
      location_detail: locationDetail,
      description,
      photo_url: photoUrl,
      consent_accepted: true,
      status: 'Baru',
    })
    .select('id, registration_number, status, created_at')
    .single();

  if (insertError || !inserted) {
    console.error('Gagal menyimpan pengaduan ke Supabase:', insertError);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat menyimpan pengaduan. Silakan coba lagi.' },
      { status: 500 }
    );
  }

  // Kirim notifikasi email ke admin aktif via Gmail SMTP (non-blocking terhadap keberhasilan simpan)
  const formattedTime = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Asia/Makassar',
  }).format(new Date(inserted.created_at));

  const mailRes = await sendNewComplaintNotification({
    registrationNumber: inserted.registration_number,
    reporterName,
    reporterPhone,
    problemType,
    kecamatan,
    locationDetail,
    description,
    photoUrl,
    createdAt: `${formattedTime} WITA`,
  });

  if (mailRes.sent) {
    await supabase
      .from('complaints')
      .update({ email_notified: true })
      .eq('id', inserted.id);
  }

  return NextResponse.json(
    {
      success: true,
      registrationNumber: inserted.registration_number,
      status: inserted.status,
      createdAt: inserted.created_at,
      emailNotified: mailRes.sent,
    },
    { status: 201 }
  );
}
