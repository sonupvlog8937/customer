import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import CircularProgress from "@mui/material/CircularProgress";
import { Switch } from "@mui/material";
import {
  IoBagCheckOutline,
  IoPricetagOutline,
  IoStorefrontOutline,
  IoCubeOutline,
  IoPhonePortraitOutline,
  IoMailOutline,
  IoSaveOutline,
  IoSparkles,
} from "react-icons/io5";
import AccountSidebar from "../../components/AccountSidebar";
import { fetchNotificationSettings, updateNotificationSettings } from "../../store/contentSlice";
import { setGlobalLoading } from "../../store/appSlice";
import { useAppContext } from "../../hooks/useAppContext";

const ROWS = [
  { key: "orderUpdates", label: "Order Updates", desc: "Delivery, shipping & payment confirmations", Icon: IoBagCheckOutline, bg: "#eef2ff", color: "#4338ca" },
  { key: "offersAndCoupons", label: "Offers & Coupons", desc: "Flash sales, promo drops & exclusive deals", Icon: IoPricetagOutline, bg: "#fdf2f8", color: "#be185d" },
  { key: "sellerProgram", label: "Seller Program Alerts", desc: "Onboarding, approval & payout updates", Icon: IoStorefrontOutline, bg: "#fff7ed", color: "#c2410c" },
  { key: "productUpdates", label: "Wishlist & Stock Alerts", desc: "Price drops & back-in-stock notifications", Icon: IoCubeOutline, bg: "#ecfdf5", color: "#047857" },
  { key: "pushEnabled", label: "Push Notifications", desc: "Real-time browser & device alerts", Icon: IoPhonePortraitOutline, bg: "#f0f9ff", color: "#0369a1" },
  { key: "emailEnabled", label: "Email Notifications", desc: "Invoices, summaries & important notices", Icon: IoMailOutline, bg: "#f5f3ff", color: "#6d28d9" },
];

