import type { SupabaseClient } from '@supabase/supabase-js';
import {
  collectBucketPathsFromValue,
  extractStoragePath,
  listStorageObjectsRecursive,
  removeStoragePathsInChunks,
} from './storage-cleanup';

export async function deleteCitizenAccountsCascade(
  supabase: SupabaseClient,
  citizenIds: string[]
): Promise<{ deletedCount: number; deletedIds: string[] }> {
  const uniqueIds = Array.from(new Set(citizenIds.map((id) => id.trim()).filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { deletedCount: 0, deletedIds: [] };
  }

  // 1. Pastikan akun warga yang diminta memang ada
  const { data: users, error: usersErr } = await supabase
    .from('citizen_users')
    .select('id, email')
    .in('id', uniqueIds);

  if (usersErr) {
    throw new Error(`Gagal memeriksa akun warga: ${usersErr.message}`);
  }

  const targetUsers = users || [];
  if (targetUsers.length === 0) {
    return { deletedCount: 0, deletedIds: [] };
  }

  const targetIds = targetUsers.map((u) => u.id as string);
  const targetEmails = targetUsers
    .map((u) => String(u.email || '').trim().toLowerCase())
    .filter(Boolean);

  // 2. Ambil seluruh pengaduan & pengajuan layanan terkait akun warga ini beserta URL berkasnya
  const [compRes, subRes] = await Promise.all([
    supabase
      .from('complaints')
      .select('id, photo_url')
      .in('citizen_id', targetIds),
    supabase
      .from('service_submissions')
      .select('id, step_data, result_document_url')
      .in('citizen_id', targetIds),
  ]);

  const complaintRows = compRes.data || [];
  const submissionRows = subRes.data || [];

  // 3. Kumpulkan seluruh berkas Storage yang terkait untuk ikut dihapus permanen
  const complaintPhotoPaths: string[] = [];
  for (const c of complaintRows) {
    const p = extractStoragePath(c.photo_url, 'complaint-photos');
    if (p) complaintPhotoPaths.push(p);
  }

  const attachmentPaths = new Set<string>();
  for (const cid of targetIds) {
    const folderObjects = await listStorageObjectsRecursive(
      supabase,
      'service-attachments',
      `citizen-${cid}`
    );
    for (const obj of folderObjects) {
      attachmentPaths.add(obj.path);
    }
  }

  const resultDocPaths: string[] = [];
  for (const s of submissionRows) {
    collectBucketPathsFromValue(s.step_data, 'service-attachments', attachmentPaths);
    const r = extractStoragePath(s.result_document_url, 'service-results');
    if (r) resultDocPaths.push(r);
  }

  await Promise.all([
    removeStoragePathsInChunks(supabase, 'complaint-photos', complaintPhotoPaths),
    removeStoragePathsInChunks(supabase, 'service-attachments', Array.from(attachmentPaths)),
    removeStoragePathsInChunks(supabase, 'service-results', resultDocPaths),
  ]);

  // 4. Hapus seluruh data relasi database (chat, pengaduan, pengajuan layanan, OTP/token) lalu akunnya
  const complaintIds = complaintRows.map((c) => c.id as string);
  const submissionIds = submissionRows.map((s) => s.id as string);

  if (complaintIds.length > 0) {
    await supabase.from('chat_messages').delete().in('complaint_id', complaintIds);
  }
  if (submissionIds.length > 0) {
    await supabase.from('chat_messages').delete().in('submission_id', submissionIds);
  }

  const { error: delCompErr } = await supabase
    .from('complaints')
    .delete()
    .in('citizen_id', targetIds);
  if (delCompErr) {
    throw new Error(`Gagal menghapus pengaduan milik akun warga: ${delCompErr.message}`);
  }

  const { error: delSubErr } = await supabase
    .from('service_submissions')
    .delete()
    .in('citizen_id', targetIds);
  if (delSubErr) {
    throw new Error(`Gagal menghapus pengajuan layanan milik akun warga: ${delSubErr.message}`);
  }

  await supabase.from('citizen_password_resets').delete().in('citizen_id', targetIds);
  await supabase.from('citizen_email_otps').delete().in('citizen_id', targetIds);
  if (targetEmails.length > 0) {
    await supabase.from('citizen_registration_otps').delete().in('email', targetEmails);
  }

  const { error: delUserErr } = await supabase
    .from('citizen_users')
    .delete()
    .in('id', targetIds);

  if (delUserErr) {
    throw new Error(`Gagal menghapus akun warga: ${delUserErr.message}`);
  }

  return {
    deletedCount: targetIds.length,
    deletedIds: targetIds,
  };
}
