// Free OpenStreetMap Nominatim helpers (search + reverse geocode) and recent-location storage.
const NOMINATIM = "https://nominatim.openstreetmap.org";
const RECENT_KEY = "zd_gm_recent_locations";
const reverseCache = new Map();

const roundKey = (lat, lng) => `${lat.toFixed(4)},${lng.toFixed(4)}`;

export const shortenAddress = (displayName = "") =>
  String(displayName).split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4).join(", ");

export const searchPlaces = async (query, signal) => {
  const q = String(query || "").trim();
  if (q.length < 3) return [];
  const url = `${NOMINATIM}/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Search failed");
  const rows = await res.json();
  return (rows || [])
    .map((r) => ({
      id: String(r.place_id),
      lat: Number(r.lat),
      lng: Number(r.lon),
      title: shortenAddress(r.display_name),
      full: r.display_name,
    }))
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
};

export const reverseGeocode = async (lat, lng, signal) => {
  const key = roundKey(lat, lng);
  if (reverseCache.has(key)) return reverseCache.get(key);
  const url = `${NOMINATIM}/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("Reverse geocode failed");
  const data = await res.json();
  const result = {
    address: data?.display_name ? shortenAddress(data.display_name) : "",
    full: data?.display_name || "",
    pincode: data?.address?.postcode || "",
    city: data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.county || "",
  };
  reverseCache.set(key, result);
  return result;
};

export const getRecentLocations = () => {
  try {
    const rows = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(rows) ? rows.filter((r) => Number.isFinite(r?.lat) && Number.isFinite(r?.lng)) : [];
  } catch {
    return [];
  }
};

export const pushRecentLocation = ({ lat, lng, address, source }) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  try {
    const next = [
      { lat, lng, address: address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`, source: source || "manual", at: Date.now() },
      ...getRecentLocations().filter((r) => Math.abs(r.lat - lat) > 0.0005 || Math.abs(r.lng - lng) > 0.0005),
    ].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch { /* ignore quota */ }
};

export const clearRecentLocations = () => {
  try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ }
};
