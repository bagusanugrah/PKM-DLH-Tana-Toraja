import crypto from 'node:crypto';
import JSZip from 'jszip';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_ADMIN_SEED,
  DEFAULT_ANNOUNCEMENTS_SEED,
  DEFAULT_FAQS_SEED,
  DEFAULT_LOCATIONS_SEED,
  DEFAULT_SCHEDULES_SEED,
  DEFAULT_SERVICES_SEED,
  DEFAULT_SITE_SETTINGS_SEED,
} from './default-seed';

export const BACKUP_FORMAT_ID = 'DLH_TANA_TORAJA_BACKUP_V1';
export const BACKUP_APP_ID = 'dlh-tanatoraja-pkm';
export const BACKUP_SCHEMA_VERSION = 3;
export const RESET_CONFIRM_PHRASE = 'RESET DATA DEFAULT';
export const RESTORE_CONFIRM_PHRASE = 'RESTORE BACKUP';

export const BACKUP_TABLES = [
  'site_settings',
  'schedules',
  'locations',
  'services',
  'announcements',
  'faqs',
  'citizen_users',
  'complaints',
  'service_submissions',
  'chat_messages',
] as const;

export type BackupTableName = (typeof BACKUP_TABLES)[number];

const DELETE_TABLES_ORDER = [
  'chat_messages',
  'service_submissions',
  'complaints',
  'citizen_password_resets',
  'citizen_email_otps',
  'citizen_registration_otps',
  'citizen_users',
  'faqs',
  'announcements',
  'services',
  'locations',
  'schedules',
  'site_settings',
] as const;

export const STORAGE_BUCKETS = [
  'complaint-photos',
  'service-attachments',
  'service-results',
] as const;

export interface BackupManifest {
  format: string;
  appId: string;
  schemaVersion: number;
  projectRef: string;
  createdAt: string;
  createdBy: string;
  reason: 'manual' | 'pre-reset';
  tables: string[];
  counts: Record<BackupTableName, number>;
  storageFilesCount: number;
  dataSha256: string;
  filesSha256: Record<string, string>;
}

export interface BackupDataPayload {
  exportedAt: string;
  tables: Record<BackupTableName, Record<string, unknown>[]>;
}

export interface VerifiedStorageEntry {
  zipPath: string;
  bucket: (typeof STORAGE_BUCKETS)[number];
  objectPath: string;
  buffer: Buffer;
}

export interface VerifiedBackupArchive {
  manifest: BackupManifest;
  data: BackupDataPayload;
  storageEntries: VerifiedStorageEntry[];
}

export function getSupabaseProjectRef(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  try {
    return new URL(url).hostname || 'unknown-project';
  } catch {
    return 'unknown-project';
  }
}

function getHmacSecretKey(domain: string): Buffer {
  const baseSecret =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    'fallback-local-backup-key';
  return crypto.createHash('sha256').update(`${domain}:${baseSecret}`).digest();
}

function sha256Hex(input: Buffer | string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function signManifestAndDataBytes(manifestBytes: Buffer, dataBytes: Buffer): string {
  const digest = `${sha256Hex(manifestBytes)}.${sha256Hex(dataBytes)}`;
  const sig = crypto
    .createHmac('sha256', getHmacSecretKey('DLH_BACKUP_HMAC_V1'))
    .update(digest)
    .digest('hex');
  return `DLH-SIG-V1:${sig}`;
}

export function signPreResetBackupToken(adminId: string, backupSha256: string): string {
  const payload = {
    adminId,
    backupSha256,
    exp: Math.floor(Date.now() / 1000) + 5 * 60, // berlaku 5 menit
  };
  const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getHmacSecretKey('DLH_PRE_RESET_TOKEN_V1'))
    .update(b64)
    .digest('base64url');
  return `${b64}.${sig}`;
}

