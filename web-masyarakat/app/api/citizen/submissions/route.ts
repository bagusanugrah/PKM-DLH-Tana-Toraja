import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { requireCitizenApi } from '../../../../lib/citizen-auth';
import { sendServiceSubmissionNotification } from '../../../../lib/mailer';
import type { ServiceStepConfig } from '../../../../lib/service-types';
import {
  collectBucketPathsFromValue,
  removeUnreferencedAttachments,
} from '../../../../lib/storage-cleanup';

export const dynamic = 'force-dynamic';

function generateServiceRegNumber(): string {
  const now = new Date();
  const dateCompact = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(now)
    .replace(/-/g, '');
  const suffix = crypto.randomInt(1000, 9999).toString();
  return `LYN-${dateCompact}-${suffix}`;
}

export async function GET(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const sp = request.nextUrl.searchParams;
  const page = Math.max(1, Number(sp.get('page') || '1') || 1);
  const limit = Math.min(100, Math.max(1, Number(sp.get('limit') || '10') || 10));
  const statusFilter = sp.get('status') || 'Semua';
  const q = (sp.get('q') || '').trim();

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = guard.supabase
    .from('service_submissions')
    .select(
      `
      *,
      service:services(id, slug, nama, deskripsi, biaya, lama_proses, service_mode, requires_result_document, online_steps)
    `,
      { count: 'exact' }
    )
    .eq('citizen_id', guard.citizen.id)
    .order('created_at', { ascending: false });

  if (statusFilter !== 'Semua') {
    query = query.eq('status', statusFilter);
  }
  if (q) {
    const safeQ = q.replace(/[%_]/g, '');
    query = query.ilike('registration_number', `%${safeQ}%`);
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    return NextResponse.json({ error: 'Gagal memuat pengajuan layanan.' }, { status: 500 });
  }

  return NextResponse.json({
    data: data || [],
    total: count || 0,
    page,
    limit,
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    serviceId?: string;
    stepData?: Record<string, Record<string, unknown>>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const serviceId = (body.serviceId || '').trim();
  const stepData = body.stepData || {};

  if (!serviceId) {
    return NextResponse.json({ error: 'Pilih layanan yang ingin diajukan.' }, { status: 400 });
  }

  const { data: service, error: srvErr } = await guard.supabase
    .from('services')
    .select('id, nama, service_mode, online_steps, active')
    .eq('id', serviceId)
    .maybeSingle();

  if (srvErr || !service || !service.active || service.service_mode !== 'online') {
    return NextResponse.json(
      { error: 'Layanan online tidak ditemukan atau tidak aktif.' },
      { status: 404 }
    );
  }

  const steps = (Array.isArray(service.online_steps) ? service.online_steps : []) as ServiceStepConfig[];

  const stepDataMap = new Map<string, Record<string, unknown>>(Object.entries(stepData));

  // Validasi semua field wajib di step bertipe 'form'
  for (const step of steps) {
    if (step.type === 'form' && Array.isArray(step.fields)) {
      const answersObj = stepDataMap.get(step.id) || {};
      const answersMap = new Map<string, unknown>(Object.entries(answersObj));
      for (const field of step.fields) {
        if (field.required) {
          const val = answersMap.get(field.id);
          const isEmpty =
            val === undefined ||
            val === null ||
            (typeof val === 'string' && val.trim() === '') ||
            (typeof val === 'object' && !('url' in val));
          if (isEmpty) {
            return NextResponse.json(
              { error: `Kolom "${field.label}" pada tahap "${step.title}" wajib diisi.` },
              { status: 400 }
            );
          }
        }
      }
    }
  }

  let regNum = generateServiceRegNumber();
  for (let i = 0; i < 3; i++) {
    const { data: ex } = await guard.supabase
      .from('service_submissions')
      .select('id')
      .eq('registration_number', regNum)
      .maybeSingle();
    if (!ex) break;
    regNum = generateServiceRegNumber();
  }

  const stepStatusesEntries = steps.map((step) => [
    step.id,
    step.type === 'status' ? 'Menunggu' : 'Selesai Diisi',
  ]);
  const stepStatuses = Object.fromEntries(stepStatusesEntries);

  const { data: inserted, error: insErr } = await guard.supabase
    .from('service_submissions')
    .insert({
      registration_number: regNum,
      service_id: service.id,
      citizen_id: guard.citizen.id,
      status: 'Menunggu',
      current_step_index: 0,
      step_data: stepData,
      step_statuses: stepStatuses,
    })
    .select('*')
    .single();

  if (insErr || !inserted) {
    return NextResponse.json({ error: 'Gagal menyimpan pengajuan layanan.' }, { status: 500 });
  }

  const formattedTime = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Makassar',
  }).format(new Date(inserted.created_at));

  await sendServiceSubmissionNotification({
    registrationNumber: inserted.registration_number,
    serviceName: service.nama,
    applicantName: guard.citizen.nama,
    applicantEmail: guard.citizen.email,
    createdAt: `${formattedTime} WITA`,
  });

  return NextResponse.json({ success: true, data: inserted }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: {
    submissionId?: string;
    stepData?: Record<string, Record<string, unknown>>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const submissionId = (body.submissionId || '').trim();
  if (!submissionId) {
    return NextResponse.json({ error: 'ID pengajuan wajib ada.' }, { status: 400 });
  }

  const { data: existing } = await guard.supabase
    .from('service_submissions')
    .select('id, citizen_id, status, step_data, service:services(online_steps)')
    .eq('id', submissionId)
    .maybeSingle();

  if (!existing || existing.citizen_id !== guard.citizen.id) {
    return NextResponse.json({ error: 'Pengajuan tidak ditemukan.' }, { status: 404 });
  }

  if (existing.status !== 'Perlu Perbaikan') {
    return NextResponse.json(
      { error: 'Hanya pengajuan berstatus "Perlu Perbaikan" yang dapat diperbarui.' },
      { status: 400 }
    );
  }

  const oldAttachmentPaths = new Set<string>();
  collectBucketPathsFromValue(existing.step_data, 'service-attachments', oldAttachmentPaths);

  const { data: updated, error } = await guard.supabase
    .from('service_submissions')
    .update({
      step_data: body.stepData || {},
      status: 'Menunggu',
      updated_at: new Date().toISOString(),
    })
    .eq('id', existing.id)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal memperbarui pengajuan.' }, { status: 500 });
  }

  if (oldAttachmentPaths.size > 0) {
    await removeUnreferencedAttachments(guard.supabase, oldAttachmentPaths);
  }

  return NextResponse.json({ success: true, data: updated });
}
