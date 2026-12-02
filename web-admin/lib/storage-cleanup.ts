import type { SupabaseClient } from '@supabase/supabase-js';

export const STORAGE_BUCKETS = [
  'complaint-photos',
  'service-attachments',
  'service-results',
] as const;

export type StorageBucketName = (typeof STORAGE_BUCKETS)[number];

export interface StorageObjectInfo {
  path: string;
  createdAtMs: number | null;
}

export interface OrphanScanResult {
  scannedBuckets: Record<
    StorageBucketName,
    {
      totalObjects: number;
      referencedObjects: number;
      orphanPaths: string[];
      deletedPaths: string[];
    }
  >;
  totalOrphansFound: number;
  totalDeleted: number;
}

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
): Promise<string[]> {
  const unique = Array.from(new Set(paths.map((p) => p.trim()).filter(Boolean)));
  const removed: string[] = [];
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    if (chunk.length === 0) continue;
    const { error } = await supabase.storage.from(bucket).remove(chunk);
    if (error) {
      console.error(`Gagal menghapus objek storage di bucket ${bucket}:`, error);
    } else {
      removed.push(...chunk);
    }
  }
  return removed;
}

export async function listStorageObjectsRecursive(
  supabase: SupabaseClient,
  bucket: string,
  prefix = ''
): Promise<StorageObjectInfo[]> {
  const results: StorageObjectInfo[] = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: pageSize,
      offset,
    });

    if (error || !data || data.length === 0) break;

    for (const item of data) {
      if (!item.name || item.name === '.emptyFolderPlaceholder') continue;
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        const nested = await listStorageObjectsRecursive(supabase, bucket, fullPath);
        results.push(...nested);
      } else {
        const rawTime = item.updated_at || item.created_at || null;
        const parsed = rawTime ? Date.parse(rawTime) : NaN;
        results.push({
          path: fullPath,
          createdAtMs: Number.isFinite(parsed) ? parsed : null,
        });
      }
    }

    if (data.length < pageSize) break;
    offset += pageSize;
  }

  return results;
}

async function fetchColumnsPaginated<T extends Record<string, unknown>>(
  supabase: SupabaseClient,
  table: string,
  selectColumns: string
): Promise<T[]> {
  const allRows: T[] = [];
  const batchSize = 1000;
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from(table)
      .select(selectColumns)
      .range(from, from + batchSize - 1);

    if (error || !data || data.length === 0) break;
    allRows.push(...(data as unknown as T[]));
    if (data.length < batchSize) break;
    from += batchSize;
  }

  return allRows;
}

export async function collectReferencedStoragePaths(
  supabase: SupabaseClient
): Promise<Record<StorageBucketName, Set<string>>> {
  const referenced: Record<StorageBucketName, Set<string>> = {
    'complaint-photos': new Set<string>(),
    'service-attachments': new Set<string>(),
    'service-results': new Set<string>(),
  };

  const [complaints, services, submissions] = await Promise.all([
    fetchColumnsPaginated<{ photo_url?: string | null }>(supabase, 'complaints', 'photo_url'),
    fetchColumnsPaginated<{
      formulir_url?: string | null;
      formulir_files?: unknown;
    }>(supabase, 'services', 'formulir_url, formulir_files'),
    fetchColumnsPaginated<{
      step_data?: unknown;
      result_document_url?: string | null;
    }>(supabase, 'service_submissions', 'step_data, result_document_url'),
  ]);

  for (const row of complaints) {
    collectBucketPathsFromValue(row.photo_url, 'complaint-photos', referenced['complaint-photos']);
  }

  for (const srv of services) {
    collectBucketPathsFromValue(
      srv.formulir_url,
      'service-attachments',
      referenced['service-attachments']
    );
    collectBucketPathsFromValue(
      srv.formulir_files,
      'service-attachments',
      referenced['service-attachments']
    );
  }

  for (const sub of submissions) {
    collectBucketPathsFromValue(
      sub.step_data,
      'service-attachments',
      referenced['service-attachments']
    );
    collectBucketPathsFromValue(
      sub.result_document_url,
      'service-results',
      referenced['service-results']
    );
  }

  return referenced;
}

export async function removeCandidatePathsIfUnreferenced(
  supabase: SupabaseClient,
  candidates: Partial<Record<StorageBucketName, Iterable<string>>>
): Promise<Partial<Record<StorageBucketName, string[]>>> {
  const entries = (Object.entries(candidates) as [StorageBucketName, Iterable<string> | undefined][])
    .map(([bucket, iter]) => [bucket, Array.from(new Set(iter || [])).filter(Boolean)] as const)
    .filter(([, paths]) => paths.length > 0);

  if (entries.length === 0) return {};

  const referenced = await collectReferencedStoragePaths(supabase);
  const removedSummary: Partial<Record<StorageBucketName, string[]>> = {};

  await Promise.all(
    entries.map(async ([bucket, paths]) => {
      const refSet = referenced[bucket];
      const toRemove = paths.filter((p) => !refSet.has(p));
      if (toRemove.length > 0) {
        removedSummary[bucket] = await removeStoragePathsInChunks(supabase, bucket, toRemove);
      }
    })
  );

  return removedSummary;
}

export async function pruneOrphanedStorageFiles(
  supabase: SupabaseClient,
  options?: {
    buckets?: readonly StorageBucketName[];
    minAgeMs?: number;
    dryRun?: boolean;
  }
): Promise<OrphanScanResult> {
  const targetBuckets = options?.buckets || STORAGE_BUCKETS;
  const minAgeMs = Math.max(0, options?.minAgeMs ?? 0);
  const dryRun = Boolean(options?.dryRun);
  const nowMs = Date.now();

  const referenced = await collectReferencedStoragePaths(supabase);

  const scannedBuckets: OrphanScanResult['scannedBuckets'] = {
    'complaint-photos': { totalObjects: 0, referencedObjects: 0, orphanPaths: [], deletedPaths: [] },
    'service-attachments': { totalObjects: 0, referencedObjects: 0, orphanPaths: [], deletedPaths: [] },
    'service-results': { totalObjects: 0, referencedObjects: 0, orphanPaths: [], deletedPaths: [] },
  };

  let totalOrphansFound = 0;
  let totalDeleted = 0;

  for (const bucket of targetBuckets) {
    const objects = await listStorageObjectsRecursive(supabase, bucket);
    const refSet = referenced[bucket];

    const orphanPaths = objects
      .filter((obj) => {
        if (refSet.has(obj.path)) return false;
        if (minAgeMs > 0 && obj.createdAtMs !== null && nowMs - obj.createdAtMs < minAgeMs) {
          return false;
        }
        return true;
      })
      .map((obj) => obj.path);

    const deletedPaths =
      dryRun || orphanPaths.length === 0
        ? []
        : await removeStoragePathsInChunks(supabase, bucket, orphanPaths);

    scannedBuckets[bucket] = {
      totalObjects: objects.length,
      referencedObjects: refSet.size,
      orphanPaths,
      deletedPaths,
    };

    totalOrphansFound += orphanPaths.length;
    totalDeleted += deletedPaths.length;
  }

  return {
    scannedBuckets,
    totalOrphansFound,
    totalDeleted,
  };
}
