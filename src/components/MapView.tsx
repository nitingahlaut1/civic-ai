"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Category } from "@prisma/client";
import { categoryConfig } from "@/utils/helpers";

interface MapIssue {
  id: string;
  title: string;
  category: Category;
  latitude: number;
  longitude: number;
  address: string | null;
  verifiedCount: number;
}

interface MapViewProps {
  issues: MapIssue[];
}

export function MapView({ issues }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !mapRef.current || mapInstanceRef.current) return;

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      const defaultCenter: [number, number] =
        issues.length > 0
          ? [issues[0].latitude, issues[0].longitude]
          : [28.6139, 77.209];

      const map = L.map(mapRef.current!, {
        center: defaultCenter,
        zoom: 12,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // Add markers for each issue
      issues.forEach((issue) => {
        const catConfig = categoryConfig[issue.category];

        const icon = L.divIcon({
          className: "custom-marker",
          html: `<div style="
            width: 36px; height: 36px;
            background: linear-gradient(135deg, #14b8a6, #10b981);
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex; align-items: center; justify-content: center;
            box-shadow: 0 4px 12px rgba(20, 184, 166, 0.4);
            border: 2px solid white;
          ">
            <span style="transform: rotate(45deg); font-size: 16px;">${catConfig.icon}</span>
          </div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 36],
          popupAnchor: [0, -36],
        });

        const marker = L.marker([issue.latitude, issue.longitude], { icon }).addTo(map);

        marker.bindPopup(`
          <div style="min-width: 200px; font-family: system-ui;">
            <h3 style="margin: 0 0 4px 0; font-size: 14px; font-weight: 600;">
              <a href="/issues/${issue.id}" style="color: #14b8a6; text-decoration: none;">${issue.title}</a>
            </h3>
            <p style="margin: 0 0 4px 0; font-size: 12px; color: #94a3b8;">
              ${catConfig.icon} ${catConfig.label}
            </p>
            ${issue.address ? `<p style="margin: 0; font-size: 11px; color: #64748b;">📍 ${issue.address}</p>` : ""}
            <p style="margin: 4px 0 0 0; font-size: 11px; color: #10b981;">✓ ${issue.verifiedCount} verified</p>
          </div>
        `);
      });

      // Fit bounds if multiple issues
      if (issues.length > 1) {
        const group = L.featureGroup(
          issues.map((i) => L.marker([i.latitude, i.longitude]))
        );
        map.fitBounds(group.getBounds().pad(0.1));
      }

      mapInstanceRef.current = map;
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mounted, issues]);

  if (!mounted) {
    return (
      <div className="h-[500px] rounded-2xl bg-slate-800/50 border border-white/10 flex items-center justify-center">
        <div className="text-slate-400">Loading map...</div>
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className="h-[500px] rounded-2xl overflow-hidden border border-white/10"
      style={{ zIndex: 1 }}
    />
  );
}