const NotificationSettings = () => {
  const dispatch = useDispatch();
  const context = useAppContext();

  const saved = useSelector((state) => state.content?.notificationSettings);
  const status = useSelector((state) => state.content?.notificationSettingsStatus);
  const saving = useSelector((state) => state.content?.notificationSettingsSaving);

  const [form, setForm] = useState({});
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(fetchNotificationSettings());
    return () => dispatch(setGlobalLoading(false));
  }, [dispatch]);

  useEffect(() => {
    if (saved) {
      setForm(saved);
      setDirty(false);
    }
  }, [saved]);

  const enabledCount = useMemo(
    () => ROWS.filter((r) => Boolean(form?.[r.key])).length,
    [form],
  );

  const applyPreset = (mode) => {
    const next = { ...form };
    ROWS.forEach((r) => {
      if (mode === "all") next[r.key] = true;
      else if (mode === "mute") next[r.key] = false;
      else next[r.key] = r.key === "orderUpdates" || r.key === "emailEnabled" || r.key === "pushEnabled";
    });
    setForm(next);
    setDirty(true);
  };

  const toggle = (key) => {
    setForm((prev) => ({ ...prev, [key]: !prev?.[key] }));
    setDirty(true);
  };

  const handleSave = async () => {
    dispatch(setGlobalLoading({ active: true, mode: "private", message: "Saving preferences..." }));
    try {
      const res = await dispatch(updateNotificationSettings(form));
      if (updateNotificationSettings.fulfilled.match(res)) {
        setDirty(false);
        context?.alertBox?.("success", "Notification preferences saved!");
      } else {
        context?.alertBox?.("error", res.payload || "Could not save preferences");
      }
    } finally {
      dispatch(setGlobalLoading(false));
    }
  };

  return (
    <section className="zns-page">
      <style>{NOTIF_SET_STYLES}</style>
      <div className="container zns-layout">
        <div className="hidden lg:block">
          <AccountSidebar />
        </div>

        <div className="zns-main">
          <div className="zns-hero">
            <div className="zns-rainbow" />
            <div className="zns-hero-body">
              <div>
                <span className="zns-eyebrow"><IoSparkles size={12} /> Alert Controls</span>
                <h1>Notification Settings</h1>
                <p>Choose exactly which updates reach your phone and inbox.</p>
              </div>
              <div className="zns-stat">
                <strong>{enabledCount}/{ROWS.length}</strong>
                <span>Enabled</span>
              </div>
            </div>
            <div className="zns-presets">
              <button type="button" onClick={() => applyPreset("all")}>Enable All</button>
              <button type="button" onClick={() => applyPreset("essential")}>Essential Only</button>
              <button type="button" onClick={() => applyPreset("mute")}>Mute All</button>
              {dirty && <span className="zns-dirty">Unsaved changes</span>}
            </div>
          </div>

          <div className="zns-card">
            {status === "loading" && !saved ? (
              <div className="zns-loading"><CircularProgress size={28} /></div>
            ) : (
              <div className="zns-rows">
                {ROWS.map(({ key, label, desc, Icon, bg, color }) => (
                  <div key={key} className="zns-row">
                    <span className="zns-rico" style={{ background: bg, color }}><Icon size={19} /></span>
                    <div className="zns-rtext">
                      <h3>{label}</h3>
                      <p>{desc}</p>
                    </div>
                    <Switch checked={Boolean(form?.[key])} onChange={() => toggle(key)} color="secondary" />
                  </div>
                ))}
              </div>
            )}

            <div className="zns-foot">
              <button type="button" className="zns-save" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <><CircularProgress size={15} color="inherit" /><span>Saving...</span></>
                ) : (
                  <><IoSaveOutline size={16} /><span>Save Preferences</span></>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const NOTIF_SET_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zns-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(20, 184, 166, 0.08), transparent 36%), radial-gradient(circle at 88% 12%, rgba(99, 102, 241, 0.08), transparent 36%), #f8f7fc; }
  .zns-page * { box-sizing: border-box; font-family: inherit; }
  .zns-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zns-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .zns-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .zns-rainbow { height: 4px; background: linear-gradient(90deg, #14b8a6, #6366f1, #ec4899, #f59e0b); }
  .zns-hero-body { padding: 22px 24px 14px; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .zns-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #0f766e; background: #f0fdfa; padding: 3px 9px; border-radius: 999px; margin-bottom: 6px; }
  .zns-hero-body h1 { margin: 0 0 3px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .zns-hero-body p { margin: 0; font-size: 0.85rem; color: #64748b; }
  .zns-stat { padding: 10px 16px; border-radius: 6px; background: #f5f3ff; color: #5b21b6; text-align: center; }
  .zns-stat strong { display: block; font-size: 1.25rem; font-weight: 800; }
  .zns-stat span { font-size: 10px; font-weight: 700; }
  .zns-presets { padding: 10px 24px 14px; border-top: 1px solid #f1f5f9; background: #fafafe; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .zns-presets button { padding: 6px 12px; border-radius: 5px; border: 1px solid #e2e8f0; background: #fff; color: #334155; font-size: 12px; font-weight: 700; cursor: pointer; }
  .zns-presets button:hover { border-color: #7c3aed; color: #6d28d9; }
  .zns-dirty { margin-left: auto; font-size: 11px; font-weight: 800; color: #c2410c; background: #fff7ed; padding: 3px 9px; border-radius: 999px; }
  .zns-card { background: #fff; border-radius: 6px; padding: 20px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); }
  .zns-rows { display: flex; flex-direction: column; gap: 10px; }
  .zns-row { display: flex; align-items: center; gap: 13px; padding: 13px 14px; border-radius: 6px; border: 1px solid #f1f5f9; background: #fafafe; }
  .zns-rico { width: 40px; height: 40px; border-radius: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .zns-rtext { flex: 1; min-width: 0; }
  .zns-rtext h3 { margin: 0; font-size: 0.92rem; font-weight: 800; color: #0f172a; }
  .zns-rtext p { margin: 2px 0 0; font-size: 0.8rem; color: #64748b; }
  .zns-loading { padding: 48px 0; text-align: center; }
  .zns-foot { margin-top: 16px; display: flex; justify-content: flex-end; }
  .zns-save { height: 42px; padding: 0 22px; border: none; border-radius: 6px; background: linear-gradient(135deg, #14b8a6, #6366f1); color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
  .zns-save:disabled { opacity: 0.6; }
  @media (max-width: 1023px) { .zns-layout { grid-template-columns: 1fr; } }
`;

export default NotificationSettings;
