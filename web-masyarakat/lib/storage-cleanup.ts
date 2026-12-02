import type { SupabaseClient } from '@supabase/supabase-js';

export function extractStoragePath(url: unknown, bucket: string): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  const markers = [
    `/storage/v1/object/public/${bucket}/`,
    `/storage/v1/object/sign/${bucket}/`,
    `/storage/v1/object/authenticated/${bucket}/`,
  ];
  for (const marker of markers) {
    const idx = url.indexOf(marker);
    if (idx === -1) continue;
    const rawPath = url.slice(idx + marker.length).split('?')[0].split('#')[0];
    if (!rawPath) return null;
    try {
      return decodeURIComponent(rawPath);
    } catch {
      return rawPath;
    }
  }
  return null;
}

export function collectBucketPathsFromValue(
  value: unknown,
  bucket: string,
  out: Set<string>
): void {
  if (value === null || value === undefined) return;
  if (typeof value === 'string') {
    const extracted = extractStoragePath(value, bucket);
    if (extracted) out.add(extracted);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectBucketPathsFromValue(item, bucket, out);
    }
    return;
  }
  if (typeof value === 'object') {
    for (const entry of Object.values(value as Record<string, unknown>)) {
      collectBucketPathsFromValue(entry, bucket, out);
    }
  }
}

export async function removeStoragePathsInChunks(
  supabase: SupabaseClient,
  bucket: string,
  paths: string[]
): Promise<void> {
  const unique = Array.from(new Set(paths.map((p) => p.trim()).filter(Boolean)));
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    if (chunk.length === 0) continue;
    const { error } = await supabase.storage.from(bucket).remove(chunk);
    if (error) {
      console.error(`Gagal menghapus objek storage (${bucket}):`, error);
    }
  }
}

export async function collectReferencedAttachmentPaths(
  supabase: SupabaseClient
): Promise<Set<string>> {
  const [{ data: submissions }, { data: services }] = await Promise.all([
    supabase.from('service_submissions').select('step_data'),
    supabase.from('services').select('formulir_url, formulir_files'),
  ]);

  const refSet = new Set<string>();
  for (const sub of submissions || []) {
    collectBucketPathsFromValue(sub.step_data, 'service-attachments', refSet);
  }
  for (const srv of services || []) {
    collectBucketPathsFromValue(srv.formulir_url, 'service-attachments', refSet);
    collectBucketPathsFromValue(srv.formulir_files, 'service-attachments', refSet);
  }
  return refSet;
}

export async function removeUnreferencedAttachments(
  supabase: SupabaseClient,
  candidatePaths: Iterable<string>
): Promise<number> {
  const unique = Array.from(new Set(candidatePaths)).filter(Boolean);
  if (unique.length === 0) return 0;

  const refSet = await collectReferencedAttachmentPaths(supabase);
  const toDelete = unique.filter((p) => !refSet.has(p));
  if (toDelete.length === 0) return 0;

  await removeStoragePathsInChunks(supabase, 'service-attachments', toDelete);
  return toDelete.length;
}
