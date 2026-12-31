"use client";

import { useEffect, useRef } from "react";
import type LType from "leaflet";

export interface PuneMapHub {
  name: string;
  lat: number;
  lng: number;
  rideCount: number;
}

export interface PuneMapCabPin {
  id: string;
  service: string;
  pickupPoint: string;
  destination: string;
  lat: number;
  lng: number;
  seats: number;
  fare: number;
}

interface PuneMapProps {
  hubs?: PuneMapHub[];
  selectedLocality?: string;
  onSelectLocality?: (locality: string) => void;
  cabShares?: PuneMapCabPin[];
}

const VIT = { name: "VIT Pune", lat: 18.4635, lng: 73.8606 };
const DEFAULT_HUBS: PuneMapHub[] = [
  { name: "Kothrud", lat: 18.5074, lng: 73.8077, rideCount: 0 },
  { name: "Baner", lat: 18.56, lng: 73.7904, rideCount: 0 },
  { name: "Hadapsar", lat: 18.5089, lng: 73.9259, rideCount: 0 },
  { name: "Warje", lat: 18.4847, lng: 73.812, rideCount: 0 },
  { name: "Karve Nagar", lat: 18.4927, lng: 73.8302, rideCount: 0 },
  { name: "Katraj", lat: 18.453, lng: 73.863, rideCount: 0 },
];

const ROUTE_COLORS = ["#d59a5d", "#8d9f72", "#bc8a77", "#628c8a", "#8d7ba2", "#708d70"];

export default function PuneMap({
  hubs = DEFAULT_HUBS,
  selectedLocality = "All areas",
  onSelectLocality,
  cabShares = [],
}: PuneMapProps) {
  const mapElement = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);
  const callbackRef = useRef(onSelectLocality);
  callbackRef.current = onSelectLocality;

  const renderLayers = useRef<(() => void) | null>(null);

  useEffect(() => {
    renderLayers.current = () => {
      const L = leafletRef.current;
      const map = mapRef.current;
      const layerGroup = layerGroupRef.current;
      if (!L || !map || !layerGroup) return;

      layerGroup.clearLayers();

      const campusIcon = L.divIcon({
        className: "campus-map-marker",
        html: '<span class="campus-map-marker-pin">V</span>',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const activeHubs = hubs.length ? hubs : DEFAULT_HUBS;

      activeHubs.forEach((hub, index) => {
        const isSelected = selectedLocality !== "All areas" && selectedLocality.toLowerCase() === hub.name.toLowerCase();
        const color = isSelected ? "#c43b40" : ROUTE_COLORS[index % ROUTE_COLORS.length];

        L.polyline(
          [
            [hub.lat, hub.lng],
            [VIT.lat, VIT.lng],
          ],
          {
            color,
            weight: isSelected ? 3.5 : hub.rideCount > 0 ? 2.2 : 1.5,
            opacity: isSelected ? 0.9 : hub.rideCount > 0 ? 0.6 : 0.3,
            dashArray: isSelected ? undefined : "5 5",
          }
        ).addTo(layerGroup);

        const badge = hub.rideCount > 0 ? `<b class="hub-count-badge">${hub.rideCount}</b>` : "";
        const hubIcon = L.divIcon({
          className: `hub-map-marker ${isSelected ? "hub-map-selected" : ""} ${hub.rideCount > 0 ? "hub-has-rides" : ""}`,
          html: `<span>${badge}</span>`,
          iconSize: isSelected ? [20, 20] : [16, 16],
          iconAnchor: isSelected ? [10, 10] : [8, 8],
        });

        const marker = L.marker([hub.lat, hub.lng], { icon: hubIcon })
          .bindTooltip(
            `${hub.name}${hub.rideCount > 0 ? ` · ${hub.rideCount} ride${hub.rideCount === 1 ? "" : "s"}` : " · click to filter"}`,
            { direction: "top", offset: [0, -8] }
          )
          .addTo(layerGroup);

        marker.on("click", () => {
          if (callbackRef.current) {
            callbackRef.current(isSelected ? "All areas" : hub.name);
          }
        });
      });

      // Plot live cab-share pickups with small offset when sharing campus coordinates
      cabShares.forEach((cab, index) => {
        const offsetLat = cab.lat + ((index % 3) - 1) * 0.0022;
        const offsetLng = cab.lng + (Math.floor(index / 3) % 2 === 0 ? 0.0024 : -0.0024);
        const cabIcon = L.divIcon({
          className: "cab-map-marker",
          html: `<span>${cab.service.slice(0, 1)}</span>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9],
        });
        L.marker([offsetLat, offsetLng], { icon: cabIcon })
          .bindTooltip(
            `${cab.service}: ${cab.pickupPoint} → ${cab.destination} · ₹${cab.fare} (${cab.seats} left)`,
            { direction: "top", offset: [0, -8] }
          )
          .addTo(layerGroup);
      });

      L.marker([VIT.lat, VIT.lng], { icon: campusIcon })
        .bindTooltip(`${VIT.name} · Bibwewadi`, { direction: "top", offset: [0, -10] })
        .addTo(layerGroup);

      const selectedHub = activeHubs.find(
        (h) => selectedLocality !== "All areas" && h.name.toLowerCase() === selectedLocality.toLowerCase()
      );
      if (selectedHub) {
        map.flyToBounds(
          L.latLngBounds([
            [selectedHub.lat, selectedHub.lng],
            [VIT.lat, VIT.lng],
          ]).pad(0.35),
          { maxZoom: 14, duration: 0.45 }
        );
      } else {
        map.flyTo([18.502, 73.85], 11.5, { duration: 0.4 });
      }
    };
  }, [hubs, selectedLocality, cabShares]);

  useEffect(() => {
    if (typeof window === "undefined" || !mapElement.current) return;
    let cancelled = false;

    import("leaflet").then((leafletModule) => {
      if (cancelled || !mapElement.current) return;
      const L = (leafletModule.default || leafletModule) as typeof LType;

      const map = L.map(mapElement.current, {
        center: [18.502, 73.85],
        zoom: 11.5,
        zoomControl: false,
        attributionControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      L.control.zoom({ position: "bottomright" }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);

      leafletRef.current = L;
      mapRef.current = map;
      layerGroupRef.current = layerGroup;

      renderLayers.current?.();
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    renderLayers.current?.();
  }, [hubs, selectedLocality, cabShares]);

  return (
    <div
      ref={mapElement}
      className="pune-map"
      aria-label="Interactive OpenStreetMap showing Pune pickup hubs, live cab shares, and routes to VIT Pune"
      role="region"
    />
  );
}
