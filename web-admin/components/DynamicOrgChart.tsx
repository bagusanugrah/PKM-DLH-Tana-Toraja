'use client';

import type { RefObject } from 'react';
import {
  computeOrgChartLayout,
  type OrgAccentColor,
  type PejabatNode,
} from '../lib/org-structure';

const ACCENT_STYLES: Record<
  OrgAccentColor,
  { fill: string; stroke: string; titleColor: string; divider: string }
> = {
  emerald: {
    fill: '#ffffff',
    stroke: '#1F6B4A',
    titleColor: '#1F6B4A',
    divider: '#d1fae5',
  },
  teal: {
    fill: '#ffffff',
    stroke: '#047857',
    titleColor: '#047857',
    divider: '#ccfbf1',
  },
  blue: {
    fill: '#ffffff',
    stroke: '#0284c7',
    titleColor: '#0369a1',
    divider: '#e0f2fe',
  },
  amber: {
    fill: '#ffffff',
    stroke: '#d97706',
    titleColor: '#b45309',
    divider: '#fef3c7',
  },
  slate: {
    fill: '#f1f5f9',
    stroke: '#64748b',
    titleColor: '#334155',
    divider: '#cbd5e1',
  },
};

interface DynamicOrgChartProps {
  nodes: PejabatNode[];
  orgName?: string;
  showHeaderBar?: boolean;
  svgRef?: RefObject<SVGSVGElement>;
  className?: string;
}

export function DynamicOrgChart({
  nodes,
  orgName = 'Dinas Lingkungan Hidup Kabupaten Tana Toraja',
  showHeaderBar = true,
  svgRef,
  className = 'w-full h-auto',
}: DynamicOrgChartProps) {
  const layout = computeOrgChartLayout(nodes, showHeaderBar);
  const headerBarW = Math.max(300, layout.width - 40);

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={className}
      role="img"
      aria-label={`Bagan Struktur Organisasi ${orgName}`}
    >
      <rect width={layout.width} height={layout.height} fill="#f8fafc" rx="12" />

      {showHeaderBar && (
        <g>
          <rect x="20" y="20" width={headerBarW} height="74" rx="10" fill="#1F6B4A" />
          <text
            x={layout.width / 2}
            y="50"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="17"
            fontWeight="bold"
            fill="#ffffff"
            textAnchor="middle"
          >
            BAGAN STRUKTUR ORGANISASI
          </text>
          <text
            x={layout.width / 2}
            y="74"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontSize="12.5"
            fill="#a7f3d0"
            textAnchor="middle"
          >
            {orgName.toUpperCase()}
          </text>
        </g>
      )}

      {/* Garis Hubung Hierarki (Komando Solid & Staf Putus-putus) */}
      {layout.connectors.map((conn, idx) => (
        <path
          key={idx}
          d={conn.d}
          fill="none"
          stroke={conn.dashed ? '#64748b' : '#1F6B4A'}
          strokeWidth={conn.dashed ? 1.75 : 2}
          strokeDasharray={conn.dashed ? '5 4' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* Kartu Unit & Pejabat */}
      {layout.boxes.map((box) => {
        const style = ACCENT_STYLES[box.node.accent] || ACCENT_STYLES.emerald;
        const cx = box.width / 2;
        const hasNama = box.namaLines.length > 0;
        const hasSub = box.sublabelLines.length > 0;
        const jabStartY = 22;
        const jabHeight = Math.max(1, box.jabatanLines.length) * 14;
        const dividerY = jabStartY + jabHeight - 4;
        const namaStartY = dividerY + 14;
        const namaHeight = box.namaLines.length * 14;
        const subStartY = hasNama ? namaStartY + namaHeight + 2 : dividerY + 12;

        return (
          <g key={box.node.id} transform={`translate(${box.x}, ${box.y})`}>
            <rect
              width={box.width}
              height={box.height}
              rx="9"
              fill={style.fill}
              stroke={style.stroke}
              strokeWidth={box.depth === 0 ? 2.5 : 2}
            />

            {/* Nama Jabatan / Unit */}
            {box.jabatanLines.map((line, i) => (
              <text
                key={`j-${i}`}
                x={cx}
                y={jabStartY + i * 14}
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="11.5"
                fontWeight="700"
                fill={style.titleColor}
                textAnchor="middle"
              >
                {line}
              </text>
            ))}

            {/* Pemisah tipis bila ada nama pejabat */}
            {hasNama && (
              <line
                x1="14"
                y1={dividerY}
                x2={box.width - 14}
                y2={dividerY}
                stroke={style.divider}
                strokeWidth="1.2"
              />
            )}

            {/* Nama Pejabat */}
            {box.namaLines.map((line, i) => (
              <text
                key={`n-${i}`}
                x={cx}
                y={namaStartY + i * 14}
                fontFamily="system-ui, -apple-system, sans-serif"
                fontSize="11.5"
                fontWeight="600"
                fill="#1e293b"
                textAnchor="middle"
              >
                {line}
              </text>
            ))}

            {/* Keterangan Tambahan (Opsional) */}
            {hasSub &&
              box.sublabelLines.map((line, i) => (
                <text
                  key={`s-${i}`}
                  x={cx}
                  y={subStartY + i * 12}
                  fontFamily="system-ui, -apple-system, sans-serif"
                  fontSize="10"
                  fill="#64748b"
                  textAnchor="middle"
                >
                  {line}
                </text>
              ))}
          </g>
        );
      })}
    </svg>
  );
}
