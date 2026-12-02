'use client';

import { useRef, useState } from 'react';
import { Download, Maximize2, X } from 'lucide-react';
import { DynamicOrgChart } from './DynamicOrgChart';
import type { PejabatNode } from '../lib/org-structure';

interface ProfilOrgChartSectionProps {
  nodes: PejabatNode[];
  orgName: string;
}

export function ProfilOrgChartSection({ nodes, orgName }: ProfilOrgChartSectionProps) {
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${source}`], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bagan-struktur-organisasi-dlh.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="p-6 sm:p-8 bg-white rounded-xl border border-gray-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Bagan Struktur Organisasi</h2>
            <p className="text-sm text-gray-600">
              Struktur hierarki dan pembagian bidang kerja di lingkungan {orgName}.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs sm:text-sm font-semibold min-h-11 shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Unduh Bagan</span>
            </button>
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs sm:text-sm font-semibold min-h-11 shadow-sm transition-colors"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
              <span>Lihat Ukuran Penuh</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 overflow-x-auto bg-slate-50 p-2 sm:p-4">
          <DynamicOrgChart
            nodes={nodes}
            orgName={orgName}
            svgRef={svgRef}
            className="w-full min-w-[640px] h-auto mx-auto"
          />
        </div>
      </div>

      {fullscreenOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Penuh Bagan Struktur Organisasi"
        >
          <div className="bg-white rounded-2xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-gray-200">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-gray-900">
                  Bagan Struktur Organisasi — {orgName}
                </h3>
                <p className="text-xs text-gray-500">
                  Geser horizontal jika struktur melebar pada layar kecil.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 min-h-10"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh SVG</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 min-h-10 min-w-10 flex items-center justify-center"
                  aria-label="Tutup pratinjau penuh"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-50 p-4">
              <DynamicOrgChart
                nodes={nodes}
                orgName={orgName}
                className="w-full min-w-[820px] h-auto mx-auto"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
