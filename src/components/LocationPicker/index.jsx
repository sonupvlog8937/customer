import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const INDIA_CENTER = [22.5, 79.0];

const userIcon = () =>
  L.divIcon({
    className: "lp-user-pin",
    html: `<div class="lp-user-pin__pulse"></div><div class="lp-user-pin__dot">📍</div>`,
    iconSize: [40, 48],
    iconAnchor: [20, 46],
  });

const marketIcon = (nearest, selected) =>
  L.divIcon({
    className: "lp-market-pin",
    html: `<div class="lp-market-pin__bubble${nearest ? " is-nearest" : ""}${selected ? " is-selected" : ""}">🏪</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });

const escapeHtml = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/**
 * Interactive Leaflet map. Click the map or drag the pin to choose a location.
 * Shows nearby markets, highlights the nearest and draws a line to the selected one.
 */
const LocationPicker = ({ value, markets = [], selectedMarketId, onPick, onSelectMarket, height = 380 }) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const userMarkerRef = useRef(null);
  const marketLayerRef = useRef(null);
  const lineRef = useRef(null);
  const onPickRef = useRef(onPick);
  const onSelectRef = useRef(onSelectMarket);
  const hasFlownRef = useRef(false);

  useEffect(() => { onPickRef.current = onPick; }, [onPick]);
  useEffect(() => { onSelectRef.current = onSelectMarket; }, [onSelectMarket]);

  // Init map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const map = L.map(containerRef.current, { zoomControl: false, attributionControl: true }).setView(INDIA_CENTER, 5);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    marketLayerRef.current = L.layerGroup().addTo(map);
    map.on("click", (e) => onPickRef.current?.(e.latlng.lat, e.latlng.lng, "manual"));
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 150);
    return () => {
      map.remove();
      mapRef.current = null;
      userMarkerRef.current = null;
      marketLayerRef.current = null;
      lineRef.current = null;
    };
  }, []);

  // Sync user pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const ok = value && Number.isFinite(value.lat) && Number.isFinite(value.lng);
    if (!ok) {
      if (userMarkerRef.current) { map.removeLayer(userMarkerRef.current); userMarkerRef.current = null; }
      return;
    }
    const latlng = [value.lat, value.lng];
    if (!userMarkerRef.current) {
      const marker = L.marker(latlng, { draggable: true, icon: userIcon(), zIndexOffset: 1000 }).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLatLng();
        onPickRef.current?.(p.lat, p.lng, "manual");
      });
      userMarkerRef.current = marker;
    } else {
      userMarkerRef.current.setLatLng(latlng);
    }
    if (!hasFlownRef.current) {
      hasFlownRef.current = true;
      map.setView(latlng, 15, { animate: true });
    } else if (!map.getBounds().contains(latlng)) {
      map.panTo(latlng, { animate: true });
    }
  }, [value?.lat, value?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync market markers + connecting line
  useEffect(() => {
    const map = mapRef.current;
    const layer = marketLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (lineRef.current) { map.removeLayer(lineRef.current); lineRef.current = null; }

    const valid = (markets || []).filter((m) => Number.isFinite(Number(m.latitude)) && Number.isFinite(Number(m.longitude)));
    valid.forEach((m, i) => {
      const selected = selectedMarketId ? String(m._id) === String(selectedMarketId) : i === 0;
      const marker = L.marker([Number(m.latitude), Number(m.longitude)], {
        icon: marketIcon(i === 0, selected),
        zIndexOffset: selected ? 500 : 0,
      });
      marker.bindTooltip(
        `<b>${escapeHtml(m.name)}</b>${m.distanceKm != null ? `<br/>${Number(m.distanceKm).toFixed(1)} km away` : ""}`,
        { direction: "top", offset: [0, -14] },
      );
      marker.on("click", () => onSelectRef.current?.(m));
      marker.addTo(layer);
    });

    const target = valid.find((m) => String(m._id) === String(selectedMarketId)) || valid[0];
    if (target && value && Number.isFinite(value.lat)) {
      lineRef.current = L.polyline(
        [[value.lat, value.lng], [Number(target.latitude), Number(target.longitude)]],
        { color: "#f97316", weight: 3, dashArray: "6 8", opacity: 0.85 },
      ).addTo(map);
      try {
        map.fitBounds(lineRef.current.getBounds(), { padding: [60, 60], maxZoom: 15, animate: true });
      } catch { /* ignore */ }
    }
  }, [markets, selectedMarketId, value?.lat, value?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasCoords = value && Number.isFinite(Number(value.lat)) && Number.isFinite(Number(value.lng));

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map || !hasCoords) return;
    map.setView([Number(value.lat), Number(value.lng)], 15, { animate: true });
  };

  return (
    <div className="lp-wrap" style={{ height }}>
      <style>{`
        .lp-wrap { position: relative; border-radius: 6px; overflow: hidden; border: 1px solid #cbd5e1; box-shadow: 0 12px 28px -18px rgba(15,23,42,.42); background: #e2e8f0; }
        .lp-map { position: absolute; inset: 0; z-index: 0; }
        .lp-hint { position: absolute; left: 10px; top: 10px; z-index: 500; background: rgba(15,23,42,.84); color: #fff; font-size: 11px; font-weight: 700; padding: 6px 10px; border-radius: 4px; backdrop-filter: blur(6px); pointer-events: none; }
        .lp-coords { position: absolute; left: 10px; bottom: 10px; z-index: 500; background: rgba(255,255,255,.94); color: #0f172a; font-size: 10.5px; font-weight: 700; padding: 4px 8px; border-radius: 4px; border: 1px solid #cbd5e1; box-shadow: 0 4px 10px rgba(15,23,42,.15); pointer-events: none; font-variant-numeric: tabular-nums; }
        .lp-recenter { position: absolute; right: 10px; top: 10px; z-index: 500; background: #ffffff; color: #3730a3; border: 1px solid #c7d2fe; border-radius: 5px; padding: 6px 10px; font-size: 11px; font-weight: 800; cursor: pointer; box-shadow: 0 4px 12px rgba(15,23,42,.18); transition: background .15s, color .15s; }
        .lp-recenter:hover { background: #4f46e5; color: #ffffff; border-color: #4f46e5; }
        .lp-user-pin { background: transparent; border: none; }
        .lp-user-pin__dot { position: absolute; left: 0; right: 0; top: 0; text-align: center; font-size: 34px; line-height: 40px; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); animation: lpDrop .45s cubic-bezier(.34,1.56,.64,1) both; }
        .lp-user-pin__pulse { position: absolute; left: 8px; bottom: 0; width: 24px; height: 12px; border-radius: 50%; background: rgba(249,115,22,.45); animation: lpPulse 1.8s ease-out infinite; }
        .lp-market-pin { background: transparent; border: none; }
        .lp-market-pin__bubble { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 17px; background: #fff; border: 2px solid #6366f1; box-shadow: 0 6px 14px -4px rgba(15,23,42,.45); transition: transform .2s; }
        .lp-market-pin__bubble:hover { transform: scale(1.12); }
        .lp-market-pin__bubble.is-nearest { border-color: #10b981; background: #ecfdf5; }
        .lp-market-pin__bubble.is-selected { border-color: #f97316; background: #fff7ed; transform: scale(1.18); box-shadow: 0 0 0 5px rgba(249,115,22,.22), 0 8px 16px -4px rgba(15,23,42,.5); }
        @keyframes lpDrop { from { opacity: 0; transform: translateY(-18px) scale(.7); } to { opacity: 1; transform: none; } }
        @keyframes lpPulse { 0% { transform: scale(.4); opacity: .9; } 100% { transform: scale(1.8); opacity: 0; } }
      `}</style>
      <div ref={containerRef} className="lp-map" />
      <div className="lp-hint">Tap on map or drag the pin to set location</div>
      {hasCoords && (
        <>
          <button type="button" className="lp-recenter" onClick={handleRecenter}>
            ◎ Recenter
          </button>
          <div className="lp-coords">
            {Number(value.lat).toFixed(4)}, {Number(value.lng).toFixed(4)}
          </div>
        </>
      )}
    </div>
  );
};

export default LocationPicker;
