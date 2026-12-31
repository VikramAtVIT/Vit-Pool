'use client';
import { useEffect, useRef } from 'react';
import { VIT_LOCATION } from '@/lib/constants';

export interface MapPin {
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  type?: 'pickup' | 'destination' | 'vit';
  id?: string;
}

interface MapComponentProps {
  pins?: MapPin[];
  center?: { lat: number; lng: number };
  zoom?: number;
  height?: string;
  onPinClick?: (pin: MapPin) => void;
}

export default function MapComponent({
  pins = [],
  center = { lat: 18.495, lng: 73.84 },
  zoom = 12,
  height = '320px',
  onPinClick,
}: MapComponentProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapInstanceRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const markersLayerRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current) return;

    let isMounted = true;

    import('leaflet').then((L) => {
      if (!isMounted || !mapRef.current) return;

      if (!mapInstanceRef.current) {
        // Fix default icons
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
        });

        const map = L.map(mapRef.current, {
          zoomControl: true,
          scrollWheelZoom: false,
        }).setView([center.lat, center.lng], zoom);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        markersLayerRef.current = L.layerGroup().addTo(map);
        mapInstanceRef.current = map;
      }

      const map = mapInstanceRef.current;
      const layer = markersLayerRef.current;
      if (!map || !layer) return;

      layer.clearLayers();

      // VIT Pune Campus Icon
      const vitIcon = L.divIcon({
        html: `
          <div style="background:#15803d; color:white; padding:5px 9px; border-radius:8px; font-size:12px; font-weight:bold; white-space:nowrap; border:2px solid #4ade80; box-shadow:0 3px 10px rgba(0,0,0,0.5); display:flex; align-items:center; gap:4px;">
            <span>🎓</span> <span>VIT Pune (Bibwewadi)</span>
          </div>
        `,
        className: 'vit-marker',
        iconAnchor: [65, 24],
      });

      const vitMarker = L.marker([VIT_LOCATION.lat, VIT_LOCATION.lng], { icon: vitIcon }).addTo(layer);
      vitMarker.bindPopup(`
        <div style="color:#0f172a; font-family:sans-serif; padding:4px;">
          <h4 style="margin:0; font-weight:bold; font-size:14px; color:#15803d;">Vishwakarma Institute of Technology</h4>
          <p style="margin:4px 0 0; font-size:12px; color:#475569;">Bibwewadi, Pune - Main Campus Hub</p>
        </div>
      `);

      // Add pins
      pins.forEach((pin) => {
        const isSelected = pin.type === 'destination';
        const bg = isSelected ? '#059669' : '#0284c7';
        const border = isSelected ? '#34d399' : '#38bdf8';

        const customIcon = L.divIcon({
          html: `
            <div style="background:${bg}; color:white; padding:4px 8px; border-radius:6px; font-size:11px; font-weight:600; white-space:nowrap; border:2px solid ${border}; box-shadow:0 2px 6px rgba(0,0,0,0.4); cursor:pointer;">
              📍 ${pin.label}
            </div>
          `,
          className: 'locality-marker',
          iconAnchor: [35, 18],
        });

        const marker = L.marker([pin.lat, pin.lng], { icon: customIcon }).addTo(layer);

        if (pin.sublabel) {
          marker.bindPopup(`
            <div style="color:#0f172a; font-family:sans-serif; padding:2px;">
              <strong style="font-size:13px;">${pin.label}</strong>
              <div style="font-size:11px; color:#64748b; margin-top:2px;">${pin.sublabel}</div>
            </div>
          `);
        }

        marker.on('click', () => {
          if (onPinClick) onPinClick(pin);
        });

        // Polyline connecting pickup hub directly to VIT Pune
        L.polyline(
          [
            [pin.lat, pin.lng],
            [VIT_LOCATION.lat, VIT_LOCATION.lng],
          ],
          {
            color: '#22c55e',
            weight: 3,
            opacity: 0.65,
            dashArray: '6, 8',
          }
        ).addTo(layer);
      });
    });

    return () => {
      isMounted = false;
    };
  }, [pins, center.lat, center.lng, zoom, onPinClick]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-green-700 shadow-xl bg-green-900/30">
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"
      />
      <div ref={mapRef} style={{ height, width: '100%' }} />
    </div>
  );
}
