'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  TANA_TORAJA_BOUNDS,
  TANA_TORAJA_POLYGON_LAT_LNG,
  isWithinTanaToraja,
} from '../lib/toraja-bounds';

interface ComplaintMapCanvasProps {
  lat: number | null;
  lng: number | null;
  mapType: 'roadmap' | 'satellite';
  onPick: (lat: number, lng: number) => void;
  onRejectOutside: (lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [-3.1032, 119.8517]; // Makale, Tana Toraja

interface GoogleLatLng {
  lat: () => number;
  lng: () => number;
}

interface GoogleMapMouseEvent {
  latLng: GoogleLatLng;
}

interface GoogleMarkerInstance {
  addListener: (event: string, cb: (ev: GoogleMapMouseEvent) => void) => void;
  setPosition: (pos: { lat: number; lng: number }) => void;
  setMap: (map: GoogleMapInstance | null) => void;
}

interface GooglePolygonInstance {
  addListener: (event: string, cb: (ev: GoogleMapMouseEvent) => void) => void;
}

interface GoogleMapInstance {
  setMapTypeId: (type: string) => void;
  panTo: (pos: { lat: number; lng: number }) => void;
  addListener: (event: string, cb: (ev: GoogleMapMouseEvent) => void) => void;
}

interface GoogleMapsGlobal {
  maps?: {
    Map: new (
      el: HTMLElement,
      opts: {
        center: { lat: number; lng: number };
        zoom: number;
        minZoom?: number;
        mapTypeId: string;
        streetViewControl: boolean;
        fullscreenControl: boolean;
        restriction?: {
          latLngBounds: { north: number; south: number; west: number; east: number };
          strictBounds?: boolean;
        };
      }
    ) => GoogleMapInstance;
    Marker: new (opts: {
      position: { lat: number; lng: number };
      map: GoogleMapInstance;
      draggable: boolean;
    }) => GoogleMarkerInstance;
    Polygon: new (opts: {
      paths: { lat: number; lng: number }[];
      strokeColor: string;
      strokeOpacity: number;
      strokeWeight: number;
      fillColor: string;
      fillOpacity: number;
      map: GoogleMapInstance;
      clickable?: boolean;
    }) => GooglePolygonInstance;
  };
}

declare global {
  interface Window {
    google?: GoogleMapsGlobal;
  }
}

export default function ComplaintMapCanvas({
  lat,
  lng,
  mapType,
  onPick,
  onRejectOutside,
}: ComplaintMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const leafletMarkerRef = useRef<L.Marker | null>(null);
  const leafletTileRef = useRef<L.TileLayer | null>(null);

  const gMapRef = useRef<GoogleMapInstance | null>(null);
  const gMarkerRef = useRef<GoogleMarkerInstance | null>(null);

  const latestCoordsRef = useRef<{ lat: number | null; lng: number | null }>({ lat, lng });
  latestCoordsRef.current = { lat, lng };

  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim();

  // Mode 1: Official Google Maps JS API (jika API Key tersedia di .env)
  useEffect(() => {
    if (!googleApiKey || !containerRef.current) return;

    let cancelled = false;
    const initGoogleMap = () => {
      if (cancelled || !containerRef.current || !window.google?.maps) return;

      const mapsApi = window.google.maps;
      const startPos = {
        lat: lat ?? DEFAULT_CENTER[0],
        lng: lng ?? DEFAULT_CENTER[1],
      };

      const map = new mapsApi.Map(containerRef.current, {
        center: startPos,
        zoom: lat !== null && lng !== null ? 16 : 12,
        minZoom: 10,
        mapTypeId: mapType === 'satellite' ? 'hybrid' : 'roadmap',
        streetViewControl: false,
        fullscreenControl: false,
        restriction: {
          latLngBounds: {
            north: TANA_TORAJA_BOUNDS.north + 0.08,
            south: TANA_TORAJA_BOUNDS.south - 0.08,
            west: TANA_TORAJA_BOUNDS.west - 0.08,
            east: TANA_TORAJA_BOUNDS.east + 0.08,
          },
          strictBounds: false,
        },
      });
      gMapRef.current = map;

      // Gambar batas wilayah Kabupaten Tana Toraja
      new mapsApi.Polygon({
        paths: TANA_TORAJA_POLYGON_LAT_LNG.map(([pLat, pLng]) => ({ lat: pLat, lng: pLng })),
        strokeColor: '#1F6B4A',
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: '#1F6B4A',
        fillOpacity: 0.06,
        map,
        clickable: false,
      });

      const placeOrMoveMarker = (newLat: number, newLng: number) => {
        if (!gMarkerRef.current) {
          const marker = new mapsApi.Marker({
            position: { lat: newLat, lng: newLng },
            map,
            draggable: true,
          });
          marker.addListener('dragend', (ev) => {
            const dLat = Number(ev.latLng.lat().toFixed(6));
            const dLng = Number(ev.latLng.lng().toFixed(6));
            if (!isWithinTanaToraja(dLat, dLng)) {
              const prev = latestCoordsRef.current;
              if (prev.lat !== null && prev.lng !== null) {
                marker.setPosition({ lat: prev.lat, lng: prev.lng });
              } else {
                marker.setMap(null);
                gMarkerRef.current = null;
              }
              onRejectOutside(dLat, dLng);
              return;
            }
            onPick(dLat, dLng);
          });
          gMarkerRef.current = marker;
        } else {
          gMarkerRef.current.setPosition({ lat: newLat, lng: newLng });
        }
      };

      if (lat !== null && lng !== null) {
        placeOrMoveMarker(lat, lng);
      }

      map.addListener('click', (e) => {
        const cLat = Number(e.latLng.lat().toFixed(6));
        const cLng = Number(e.latLng.lng().toFixed(6));
        if (!isWithinTanaToraja(cLat, cLng)) {
          onRejectOutside(cLat, cLng);
          return;
        }
        placeOrMoveMarker(cLat, cLng);
        onPick(cLat, cLng);
      });
    };

    if (window.google?.maps) {
      initGoogleMap();
    } else {
      const existingScript = document.getElementById('dlh-gmaps-script') as HTMLScriptElement | null;
      if (existingScript) {
        existingScript.addEventListener('load', initGoogleMap);
      } else {
        const script = document.createElement('script');
        script.id = 'dlh-gmaps-script';
        script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleApiKey)}`;
        script.async = true;
        script.defer = true;
        script.onload = initGoogleMap;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleApiKey]);

  // Update Google Maps mapType
  useEffect(() => {
    if (!googleApiKey || !gMapRef.current || !window.google?.maps) return;
    gMapRef.current.setMapTypeId(mapType === 'satellite' ? 'hybrid' : 'roadmap');
  }, [googleApiKey, mapType]);

  // Update Google Maps marker when lat/lng changes externally
  useEffect(() => {
    if (!googleApiKey || !gMapRef.current || !window.google?.maps) return;
    const mapsApi = window.google.maps;
    if (lat !== null && lng !== null) {
      const pos = { lat, lng };
      gMapRef.current.panTo(pos);
      if (!gMarkerRef.current) {
        const marker = new mapsApi.Marker({
          position: pos,
          map: gMapRef.current,
          draggable: true,
        });
        marker.addListener('dragend', (ev) => {
          const dLat = Number(ev.latLng.lat().toFixed(6));
          const dLng = Number(ev.latLng.lng().toFixed(6));
          if (!isWithinTanaToraja(dLat, dLng)) {
            const prev = latestCoordsRef.current;
            if (prev.lat !== null && prev.lng !== null) {
              marker.setPosition({ lat: prev.lat, lng: prev.lng });
            }
            onRejectOutside(dLat, dLng);
            return;
          }
          onPick(dLat, dLng);
        });
        gMarkerRef.current = marker;
      } else {
        gMarkerRef.current.setPosition(pos);
      }
    } else if (gMarkerRef.current) {
      gMarkerRef.current.setMap(null);
      gMarkerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleApiKey, lat, lng]);

  // Mode 2: Zero-Key Interactive Leaflet Map (Street + Satellite)
  useEffect(() => {
    if (googleApiKey || !containerRef.current) return;

    if (leafletMapRef.current) {
      leafletMapRef.current.remove();
      leafletMapRef.current = null;
      leafletMarkerRef.current = null;
    }

    const startLat = lat ?? DEFAULT_CENTER[0];
    const startLng = lng ?? DEFAULT_CENTER[1];

    const maxBounds = L.latLngBounds(
      [TANA_TORAJA_BOUNDS.south - 0.12, TANA_TORAJA_BOUNDS.west - 0.12],
      [TANA_TORAJA_BOUNDS.north + 0.12, TANA_TORAJA_BOUNDS.east + 0.12]
    );

    const map = L.map(containerRef.current, {
      center: [startLat, startLng],
      zoom: lat !== null && lng !== null ? 16 : 12,
      minZoom: 10,
      maxBounds,
      maxBoundsViscosity: 0.8,
    });
    leafletMapRef.current = map;

    const getTileUrl = (type: 'roadmap' | 'satellite') =>
      type === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const getAttr = (type: 'roadmap' | 'satellite') =>
      type === 'satellite' ? '&copy; Esri World Imagery' : '&copy; OpenStreetMap contributors';

    const tileLayer = L.tileLayer(getTileUrl(mapType), {
      attribution: getAttr(mapType),
      maxZoom: 19,
    }).addTo(map);
    leafletTileRef.current = tileLayer;

    // Gambar batas poligon wilayah Kabupaten Tana Toraja
    L.polygon(TANA_TORAJA_POLYGON_LAT_LNG, {
      color: '#1F6B4A',
      weight: 2,
      dashArray: '6, 4',
      fillColor: '#1F6B4A',
      fillOpacity: 0.06,
      interactive: false,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'dlh-incident-pin',
      html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#DC2626;border:3px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
    });

    const upsertMarker = (mLat: number, mLng: number) => {
      if (!leafletMarkerRef.current) {
        const marker = L.marker([mLat, mLng], {
          icon: pinIcon,
          draggable: true,
        }).addTo(map);
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const dLat = Number(pos.lat.toFixed(6));
          const dLng = Number(pos.lng.toFixed(6));
          if (!isWithinTanaToraja(dLat, dLng)) {
            const prev = latestCoordsRef.current;
            if (prev.lat !== null && prev.lng !== null) {
              marker.setLatLng([prev.lat, prev.lng]);
            } else {
              map.removeLayer(marker);
              leafletMarkerRef.current = null;
            }
            onRejectOutside(dLat, dLng);
            return;
          }
          onPick(dLat, dLng);
        });
        leafletMarkerRef.current = marker;
      } else {
        leafletMarkerRef.current.setLatLng([mLat, mLng]);
      }
    };

    if (lat !== null && lng !== null) {
      upsertMarker(lat, lng);
    }

    map.on('click', (e: L.LeafletMouseEvent) => {
      const cLat = Number(e.latlng.lat.toFixed(6));
      const cLng = Number(e.latlng.lng.toFixed(6));
      if (!isWithinTanaToraja(cLat, cLng)) {
        onRejectOutside(cLat, cLng);
        return;
      }
      upsertMarker(cLat, cLng);
      onPick(cLat, cLng);
    });

    return () => {
      map.remove();
      leafletMapRef.current = null;
      leafletMarkerRef.current = null;
      leafletTileRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleApiKey]);

  // Switch tile layer (Street <-> Satellite)
  useEffect(() => {
    if (googleApiKey || !leafletMapRef.current) return;
    if (leafletTileRef.current) {
      leafletMapRef.current.removeLayer(leafletTileRef.current);
    }
    const url =
      mapType === 'satellite'
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution =
      mapType === 'satellite' ? '&copy; Esri World Imagery' : '&copy; OpenStreetMap contributors';

    leafletTileRef.current = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(
      leafletMapRef.current
    );
  }, [googleApiKey, mapType]);

  // Sync marker position if GPS/Search updates lat/lng
  useEffect(() => {
    if (googleApiKey || !leafletMapRef.current) return;
    const map = leafletMapRef.current;

    if (lat !== null && lng !== null) {
      map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
      if (!leafletMarkerRef.current) {
        const pinIcon = L.divIcon({
          className: 'dlh-incident-pin',
          html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#DC2626;border:3px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        });
        const marker = L.marker([lat, lng], {
          icon: pinIcon,
          draggable: true,
        }).addTo(map);
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const dLat = Number(pos.lat.toFixed(6));
          const dLng = Number(pos.lng.toFixed(6));
          if (!isWithinTanaToraja(dLat, dLng)) {
            const prev = latestCoordsRef.current;
            if (prev.lat !== null && prev.lng !== null) {
              marker.setLatLng([prev.lat, prev.lng]);
            }
            onRejectOutside(dLat, dLng);
            return;
          }
          onPick(dLat, dLng);
        });
        leafletMarkerRef.current = marker;
      } else {
        leafletMarkerRef.current.setLatLng([lat, lng]);
      }
    } else if (leafletMarkerRef.current) {
      map.removeLayer(leafletMarkerRef.current);
      leafletMarkerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleApiKey, lat, lng]);

  return (
    <div
      ref={containerRef}
      className="w-full h-64 sm:h-72 rounded-xl border border-gray-300 z-0 bg-gray-100"
      aria-label="Peta interaktif untuk memilih titik lokasi kejadian di Kabupaten Tana Toraja"
    />
  );
}
