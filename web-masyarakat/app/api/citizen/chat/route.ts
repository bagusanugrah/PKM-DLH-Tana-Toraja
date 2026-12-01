import { NextRequest, NextResponse } from 'next/server';
import { requireCitizenApi } from '../../../../lib/citizen-auth';

export const dynamic = 'force-dynamic';

async function verifyCitizenChatAccess(
  guard: Exclude<Awaited<ReturnType<typeof requireCitizenApi>>, { errorResponse: NextResponse }>,
  contextType: string,
  refId: string
) {
  if (contextType === 'complaint') {
    const { data } = await guard.supabase
      .from('complaints')
      .select('id, citizen_id, source')
      .eq('id', refId)
      .maybeSingle();

    if (!data || data.citizen_id !== guard.citizen.id || data.source !== 'dashboard') {
      return false;
    }
    return true;
  }

  if (contextType === 'service_submission') {
    const { data } = await guard.supabase
      .from('service_submissions')
      .select('id, citizen_id')
      .eq('id', refId)
      .maybeSingle();

    if (!data || data.citizen_id !== guard.citizen.id) {
      return false;
    }
    return true;
  }

  return false;
}

export async function GET(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  const contextType = request.nextUrl.searchParams.get('contextType') || '';
  const refId = request.nextUrl.searchParams.get('refId') || '';

  if (!contextType || !refId) {
    return NextResponse.json({ error: 'Parameter chat tidak lengkap.' }, { status: 400 });
  }

  const allowed = await verifyCitizenChatAccess(guard, contextType, refId);
  if (!allowed) {
    return NextResponse.json({ error: 'Akses chat ditolak.' }, { status: 403 });
  }

  const col = contextType === 'complaint' ? 'complaint_id' : 'submission_id';
  const { data, error } = await guard.supabase
    .from('chat_messages')
    .select('*')
    .eq('context_type', contextType)
    .eq(col, refId)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: 'Gagal memuat pesan chat.' }, { status: 500 });
  }

  return NextResponse.json({ data: data || [] });
}

export async function POST(request: NextRequest) {
  const guard = await requireCitizenApi();
  if ('errorResponse' in guard) return guard.errorResponse;

  let body: { contextType?: string; refId?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Format pesan tidak valid.' }, { status: 400 });
  }

  const contextType = body.contextType || '';
  const refId = body.refId || '';
  const message = (body.message || '').trim();

  if (!message) {
    return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
  }

  const allowed = await verifyCitizenChatAccess(guard, contextType, refId);
  if (!allowed) {
    return NextResponse.json({ error: 'Akses chat ditolak.' }, { status: 403 });
  }

  const insertPayload: {
    context_type: string;
    complaint_id: string | null;
    submission_id: string | null;
    sender_role: string;
    sender_name: string;
    message: string;
  } =
    contextType === 'complaint'
      ? {
          context_type: 'complaint',
          complaint_id: refId,
          submission_id: null,
          sender_role: 'citizen',
          sender_name: guard.citizen.nama,
          message,
        }
      : {
          context_type: 'service_submission',
          complaint_id: null,
          submission_id: refId,
          sender_role: 'citizen',
          sender_name: guard.citizen.nama,
          message,
        };

  const { data, error } = await guard.supabase
    .from('chat_messages')
    .insert(insertPayload)
    .select('*')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Gagal mengirim pesan.' }, { status: 500 });
  }

  return NextResponse.json({ success: true, data }, { status: 201 });
}