export function verifyPreResetBackupToken(token: string, adminId: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [b64, sig] = parts;
  if (!b64 || !sig) return false;

  try {
    const expectedSig = crypto
      .createHmac('sha256', getHmacSecretKey('DLH_PRE_RESET_TOKEN_V1'))
      .update(b64)
      .digest('base64url');

    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return false;
    }

    const decoded = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8')) as {
      adminId?: string;
      backupSha256?: string;
      exp?: number;
    };
    if (
      !decoded.adminId ||
      decoded.adminId !== adminId ||
      !decoded.backupSha256 ||
      !decoded.exp ||
      decoded.exp < Math.floor(Date.now() / 1000)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchAllTableRows(
  supabase: SupabaseClient,
  table: BackupTableName
): Promise<Record<string, unknown>[]> {
  const allRows: Record<string, unknown>[] = [];
  const batchSize = 1000;
  let from = 0;

  while (from < 50000) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .range(from, from + batchSize - 1);

    if (error) {
      if (error.message?.includes(`Could not find the table`) || error.code === '42P01') {
        return [];
      }
      throw new Error(`Gagal membaca tabel ${table}: ${error.message}`);
    }

    if (!data || data.length === 0) break;
    allRows.push(...(data as Record<string, unknown>[]));
    if (data.length < batchSize) break;
    from += batchSize;
  }

  return allRows;
}

async function listAllStoragePaths(
  supabase: SupabaseClient,
  bucket: string,
  prefix = ''
): Promise<string[]> {
  const { data, error } = await supabase.storage.from(bucket).list(prefix, {
    limit: 1000,
    offset: 0,
  });

  if (error || !data) return [];

  const paths: string[] = [];
  for (const item of data) {
    if (!item.name || item.name === '.emptyFolderPlaceholder') continue;
    const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null) {
      const nested = await listAllStoragePaths(supabase, bucket, fullPath);
      paths.push(...nested);
    } else {
      paths.push(fullPath);
    }
  }
  return paths;
}

export async function clearAllStorageBuckets(supabase: SupabaseClient): Promise<void> {
  for (const bucket of STORAGE_BUCKETS) {
    const paths = await listAllStoragePaths(supabase, bucket);
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100);
      if (chunk.length > 0) {
        await supabase.storage.from(bucket).remove(chunk);
      }
    }
  }
}

export async function buildBackupZipBuffer(params: {
  supabase: SupabaseClient;
  createdBy: string;
  reason?: 'manual' | 'pre-reset';
}): Promise<{
  zipBuffer: Buffer;
  fileName: string;
  manifest: BackupManifest;
  backupSha256: string;
}> {
  const { supabase, createdBy, reason = 'manual' } = params;
  const exportedAt = new Date().toISOString();

  const tablesData = {} as Record<BackupTableName, Record<string, unknown>[]>;
  const counts = {} as Record<BackupTableName, number>;

  for (const table of BACKUP_TABLES) {
    const rows = await fetchAllTableRows(supabase, table);
    tablesData[table] = rows;
    counts[table] = rows.length;
  }

  const zip = new JSZip();
  const filesSha256: Record<string, string> = {};
  let storageFilesCount = 0;

  for (const bucket of STORAGE_BUCKETS) {
    const paths = await listAllStoragePaths(supabase, bucket);
    for (const objectPath of paths) {
      const { data: blob, error } = await supabase.storage.from(bucket).download(objectPath);
      if (error || !blob) continue;
      const buf = Buffer.from(await blob.arrayBuffer());
      const zipPath = `storage/${bucket}/${objectPath}`;
      filesSha256[zipPath] = sha256Hex(buf);
      zip.file(zipPath, buf);
      storageFilesCount += 1;
    }
  }

  const dataPayload: BackupDataPayload = {
    exportedAt,
    tables: tablesData,
  };
  const dataBytes = Buffer.from(JSON.stringify(dataPayload, null, 2), 'utf8');
  const dataSha256 = sha256Hex(dataBytes);

  const manifest: BackupManifest = {
    format: BACKUP_FORMAT_ID,
    appId: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    projectRef: getSupabaseProjectRef(),
    createdAt: exportedAt,
    createdBy,
    reason,
    tables: [...BACKUP_TABLES],
    counts,
    storageFilesCount,
    dataSha256,
    filesSha256,
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2), 'utf8');
  const signatureText = signManifestAndDataBytes(manifestBytes, dataBytes);

  zip.file('manifest.json', manifestBytes);
  zip.file('data.json', dataBytes);
  zip.file('SIGNATURE.sig', Buffer.from(signatureText, 'utf8'));

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const stamp = exportedAt.replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const prefix = reason === 'pre-reset' ? 'dlh-toraja-pre-reset-backup' : 'dlh-toraja-backup';

  return {
    zipBuffer,
    fileName: `${prefix}-${stamp}.zip`,
    manifest,
    backupSha256: sha256Hex(zipBuffer),
  };
}

