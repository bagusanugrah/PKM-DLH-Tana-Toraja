'use client';

import {
  ArrowDown,
  ArrowUp,
  Eye,
  GitBranchPlus,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_ORG_STRUCTURE,
  flattenOrgTreeDfs,
  getDescendantIds,
  type OrgAccentColor,
  type OrgRelationType,
  type PejabatNode,
} from '../lib/org-structure';
import { DynamicOrgChart } from './DynamicOrgChart';

interface OrgStructureEditorProps {
  nodes: PejabatNode[];
  orgName: string;
  onChange: (next: PejabatNode[]) => void;
}

const ACCENT_OPTIONS: Array<{ value: OrgAccentColor; label: string; dot: string }> = [
  { value: 'emerald', label: 'Hijau DLH', dot: 'bg-emerald-700' },
  { value: 'teal', label: 'Toska', dot: 'bg-teal-600' },
  { value: 'blue', label: 'Biru', dot: 'bg-sky-600' },
  { value: 'amber', label: 'Oranye / Amber', dot: 'bg-amber-600' },
  { value: 'slate', label: 'Abu-abu Netral', dot: 'bg-slate-500' },
];

export function OrgStructureEditor({
  nodes,
  orgName,
  onChange,
}: OrgStructureEditorProps) {
  const flattened = flattenOrgTreeDfs(nodes);

  const createNodeId = () =>
    `jab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

  const addRootNode = () => {
    const newNode: PejabatNode = {
      id: createNodeId(),
      jabatan: 'Pimpinan / Unit Utama',
      nama: '',
      sublabel: '',
      parentId: null,
      relationType: 'line',
      accent: 'emerald',
    };
    onChange([...nodes, newNode]);
  };

  const addChildNode = (parent: PejabatNode) => {
    const nextAccents: OrgAccentColor[] = ['blue', 'emerald', 'amber', 'teal', 'slate'];
    const childCount = nodes.filter((n) => n.parentId === parent.id).length;
    const newNode: PejabatNode = {
      id: createNodeId(),
      jabatan: 'Jabatan / Unit Baru',
      nama: '',
      sublabel: '',
      parentId: parent.id,
      relationType: 'line',
      accent: nextAccents[childCount % nextAccents.length],
    };
    onChange([...nodes, newNode]);
  };

  const updateNode = (id: string, patch: Partial<PejabatNode>) => {
    onChange(nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const removeNode = (target: PejabatNode) => {
    // Jika simpul memiliki bawahan, naikkan level bawahan ke atasan dari simpul yang dihapus
    const next = nodes
      .filter((n) => n.id !== target.id)
      .map((n) =>
        n.parentId === target.id ? { ...n, parentId: target.parentId } : n
      );
    onChange(next);
  };

  const moveSibling = (node: PejabatNode, dir: -1 | 1) => {
    const siblingIndices = nodes
      .map((n, idx) => (n.parentId === node.parentId ? idx : -1))
      .filter((idx) => idx !== -1);
    const currentIdxInNodes = nodes.findIndex((n) => n.id === node.id);
    const posInSiblings = siblingIndices.indexOf(currentIdxInNodes);
    const targetSiblingPos = posInSiblings + dir;
    if (posInSiblings === -1 || targetSiblingPos < 0 || targetSiblingPos >= siblingIndices.length) {
      return;
    }
    const swapIdx = siblingIndices[targetSiblingPos];
    const next = [...nodes];
    [next[currentIdxInNodes], next[swapIdx]] = [next[swapIdx], next[currentIdxInNodes]];
    onChange(next);
  };

  const handleResetDefault = () => {
    onChange(DEFAULT_ORG_STRUCTURE.map((n) => ({ ...n })));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-brand-surface border border-brand/20">
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-gray-900">
            Susun Pimpinan, Jabatan &amp; Hierarki Organisasi (100% Custom)
          </h3>
          <p className="text-xs text-gray-700 leading-relaxed">
            Tambah atau ubah nama jabatan, nama orang, atasan langsung, warna kartu, dan jenis garis hubung. <strong>Bagan Struktur Organisasi</strong> di Website Masyarakat dan pratinjau di bawah akan otomatis digambar dari susunan ini.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={addRootNode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand hover:bg-brand-light text-white text-xs font-bold min-h-10"
          >
            <Plus className="w-4 h-4" />
            <span>+ Puncak Struktur</span>
          </button>
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold min-h-10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Contoh DLH</span>
          </button>
        </div>
      </div>

      {flattened.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-gray-300 bg-gray-50 text-center space-y-2">
          <p className="text-sm text-gray-600">Belum ada jabatan atau unit struktur organisasi.</p>
          <button
            type="button"
            onClick={addRootNode}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pimpinan Pertama</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {flattened.map(({ node, depth }) => {
            const descendants = getDescendantIds(nodes, node.id);
            const availableParents = flattened.filter(
              (item) => item.node.id !== node.id && !descendants.has(item.node.id)
            );
            const siblings = nodes.filter((n) => n.parentId === node.parentId);
            const sibIndex = siblings.findIndex((s) => s.id === node.id);
            const indentPx = Math.min(depth * 20, 80);

            return (
              <div
                key={node.id}
                style={{ marginLeft: `${indentPx}px` }}
                className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 hover:bg-white transition-colors space-y-3 relative"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand/10 text-brand">
                      {depth === 0 ? 'Level 1 (Puncak)' : `Level ${depth + 1}`}
                    </span>
                    {node.relationType === 'staff' && depth > 0 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                        Garis Staf (Putus-putus)
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => addChildNode(node)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand/30 bg-white hover:bg-brand-surface text-brand text-xs font-bold"
                      title="Tambahkan unit atau pejabat langsung di bawah posisi ini"
                    >
                      <GitBranchPlus className="w-3.5 h-3.5" />
                      <span>+ Bawahan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSibling(node, -1)}
                      disabled={sibIndex <= 0}
                      className="p-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-35"
                      title="Geser posisi ke kiri / atas"
                      aria-label="Geser ke atas"
                    >
                      <ArrowUp className="w-3.5 h-3.5 text-gray-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSibling(node, 1)}
                      disabled={sibIndex === -1 || sibIndex >= siblings.length - 1}
                      className="p-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-35"
                      title="Geser posisi ke kanan / bawah"
                      aria-label="Geser ke bawah"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-gray-700" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeNode(node)}
                      className="p-1.5 rounded-lg border border-red-200 bg-white text-red-700 hover:bg-red-50"
                      title="Hapus posisi ini"
                      aria-label="Hapus posisi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nama Jabatan / Unit *
                    </label>
                    <input
                      type="text"
                      required
                      value={node.jabatan}
                      onChange={(e) => updateNode(node.id, { jabatan: e.target.value })}
                      placeholder="Contoh: Kepala Dinas / Bidang..."
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm min-h-10"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nama Pejabat (Opsional)
                    </label>
                    <input
                      type="text"
                      value={node.nama}
                      onChange={(e) => updateNode(node.id, { nama: e.target.value })}
                      placeholder="Kosongkan jika hanya unit/seksi"
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm min-h-10"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Keterangan Tambahan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={node.sublabel || ''}
                      onChange={(e) => updateNode(node.id, { sublabel: e.target.value })}
                      placeholder="Misal: Kepala Bidang / Plt."
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm min-h-10"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Atasan Langsung (Hierarki)
                    </label>
                    <select
                      value={node.parentId || ''}
                      onChange={(e) =>
                        updateNode(node.id, {
                          parentId: e.target.value ? e.target.value : null,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm min-h-10"
                    >
                      <option value="">-- Puncak Struktur (Teratas) --</option>
                      {availableParents.map((p) => (
                        <option key={p.node.id} value={p.node.id}>
                          {'— '.repeat(p.depth)}
                          {p.node.jabatan}
                          {p.node.nama ? ` (${p.node.nama})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Jenis Garis ke Atasan
                    </label>
                    <select
                      value={node.relationType}
                      disabled={!node.parentId}
                      onChange={(e) =>
                        updateNode(node.id, {
                          relationType: e.target.value === 'staff' ? 'staff' : ('line' as OrgRelationType),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white disabled:bg-gray-100 disabled:text-gray-400 text-xs sm:text-sm min-h-10"
                    >
                      <option value="line">Garis Komando (Vertikal Solid)</option>
                      <option value="staff">Garis Staf / Koordinasi (Putus-putus)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Warna Kartu Bagan
                    </label>
                    <select
                      value={node.accent}
                      onChange={(e) =>
                        updateNode(node.id, {
                          accent: e.target.value as OrgAccentColor,
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-xs sm:text-sm min-h-10"
                    >
                      {ACCENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Preview Bagan */}
      <div className="p-4 rounded-xl border border-gray-200 bg-white space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-extrabold text-gray-900">
            <Eye className="w-4 h-4 text-brand" />
            <span>Pratinjau Langsung Bagan Struktur Organisasi</span>
          </div>
          <span className="text-xs text-gray-500">
            {nodes.length} simpul dalam struktur
          </span>
        </div>
        <div className="rounded-xl border border-gray-200 bg-slate-50 p-2 sm:p-3 overflow-x-auto">
          <DynamicOrgChart
            nodes={nodes}
            orgName={orgName}
            className="w-full min-w-[680px] h-auto"
          />
        </div>
      </div>
    </div>
  );
}
