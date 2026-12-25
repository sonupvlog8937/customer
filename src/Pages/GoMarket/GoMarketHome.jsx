import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { fetchNearbyMarkets, savePreferredMarket } from "../../store/goMarketSlice";
import { fetchDataFromApi } from "../../utils/api";
import {
  searchPlaces,
  reverseGeocode,
  getRecentLocations,
  pushRecentLocation,
  clearRecentLocations,
} from "../../utils/geocode";
import LocationPicker from "../../components/LocationPicker";
import { STYLES } from "./shared";

const isValidPin = (p) =>
  p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !(p.lat === 0 && p.lng === 0);

const geoErrorMessage = (err) => {
  if (!err) return "Unable to detect location.";
  if (err.code === 1) return "Location permission denied. Allow location access in your browser or pick a spot on the map.";
  if (err.code === 2) return "Your device could not determine a location. Try again or pick on the map.";
  if (err.code === 3) return "Location request timed out. Try again or pick on the map.";
  return "Unable to detect location. Pick a spot on the map instead.";
};

const getPosition = (options) =>
  new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, options));

const GoMarketHome = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const isLogin = useSelector((s) => s.app.isLogin);
  const authChecking = useSelector((s) => s.app.authChecking);
  const userData = useSelector((s) => s.app.userData);

  const [collections, setCollections] = useState([]);
  const [mode, setMode] = useState("map"); // "gps" | "map"
  const [pin, setPin] = useState(null); // { lat, lng, source, accuracy }
  const [address, setAddress] = useState("");
  const [addrLoading, setAddrLoading] = useState(false);
  const [markets, setMarkets] = useState([]);
  const [meta, setMeta] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [recent, setRecent] = useState(() => getRecentLocations());

  const nearbyReqRef = useRef(0);
  const reverseAbortRef = useRef(null);
  const searchAbortRef = useRef(null);
  const savedInitRef = useRef(false);
  const searchWrapRef = useRef(null);

  const isEditFlow = useMemo(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get("edit") === "true" || p.get("updateLocation") === "true";
  }, []);

  // Auth + auto-open preferred market (unless user came to change location)
  useEffect(() => {
    if (authChecking) return;
    if (!isLogin) {
      navigate("/login", {
        replace: true,
        state: { from: `${location.pathname}${location.search}` },
      });
      return;
    }
    if (userData?.preferredMarketId && !isEditFlow) {
      navigate(`/go-market/market/${userData.preferredMarketId}`, { replace: true });
    }
  }, [authChecking, isLogin, userData, navigate, isEditFlow, location.pathname, location.search]);

  useEffect(() => {
    fetchDataFromApi("/api/settings/commerce")
      .then((res) => setCollections((res?.data?.collections || []).filter((c) => c.isActive !== false)))
      .catch(() => {});
  }, []);

  // Close suggestion dropdown on outside click
  useEffect(() => {
    const onDoc = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const resolveAddress = useCallback(async (lat, lng, presetAddress) => {
    reverseAbortRef.current?.abort();
    if (presetAddress) {
      setAddress(presetAddress);
      setAddrLoading(false);
      return;
    }
    const controller = new AbortController();
    reverseAbortRef.current = controller;
    setAddrLoading(true);
    try {
      const r = await reverseGeocode(lat, lng, controller.signal);
      setAddress(r.address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } catch (e) {
      if (e?.name !== "AbortError") setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      if (reverseAbortRef.current === controller) setAddrLoading(false);
    }
  }, []);

  const applyPin = useCallback((lat, lng, source, extra = {}) => {
    setPin({ lat, lng, source, accuracy: extra.accuracy ?? null });
    setSelectedId(null);
    resolveAddress(lat, lng, extra.address);
  }, [resolveAddress]);

  // Prefill with the user's previously saved location
  useEffect(() => {
    if (savedInitRef.current) return;
    const coords = userData?.goMarketLocation?.coordinates;
    if (Array.isArray(coords) && coords.length === 2) {
      const [lng, lat] = coords.map(Number);
      if (isValidPin({ lat, lng })) {
        savedInitRef.current = true;
        applyPin(lat, lng, "saved", { address: userData.goMarketLocation.address || "" });
      }
    }
  }, [userData, applyPin]);

  // Live nearest-market lookup whenever the pin moves
  useEffect(() => {
    if (!isValidPin(pin)) return undefined;
    const reqId = ++nearbyReqRef.current;
    setNearbyLoading(true);
    setNearbyError("");
    const timer = setTimeout(async () => {
      try {
        const res = await dispatch(fetchNearbyMarkets({ latitude: pin.lat, longitude: pin.lng })).unwrap();
        if (reqId !== nearbyReqRef.current) return;
        if (res?.error) throw new Error(res?.message || "Failed");
        setMarkets(res?.data || []);
        setMeta(res?.meta || null);
      } catch (e) {
        if (reqId !== nearbyReqRef.current) return;
        setMarkets([]);
        setMeta(null);
        setNearbyError(e?.message || "Could not load nearby markets");
      } finally {
        if (reqId === nearbyReqRef.current) setNearbyLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [pin?.lat, pin?.lng, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps

  // Debounced place search
  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setSuggestions([]);
      setSearching(false);
      return undefined;
    }
    const timer = setTimeout(async () => {
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setSearching(true);
      try {
        const rows = await searchPlaces(q, controller.signal);
        setSuggestions(rows);
      } catch (e) {
        if (e?.name !== "AbortError") setSuggestions([]);
      } finally {
        if (searchAbortRef.current === controller) setSearching(false);
      }
    }, 420);
    return () => clearTimeout(timer);
  }, [query]);

  const handleUseCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setGeoError("Location is not supported by this browser. Pick a spot on the map.");
      toast.error("Location not supported");
      return;
    }
    setMode("gps");
    setGeoLoading(true);
    setGeoError("");
    try {
      let position;
      try {
        position = await getPosition({ enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
      } catch (err) {
        if (err?.code === 3 || err?.code === 2) {
          position = await getPosition({ enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
        } else {
          throw err;
        }
      }
      const { latitude, longitude, accuracy } = position.coords;
      applyPin(latitude, longitude, "gps", { accuracy });
      toast.success("Current location detected");
    } catch (err) {
      const msg = geoErrorMessage(err);
      setGeoError(msg);
      toast.error(msg.split(".")[0]);
      setMode("map");
    } finally {
      setGeoLoading(false);
    }
  };

  const handleMapPick = useCallback((lat, lng) => {
    setMode("map");
    setGeoError("");
    applyPin(lat, lng, "manual");
  }, [applyPin]);

  const handleSuggestionClick = (s) => {
    setShowSuggestions(false);
    setQuery(s.title);
    setMode("map");
    applyPin(s.lat, s.lng, "manual", { address: s.title });
  };

  const handleRecentClick = (r) => {
    setMode("map");
    applyPin(r.lat, r.lng, r.source === "gps" ? "gps" : "manual", { address: r.address });
  };

  const handleSelectMarket = useCallback((m) => setSelectedId(m?._id || null), []);

  const effectiveMarket = useMemo(
    () => markets.find((m) => String(m._id) === String(selectedId)) || markets[0] || null,
    [markets, selectedId],
  );

  const handleConfirm = async () => {
    if (!isValidPin(pin) || !effectiveMarket) return;
    setSaving(true);
    try {
      const result = await dispatch(
        savePreferredMarket({
          marketId: effectiveMarket._id,
          location: { lat: pin.lat, lng: pin.lng },
          address: address || `Location: ${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`,
          forceLocationUpdate: true,
          source: pin.source === "gps" ? "gps" : "manual",
          accuracy: pin.accuracy,
        }),
      ).unwrap();
      if (result && (result.success || result.error === false)) {
        pushRecentLocation({ lat: pin.lat, lng: pin.lng, address, source: pin.source });
        setRecent(getRecentLocations());
        toast.success(`Delivering to ${effectiveMarket.name}`);
        navigate(`/go-market/market/${effectiveMarket._id}`);
      } else {
        toast.error(result?.message || "Could not save your location. Please try again.");
      }
    } catch {
      toast.error("Could not save your location. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const nearest = markets[0] || null;
  const outOfArea = meta && meta.inServiceArea === false && nearest;
  const hasPin = isValidPin(pin);

  return (
    <div className="gmp-root">
      <style>{STYLES}</style>
      <style>{GMH_STYLES}</style>

      <section className="gmp-hero gmh-hero">
        <div className="gmp-container">
          <p className="gmp-eyebrow">Quick commerce · 10–30 min delivery</p>
          <h1>Go Market</h1>
          <p>
            Share your delivery spot — use your current location or drop a pin anywhere on the map.
            We save the exact coordinates and open your nearest market.
          </p>

          <div className="gmh-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "gps"}
              className={`gmh-tab gmh-tab--gps${mode === "gps" ? " is-active" : ""}${geoLoading ? "" : " is-blink"}`}
              onClick={handleUseCurrentLocation}
              disabled={geoLoading}
            >
              <span className="gmh-tab__icon">{geoLoading ? <span className="gmh-spin" /> : "🎯"}</span>
              <span>
                <b>{geoLoading ? "Detecting…" : "Use current location"}</b>
                <small>GPS · most accurate</small>
              </span>
              <span className="gmh-tab__rec">Recommended
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "map"}
              className={`gmh-tab gmh-tab--map${mode === "map" ? " is-active" : ""}`}
              onClick={() => setMode("map")}
            >
              <span className="gmh-tab__icon">🗺️</span>
              <span>
                <b>Pick on map</b>
                <small>Search or drop a pin</small>
              </span>
            </button>
          </div>
        </div>
      </section>

      <div className="gmp-container gmh-body">
        <div className="gmh-grid">
          {/* ───────── Left control panel ───────── */}
          <aside className="gmh-panel">
            <div className="gmh-search" ref={searchWrapRef}>
              <span className="gmh-search__icon">🔍</span>
              <input
                className="gmh-search__input"
                value={query}
                placeholder="Search area, street, landmark or pincode…"
                onChange={(e) => { setQuery(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                autoComplete="off"
              />
              {query && (
                <button type="button" className="gmh-search__clear" onClick={() => { setQuery(""); setSuggestions([]); }}>✕</button>
              )}
              {showSuggestions && query.trim().length >= 3 && (
                <div className="gmh-suggest">
                  {searching && <div className="gmh-suggest__row gmh-muted">Searching places…</div>}
                  {!searching && suggestions.length === 0 && <div className="gmh-suggest__row gmh-muted">No places found. Try a different spelling or tap the map.</div>}
                  {suggestions.map((s) => (
                    <button type="button" key={s.id} className="gmh-suggest__row" onClick={() => handleSuggestionClick(s)}>
                      <span>📌</span>
                      <span>
                        <b>{s.title.split(",")[0]}</b>
                        <small>{s.title.split(",").slice(1).join(",").trim() || s.full}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {geoError && <div className="gmh-alert gmh-alert--warn">⚠️ {geoError}</div>}

            <div className={`gmh-loc${hasPin ? " is-set" : ""}`}>
              <div className="gmh-loc__head">
                <span className="gmh-loc__label">Delivery location</span>
                {hasPin && (
                  <span className={`gmh-badge gmh-badge--${pin.source === "gps" ? "green" : pin.source === "saved" ? "indigo" : "orange"}`}>
                    {pin.source === "gps" ? "GPS" : pin.source === "saved" ? "Saved" : "Manual pin"}
                  </span>
                )}
              </div>
              {hasPin ? (
                <>
                  <p className="gmh-loc__addr">{addrLoading ? "Finding address…" : address || "Selected location"}</p>
                  <div className="gmh-coords">
                    <span><i>Lat</i>{pin.lat.toFixed(6)}</span>
                    <span><i>Lng</i>{pin.lng.toFixed(6)}</span>
                    {pin.accuracy != null && <span><i>±</i>{Math.round(pin.accuracy)} m</span>}
                  </div>
                </>
              ) : (
                <p className="gmh-muted">No location chosen yet. Use GPS, search an address, or tap anywhere on the map.</p>
              )}
            </div>

            {recent.length > 0 && (
              <div className="gmh-recent">
                <div className="gmh-recent__head">
                  <span>Recent locations</span>
                  <button type="button" onClick={() => { clearRecentLocations(); setRecent([]); }}>Clear</button>
                </div>
                <div className="gmh-recent__list">
                  {recent.map((r) => (
                    <button type="button" key={`${r.lat}-${r.lng}`} className="gmh-recent__chip" onClick={() => handleRecentClick(r)}>
                      {r.source === "gps" ? "🎯" : "📌"} {String(r.address).split(",").slice(0, 2).join(",")}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* ───────── Map ───────── */}
          <div className="gmh-map">
            <LocationPicker
              value={hasPin ? pin : null}
              markets={markets}
              selectedMarketId={effectiveMarket?._id}
              onPick={handleMapPick}
              onSelectMarket={handleSelectMarket}
              height={430}
            />
          </div>
        </div>

        {/* ───────── Nearest markets ───────── */}
        <section className="gmh-results">
          <div className="gmh-results__head">
            <h2>Nearest markets</h2>
            {nearbyLoading && <span className="gmh-muted">Finding markets…</span>}
            {!nearbyLoading && hasPin && markets.length > 0 && <span className="gmh-muted">{markets.length} found · sorted by distance</span>}
          </div>

          {!hasPin && (
            <div className="gmp-empty">
              <span className="gmp-empty-icon">📍</span>
              Choose your location above to see the nearest Go Market.
            </div>
          )}

          {nearbyError && <div className="gmh-alert gmh-alert--error">❌ {nearbyError}</div>}

          {hasPin && !nearbyLoading && !nearbyError && markets.length === 0 && (
            <div className="gmp-empty">
              <span className="gmp-empty-icon">🏪</span>
              No Go Market is available near this spot yet. Try moving the pin closer to a city.
            </div>
          )}

          {outOfArea && (
            <div className="gmh-alert gmh-alert--warn">
              ⚠️ The nearest market is {Number(nearest.distanceKm).toFixed(1)} km away — outside our usual {meta.serviceRadiusKm} km delivery radius. Delivery may be slower or unavailable.
            </div>
          )}

          <div className="gmh-cards">
            {markets.map((m, i) => {
              const active = effectiveMarket && String(effectiveMarket._id) === String(m._id);
              return (
                <button
                  type="button"
                  key={m._id}
                  className={`gmh-card${active ? " is-active" : ""}`}
                  style={{ "--i": i }}
                  onClick={() => handleSelectMarket(m)}
                >
                  <span className="gmh-card__rank">{i + 1}</span>
                  <span className="gmh-card__main">
                    <b>{m.name}</b>
                    <small>{[m.city, m.state, m.pincode].filter(Boolean).join(" · ")}</small>
                  </span>
                  <span className="gmh-card__side">
                    <em>{Number(m.distanceKm).toFixed(1)} km</em>
                    <small>~{m.etaMinutes || Math.round(m.distanceKm * 6) + 10} min</small>
                  </span>
                  {i === 0 && <span className="gmh-card__tag">Nearest</span>}
                </button>
              );
            })}
          </div>
        </section>

        {collections.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <p style={{ fontSize: 12, fontWeight: 800, color: "#64748b", marginBottom: 10 }}>Collections</p>
            <div className="gmp-chip-row">
              {collections.map((c, i) => (
                <button key={`${c.title}-${i}`} className="gmp-chip active" type="button">
                  {c.image ? <img src={c.image} alt="" style={{ width: 22, height: 22, borderRadius: 999, objectFit: "cover", marginRight: 6 }} /> : null}
                  {c.title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ───────── Sticky confirm bar ───────── */}
      {hasPin && effectiveMarket && (
        <div className="gmh-confirm">
          <div className="gmh-confirm__info">
            <b>{effectiveMarket.name}</b>
            <small>
              {Number(effectiveMarket.distanceKm).toFixed(1)} km · ~{effectiveMarket.etaMinutes || Math.round(effectiveMarket.distanceKm * 6) + 10} min
              {" · "}{addrLoading ? "…" : (address || "your location")}
            </small>
          </div>
          <button type="button" className="gmh-confirm__btn" onClick={handleConfirm} disabled={saving || addrLoading}>
            {saving ? <span className="gmh-spin" /> : "Confirm & open market →"}
          </button>
        </div>
      )}
    </div>
  );
};

const GMH_STYLES = `
.gmh-hero { background: linear-gradient(130deg, #0f172a 0%, #312e81 45%, #7c3aed 80%, #ec4899 120%); position: relative; overflow: hidden; }
.gmh-hero::after { content: ""; position: absolute; width: 320px; height: 320px; right: -80px; top: -120px; border-radius: 50%; background: radial-gradient(circle, rgba(255,255,255,.22), transparent 70%); }
.gmh-tabs { display: grid; grid-template-columns: repeat(2, minmax(0, 300px)); gap: 12px; margin-top: 22px; position: relative; z-index: 1; }
.gmh-tab { display: flex; align-items: center; gap: 12px; text-align: left; padding: 12px 16px; border-radius: 10px; cursor: pointer; color: #fff; border: 1.5px solid rgba(255,255,255,.28); background: rgba(255,255,255,.1); backdrop-filter: blur(10px); transition: all .25s; font-family: inherit; }
.gmh-tab b { display: block; font-size: 14px; }
.gmh-tab small { display: block; font-size: 11px; opacity: .8; margin-top: 1px; }
.gmh-tab:hover:not(:disabled) { transform: translateY(-2px); background: rgba(255,255,255,.2); }
.gmh-tab.is-active { background: #fff; color: #0f172a; border-color: #fff; box-shadow: 0 14px 28px -14px rgba(0,0,0,.6); }
.gmh-tab--gps.is-active .gmh-tab__icon { background: linear-gradient(135deg, #10b981, #14b8a6); }
.gmh-tab--map.is-active .gmh-tab__icon { background: linear-gradient(135deg, #f97316, #ec4899); }
.gmh-tab__icon { width: 38px; height: 38px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 19px; background: rgba(255,255,255,.18); flex-shrink: 0; }
.gmh-tab--gps { position: relative; background: linear-gradient(120deg, #10b981, #14b8a6 55%, #06b6d4); border-color: #fff; box-shadow: 0 0 0 0 rgba(16,185,129,.7); }
.gmh-tab--gps.is-blink { animation: gmhBlink 1.3s ease-in-out infinite; }
.gmh-tab--gps.is-blink .gmh-tab__icon { animation: gmhIconBlink 1.3s ease-in-out infinite; }
.gmh-tab--gps.is-active { background: #fff; }
.gmh-tab--gps:hover:not(:disabled) { background: linear-gradient(120deg, #059669, #0d9488 55%, #0891b2); }
.gmh-tab--gps.is-active:hover:not(:disabled) { background: #fff; }
.gmh-tab__rec { position: absolute; top: -9px; right: 12px; background: #facc15; color: #422006; font-size: 9.5px; font-weight: 800; letter-spacing: .04em; padding: 2px 9px; border-radius: 999px; text-transform: uppercase; animation: gmhTag 1.3s ease-in-out infinite; }
@keyframes gmhBlink { 0%, 100% { box-shadow: 0 0 0 0 rgba(16,185,129,.75), 0 10px 24px -10px rgba(16,185,129,.7); filter: brightness(1); } 50% { box-shadow: 0 0 0 10px rgba(16,185,129,0), 0 14px 32px -8px rgba(16,185,129,.95); filter: brightness(1.18); } }
@keyframes gmhIconBlink { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); background: rgba(255,255,255,.4); } }
@keyframes gmhTag { 0%, 100% { opacity: 1; } 50% { opacity: .45; } }
.gmh-spin { width: 16px; height: 16px; border-radius: 50%; border: 2.5px solid currentColor; border-top-color: transparent; display: inline-block; animation: gmhSpin .7s linear infinite; }
@keyframes gmhSpin { to { transform: rotate(360deg); } }
.gmh-body { padding-top: 22px; padding-bottom: 110px; }
.gmh-grid { display: grid; grid-template-columns: 360px minmax(0, 1fr); gap: 18px; align-items: start; }
.gmh-panel { display: flex; flex-direction: column; gap: 14px; }
.gmh-search { position: relative; }
.gmh-search__input { width: 100%; height: 46px; border-radius: 9px; border: 1.5px solid #e2e8f0; background: #fff; padding: 0 38px 0 40px; font-size: 14px; outline: none; font-family: inherit; transition: all .2s; }
.gmh-search__input:focus { border-color: #7c3aed; box-shadow: 0 0 0 4px rgba(124,58,237,.14); }
.gmh-search__icon { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); opacity: .55; }
.gmh-search__clear { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: #f1f5f9; width: 24px; height: 24px; border-radius: 50%; cursor: pointer; font-size: 11px; color: #64748b; }
.gmh-suggest { position: absolute; z-index: 1200; left: 0; right: 0; top: calc(100% + 6px); background: #fff; border-radius: 9px; border: 1px solid #e2e8f0; box-shadow: 0 20px 40px -18px rgba(15,23,42,.45); overflow: hidden; max-height: 320px; overflow-y: auto; }
.gmh-suggest__row { display: flex; width: 100%; gap: 10px; text-align: left; padding: 10px 14px; border: none; background: #fff; cursor: pointer; font-family: inherit; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
button.gmh-suggest__row:hover { background: #f5f3ff; }
.gmh-suggest__row b { display: block; font-size: 13px; color: #0f172a; }
.gmh-suggest__row small { display: block; font-size: 11.5px; color: #64748b; margin-top: 1px; }
.gmh-muted { color: #94a3b8; font-size: 12.5px; }
.gmh-loc { background: #fff; border: 1.5px dashed #cbd5e1; border-radius: 10px; padding: 14px 16px; transition: all .25s; }
.gmh-loc.is-set { border-style: solid; border-color: #c4b5fd; background: linear-gradient(160deg, #faf5ff, #fff 60%); box-shadow: 0 12px 26px -20px rgba(124,58,237,.7); }
.gmh-loc__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.gmh-loc__label { font-size: 10.5px; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; color: #64748b; }
.gmh-loc__addr { font-size: 14px; font-weight: 700; color: #0f172a; line-height: 1.4; margin: 2px 0 10px; }
.gmh-coords { display: flex; flex-wrap: wrap; gap: 6px; }
.gmh-coords span { font-size: 11.5px; font-weight: 700; padding: 4px 9px; border-radius: 6px; background: #eef2ff; color: #4338ca; font-variant-numeric: tabular-nums; }
.gmh-coords i { font-style: normal; font-weight: 600; opacity: .6; margin-right: 5px; }
.gmh-badge { font-size: 10px; font-weight: 800; padding: 3px 9px; border-radius: 999px; }
.gmh-badge--green { background: #dcfce7; color: #166534; }
.gmh-badge--orange { background: #ffedd5; color: #c2410c; }
.gmh-badge--indigo { background: #e0e7ff; color: #3730a3; }
.gmh-alert { padding: 10px 14px; border-radius: 8px; font-size: 12.5px; font-weight: 600; line-height: 1.45; margin: 10px 0; }
.gmh-alert--warn { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
.gmh-alert--error { background: #fff1f2; border: 1px solid #fecdd3; color: #9f1239; }
.gmh-panel .gmh-alert { margin: 0; }
.gmh-recent__head { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: .08em; margin-bottom: 8px; }
.gmh-recent__head button { border: none; background: none; color: #7c3aed; font-weight: 700; cursor: pointer; font-size: 11px; }
.gmh-recent__list { display: flex; flex-direction: column; gap: 6px; }
.gmh-recent__chip { text-align: left; padding: 8px 12px; border-radius: 8px; border: 1px solid #e2e8f0; background: #fff; font-size: 12.5px; font-weight: 600; color: #334155; cursor: pointer; font-family: inherit; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: all .2s; }
.gmh-recent__chip:hover { border-color: #a78bfa; background: #faf5ff; transform: translateX(3px); }
.gmh-results { margin-top: 26px; }
.gmh-results__head { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 12px; }
.gmh-results__head h2 { font-size: 18px; font-weight: 800; margin: 0; }
.gmh-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }
.gmh-card { position: relative; display: flex; align-items: center; gap: 12px; padding: 14px; border-radius: 10px; background: #fff; border: 1.5px solid #e2e8f0; cursor: pointer; text-align: left; font-family: inherit; transition: all .22s; animation: gmhIn .4s both; animation-delay: calc(var(--i) * 50ms); }
.gmh-card:hover { transform: translateY(-3px); border-color: #a78bfa; box-shadow: 0 14px 28px -18px rgba(124,58,237,.6); }
.gmh-card.is-active { border-color: #f97316; background: linear-gradient(160deg, #fff7ed, #fff 70%); box-shadow: 0 0 0 3px rgba(249,115,22,.15); }
.gmh-card__rank { width: 32px; height: 32px; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-weight: 800; color: #fff; background: linear-gradient(135deg, #6366f1, #8b5cf6); flex-shrink: 0; }
.gmh-card:first-child .gmh-card__rank { background: linear-gradient(135deg, #10b981, #14b8a6); }
.gmh-card__main { flex: 1; min-width: 0; }
.gmh-card__main b { display: block; font-size: 14px; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gmh-card__main small, .gmh-card__side small { display: block; font-size: 11.5px; color: #64748b; margin-top: 2px; }
.gmh-card__side { text-align: right; flex-shrink: 0; }
.gmh-card__side em { font-style: normal; font-weight: 800; font-size: 14px; color: #f97316; }
.gmh-card__tag { position: absolute; top: -9px; right: 12px; background: linear-gradient(90deg, #10b981, #14b8a6); color: #fff; font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 999px; }
@keyframes gmhIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.gmh-confirm { position: fixed; left: 50%; bottom: 14px; transform: translateX(-50%); width: min(720px, calc(100% - 24px)); z-index: 900; display: flex; align-items: center; gap: 14px; padding: 12px 14px 12px 18px; border-radius: 12px; background: rgba(15,23,42,.94); backdrop-filter: blur(14px); color: #fff; box-shadow: 0 24px 50px -16px rgba(0,0,0,.65); animation: gmhUp .35s cubic-bezier(.2,.8,.2,1) both; }
.gmh-confirm__info { flex: 1; min-width: 0; }
.gmh-confirm__info b { display: block; font-size: 14px; }
.gmh-confirm__info small { display: block; font-size: 11.5px; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
.gmh-confirm__btn { flex-shrink: 0; height: 44px; padding: 0 20px; border: none; border-radius: 9px; cursor: pointer; font-weight: 800; font-size: 13.5px; color: #fff; font-family: inherit; display: inline-flex; align-items: center; justify-content: center; min-width: 190px; background: linear-gradient(120deg, #f97316, #ec4899, #8b5cf6); background-size: 200% 100%; transition: background-position .4s, transform .2s; }
.gmh-confirm__btn:hover:not(:disabled) { background-position: 100% 0; transform: translateY(-1px); }
.gmh-confirm__btn:disabled { opacity: .7; cursor: wait; }
@keyframes gmhUp { from { opacity: 0; transform: translate(-50%, 24px); } to { opacity: 1; transform: translate(-50%, 0); } }
@media (max-width: 900px) {
  .gmh-grid { grid-template-columns: 1fr; }
  .gmh-map { order: -1; }
}
@media (max-width: 640px) {
  .gmh-tabs { grid-template-columns: 1fr; }
  .gmh-confirm { flex-direction: column; align-items: stretch; gap: 10px; border-radius: 10px; }
  .gmh-confirm__btn { width: 100%; }
}
@media (prefers-reduced-motion: reduce) { .gmh-card, .gmh-confirm, .gmh-tab--gps.is-blink, .gmh-tab--gps.is-blink .gmh-tab__icon, .gmh-tab__rec { animation: none; } }
`;

export default GoMarketHome;