function validateRowShapes(tables: Record<string, unknown>): string | null {
  for (const table of BACKUP_TABLES) {
    if (!Array.isArray(tables[table])) {
      return `Struktur tabel "${table}" di dalam data.json tidak valid.`;
    }
  }

  const rows = tables as Record<BackupTableName, Record<string, unknown>[]>;

  for (const r of rows.site_settings) {
    if (typeof r.nama_dinas !== 'string' || typeof r.telepon !== 'string') {
      return 'Data tabel site_settings tidak sesuai skema sistem.';
    }
  }
  for (const r of rows.complaints) {
    if (typeof r.registration_number !== 'string' || typeof r.reporter_name !== 'string') {
      return 'Data tabel complaints tidak sesuai skema sistem.';
    }
  }
  for (const r of rows.services) {
    if (typeof r.slug !== 'string' || typeof r.nama !== 'string') {
      return 'Data tabel services tidak sesuai skema sistem.';
    }
  }
  for (const r of rows.faqs) {
    if (typeof r.pertanyaan !== 'string' || typeof r.jawaban !== 'string') {
      return 'Data tabel faqs tidak sesuai skema sistem.';
    }
  }
  for (const r of rows.citizen_users) {
    if (typeof r.email !== 'string' || typeof r.password_hash !== 'string') {
      return 'Data tabel citizen_users tidak sesuai skema sistem.';
    }
  }

  return null;
}

