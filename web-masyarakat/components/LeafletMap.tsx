'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LokasiItem, JenisLokasi } from '../lib/api';

interface LeafletMapProps {
  locations: LokasiItem[];
}

function getMarkerColor(jenis: JenisLokasi): string {
  switch (jenis) {
    case 'TPS':
      return '#DC2626'; // red-600
    case 'TPS3R':
      return '#059669'; // emerald-600
    case 'Bank Sampah':
      return '#2563EB'; // blue-600
    default:
      return '#1F6B4A';
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function LeafletMap({ locations }: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const defaultCenter: [number, number] = [-3.1032, 119.8517];
    const map = L.map(containerRef.current, {
      center: defaultCenter,
      zoom: 12,
      scrollWheelZoom: false,
    });

    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const bounds: [number, number][] = [];

    locations.forEach((loc) => {
      if (Number.isFinite(loc.lat) && Number.isFinite(loc.lng)) {
        const color = getMarkerColor(loc.jenis);
        const icon = L.divIcon({
          className: 'dlh-custom-marker',
          html: `<div style="width:24px;height:24px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          popupAnchor: [0, -12],
        });

        const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`;
        const badgeText = loc.badgeLabel || loc.jenis;
        const popupHtml = `
          <div style="min-width:200px;font-family:sans-serif;line-height:1.4;">
            <span style="display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:${color}1A;color:${color};margin-bottom:4px;">${escapeHtml(badgeText)}</span>
            <div style="font-weight:700;font-size:14px;color:#111827;margin-bottom:4px;">${escapeHtml(loc.nama)}</div>
            <div style="font-size:12px;color:#4B5563;margin-bottom:4px;">${escapeHtml(loc.alamat)}</div>
            <div style="font-size:12px;color:#374151;margin-bottom:8px;"><strong>Jam Buka:</strong> ${escapeHtml(loc.jamBuka)}</div>
            <a href="${dirUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#1F6B4A;color:#ffffff;font-size:12px;font-weight:600;padding:6px 10px;border-radius:6px;text-decoration:none;">Petunjuk Arah &rarr;</a>
          </div>
        `;

        L.marker([loc.lat, loc.lng], { icon }).addTo(map).bindPopup(popupHtml);
        bounds.push([loc.lat, loc.lng]);
      }
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [locations]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[360px] sm:h-[440px] z-0"
      aria-label="Peta Interaktif TPS, TPS3R, dan Bank Sampah di Kabupaten Tana Toraja"
    />
  );
}