export async function verifyBackupArchive(
  zipBuffer: Buffer
): Promise<{ ok: true; archive: VerifiedBackupArchive } | { ok: false; error: string }> {
  // 1. Wajib header ZIP standar (PK\x03\x04)
  if (
    zipBuffer.length < 30 ||
    zipBuffer[0] !== 0x50 ||
    zipBuffer[1] !== 0x4b ||
    zipBuffer[2] !== 0x03 ||
    zipBuffer[3] !== 0x04
  ) {
    return {
      ok: false,
      error: 'File ditolak: format bukan arsip ZIP yang valid.',
    };
  }

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipBuffer);
  } catch {
    return {
      ok: false,
      error: 'File ZIP rusak atau terenkripsi, tidak dapat dibaca.',
    };
  }

  const allEntries = Object.values(zip.files).filter((f) => !f.dir);
  const entryNames = allEntries.map((f) => f.name);

  // 2. Cegah path traversal atau file asing di luar struktur backup resmi
  for (const name of entryNames) {
    if (
      name.includes('..') ||
      name.startsWith('/') ||
      name.includes('\\') ||
      (name !== 'manifest.json' &&
        name !== 'data.json' &&
        name !== 'SIGNATURE.sig' &&
        !name.startsWith('storage/'))
    ) {
      return {
        ok: false,
        error: `Struktur ZIP tidak dikenal (entri asing: "${name}"). Hanya file hasil backup resmi sistem ini yang diperbolehkan.`,
      };
    }
  }

  const manifestFile = zip.file('manifest.json');
  const dataFile = zip.file('data.json');
  const sigFile = zip.file('SIGNATURE.sig');

  if (!manifestFile || !dataFile || !sigFile) {
    return {
      ok: false,
      error:
        'File ZIP bukan backup resmi DLH Tana Toraja (manifest.json, data.json, atau SIGNATURE.sig tidak ditemukan).',
    };
  }

  const [manifestBytes, dataBytes, sigBytes] = await Promise.all([
    manifestFile.async('nodebuffer'),
    dataFile.async('nodebuffer'),
    sigFile.async('nodebuffer'),
  ]);

  // 3. Verifikasi HMAC Signature digital (menolak segala rekayasa / edit manual)
  const expectedSig = signManifestAndDataBytes(manifestBytes, dataBytes);
  const actualSig = sigBytes.toString('utf8').trim();
  const expBuf = Buffer.from(expectedSig, 'utf8');
  const actBuf = Buffer.from(actualSig, 'utf8');

  if (expBuf.length !== actBuf.length || !crypto.timingSafeEqual(expBuf, actBuf)) {
    return {
      ok: false,
      error:
        'Tanda tangan digital (SIGNATURE.sig) tidak valid! File ini bukan backup asli dari sistem ini atau isinya telah dimodifikasi/direkayasa.',
    };
  }

  // 4. Parse & validasi manifest.json
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(manifestBytes.toString('utf8')) as BackupManifest;
  } catch {
    return { ok: false, error: 'Isi manifest.json rusak dan tidak dapat diparsing.' };
  }

  if (
    manifest.format !== BACKUP_FORMAT_ID ||
    manifest.appId !== BACKUP_APP_ID ||
    manifest.schemaVersion !== BACKUP_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      error: 'Format atau versi manifest backup tidak sesuai dengan sistem ini.',
    };
  }

  const currentRef = getSupabaseProjectRef();
  if (manifest.projectRef !== currentRef) {
    return {
      ok: false,
      error: `Backup ini berasal dari project Supabase berbeda (${manifest.projectRef}) dan tidak dapat direstore ke project ini (${currentRef}).`,
    };
  }

  // 5. Verifikasi SHA-256 data.json
  if (sha256Hex(dataBytes) !== manifest.dataSha256) {
    return {
      ok: false,
      error: 'Checksum SHA-256 data.json tidak cocok dengan manifest.',
    };
  }

  // 6. Verifikasi seluruh file storage 1-to-1 + SHA-256 tiap file
  const expectedStoragePaths = Object.keys(manifest.filesSha256 || {}).sort();
  const actualStoragePaths = entryNames.filter((n) => n.startsWith('storage/')).sort();

  if (
    expectedStoragePaths.length !== actualStoragePaths.length ||
    expectedStoragePaths.some((p, idx) => p !== actualStoragePaths[idx])
  ) {
    return {
      ok: false,
      error: 'Daftar file lampiran storage di dalam ZIP tidak sesuai dengan manifest.',
    };
  }

  const storageEntries: VerifiedStorageEntry[] = [];
  for (const zipPath of expectedStoragePaths) {
    const parts = zipPath.split('/');
    const bucket = parts[1] as (typeof STORAGE_BUCKETS)[number];
    const objectPath = parts.slice(2).join('/');
    if (!STORAGE_BUCKETS.includes(bucket) || !objectPath) {
      return {
        ok: false,
        error: `Path bucket storage tidak valid di dalam backup: "${zipPath}".`,
      };
    }

    const fileObj = zip.file(zipPath);
    if (!fileObj) {
      return { ok: false, error: `File lampiran hilang dari ZIP: "${zipPath}".` };
    }
    const buf = await fileObj.async('nodebuffer');
    if (sha256Hex(buf) !== manifest.filesSha256[zipPath]) {
      return {
        ok: false,
        error: `Checksum file lampiran rusak atau telah dimodifikasi: "${zipPath}".`,
      };
    }
    storageEntries.push({ zipPath, bucket, objectPath, buffer: buf });
  }

  // 7. Validasi isi JSON semua tabel
  let dataPayload: BackupDataPayload;
  try {
    dataPayload = JSON.parse(dataBytes.toString('utf8')) as BackupDataPayload;
  } catch {
    return { ok: false, error: 'Isi data.json rusak dan tidak valid.' };
  }

  if (!dataPayload || typeof dataPayload.tables !== 'object' || !dataPayload.tables) {
    return { ok: false, error: 'Objek tables tidak ditemukan di dalam data.json.' };
  }

  const shapeErr = validateRowShapes(dataPayload.tables);
  if (shapeErr) {
    return { ok: false, error: shapeErr };
  }

  return {
    ok: true,
    archive: {
      manifest,
      data: dataPayload,
      storageEntries,
    },
  };
}

async function clearOperationalTables(supabase: SupabaseClient): Promise<void> {
  for (const table of DELETE_TABLES_ORDER) {
    const query =
      table === 'site_settings'
        ? supabase.from(table).delete().gte('id', 0)
        : supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');

    const { error } = await query;
    if (error) {
      if (error.message?.includes('Could not find the table') || error.code === '42P01') {
        continue;
      }
      throw new Error(`Gagal membersihkan tabel ${table}: ${error.message}`);
    }
  }
}

async function insertInChunks(
  supabase: SupabaseClient,
  table: string,
  rows: Record<string, unknown>[]
): Promise<void> {
  if (rows.length === 0) return;
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await supabase.from(table).insert(chunk);
    if (error) {
      throw new Error(`Gagal memulihkan data tabel ${table}: ${error.message}`);
    }
  }
}

function guessContentType(objectPath: string): string {
  const ext = objectPath.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  return map[ext] || 'application/octet-stream';
}

async function rotateAdminUsersAndClearTokens(
  supabase: SupabaseClient,
  resetAdminAccount: boolean
): Promise<void> {
  // Bersihkan OTP/token reset admin dan rotasi UUID admin_users agar seluruh sesi admin lama otomatis ter-logout
  await supabase
    .from('admin_password_resets')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  await supabase
    .from('admin_otps')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');

  if (resetAdminAccount) {
    await supabase
      .from('admin_users')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    await insertInChunks(supabase, 'admin_users', [DEFAULT_ADMIN_SEED]);
    return;
  }

  const { data: existingAdmins } = await supabase
    .from('admin_users')
    .select('email, password_hash, nama, jabatan, is_default_email');

  if (existingAdmins && existingAdmins.length > 0) {
    await supabase
      .from('admin_users')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');
    await insertInChunks(
      supabase,
      'admin_users',
      existingAdmins.map((a) => ({
        email: a.email,
        password_hash: a.password_hash,
        nama: a.nama,
        jabatan: a.jabatan,
        is_default_email: Boolean(a.is_default_email),
      }))
    );
  }
}

export async function executeRestoreFromArchive(
  supabase: SupabaseClient,
  archive: VerifiedBackupArchive
): Promise<void> {
  await clearOperationalTables(supabase);
  await clearAllStorageBuckets(supabase);

  // Pulihkan file storage terlebih dahulu agar link langsung tersedia
  for (const entry of archive.storageEntries) {
    const { error } = await supabase.storage
      .from(entry.bucket)
      .upload(entry.objectPath, entry.buffer, {
        contentType: guessContentType(entry.objectPath),
        upsert: true,
      });
    if (error) {
      throw new Error(`Gagal mengunggah ulang file ${entry.zipPath}: ${error.message}`);
    }
  }

  // Remap UUID citizen_users agar seluruh sesi warga aktif sebelum restore ikut ter-logout otomatis
  const citizenIdMap = new Map<string, string>();
  const remappedCitizens = (archive.data.tables.citizen_users || []).map((row) => {
    const oldId = typeof row.id === 'string' ? row.id : '';
    const newId = crypto.randomUUID();
    if (oldId) citizenIdMap.set(oldId, newId);
    return { ...row, id: newId };
  });

  const remappedComplaints = (archive.data.tables.complaints || []).map((row) => {
    const oldCid = typeof row.citizen_id === 'string' ? row.citizen_id : null;
    if (!oldCid) return row;
    return { ...row, citizen_id: citizenIdMap.get(oldCid) ?? null };
  });

  const remappedSubmissions = (archive.data.tables.service_submissions || []).map((row) => {
    const oldCid = typeof row.citizen_id === 'string' ? row.citizen_id : '';
    return { ...row, citizen_id: citizenIdMap.get(oldCid) ?? oldCid };
  });

  // Masukkan ulang baris tabel sesuai urutan parent -> child
  for (const table of BACKUP_TABLES) {
    const rows =
      table === 'citizen_users'
        ? remappedCitizens
        : table === 'complaints'
        ? remappedComplaints
        : table === 'service_submissions'
        ? remappedSubmissions
        : archive.data.tables[table] || [];
    await insertInChunks(supabase, table, rows);
  }

  await rotateAdminUsersAndClearTokens(supabase, false);
}

export async function executeResetToDefaults(
  supabase: SupabaseClient,
  resetAdminAccount: boolean
): Promise<void> {
  await clearOperationalTables(supabase);
  await clearAllStorageBuckets(supabase);

  await insertInChunks(supabase, 'site_settings', [DEFAULT_SITE_SETTINGS_SEED]);
  await insertInChunks(supabase, 'schedules', DEFAULT_SCHEDULES_SEED);
  await insertInChunks(supabase, 'locations', DEFAULT_LOCATIONS_SEED);
  await insertInChunks(supabase, 'services', DEFAULT_SERVICES_SEED);
  await insertInChunks(supabase, 'announcements', DEFAULT_ANNOUNCEMENTS_SEED);
  await insertInChunks(supabase, 'faqs', DEFAULT_FAQS_SEED);

  await rotateAdminUsersAndClearTokens(supabase, resetAdminAccount);
}
