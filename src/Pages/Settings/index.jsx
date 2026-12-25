import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Switch } from "@mui/material";
import {
  IoSettingsOutline,
  IoNotificationsOutline,
  IoPhonePortraitOutline,
  IoShieldCheckmarkOutline,
  IoLocationOutline,
  IoTrashOutline,
  IoChevronForward,
  IoSparkles,
  IoLockClosedOutline,
  IoDocumentTextOutline,
} from "react-icons/io5";
import AccountSidebar from "../../components/AccountSidebar";
import { fetchNotificationSettings, updateNotificationSettings } from "../../store/contentSlice";
import { clearApiCache } from "../../utils/api";
import { useAppContext } from "../../hooks/useAppContext";

const SettingsPage = () => {
  const dispatch = useDispatch();
  const context = useAppContext();

  const notifSettings = useSelector((state) => state.content?.notificationSettings || {});
  const [hapticsOn, setHapticsOn] = useState(() => {
    try {
      return localStorage.getItem("zd_haptics_enabled") !== "false";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    if (context?.isLogin) dispatch(fetchNotificationSettings());
  }, [dispatch, context?.isLogin]);

  const toggleHaptics = () => {
    const next = !hapticsOn;
    setHapticsOn(next);
    try {
      localStorage.setItem("zd_haptics_enabled", next ? "true" : "false");
    } catch {
      // ignore
    }
    context?.alertBox?.("success", next ? "Vibration & sound feedback enabled" : "Vibration & sound feedback muted");
  };

  const quickToggleNotif = async (key) => {
    const next = { ...notifSettings, [key]: !notifSettings?.[key] };
    const res = await dispatch(updateNotificationSettings(next));
    if (updateNotificationSettings.fulfilled.match(res)) {
      context?.alertBox?.("success", "Preference updated");
    }
  };

  const handleClearCache = () => {
    clearApiCache();
    context?.alertBox?.("success", "Local cache cleared! Fresh data will load automatically.");
  };

  return (
    <section className="zst-page">
      <style>{SETTINGS_STYLES}</style>
      <div className="container zst-layout">
        <div className="hidden lg:block">
          <AccountSidebar />
        </div>

        <div className="zst-main">
          <div className="zst-hero">
            <div className="zst-rainbow" />
            <div className="zst-hero-body">
              <div>
                <span className="zst-eyebrow"><IoSparkles size={12} /> Control Center</span>
                <h1>Account & App Settings</h1>
                <p>Customize haptics, notifications, privacy shortcuts & performance cache.</p>
              </div>
              <span className="zst-ico-big"><IoSettingsOutline size={24} /></span>
            </div>
          </div>

          {/* App Experience */}
          <div className="zst-card">
            <h2>App Experience</h2>
            <div className="zst-row">
              <span className="zst-rico" style={{ background: "#fdf2f8", color: "#be185d" }}>
                <IoPhonePortraitOutline size={19} />
              </span>
              <div className="zst-rtext">
                <h3>Order Vibration & Celebration Sound</h3>
                <p>Haptic pulse and soft chime when an order is placed or rated</p>
              </div>
              <Switch checked={hapticsOn} onChange={toggleHaptics} color="secondary" />
            </div>

            {context?.isLogin && (
              <>
                <div className="zst-row">
                  <span className="zst-rico" style={{ background: "#eef2ff", color: "#4338ca" }}>
                    <IoNotificationsOutline size={19} />
                  </span>
                  <div className="zst-rtext">
                    <h3>Order Status Alerts</h3>
                    <p>Instant shipping & delivery notifications</p>
                  </div>
                  <Switch checked={Boolean(notifSettings?.orderUpdates)} onChange={() => quickToggleNotif("orderUpdates")} color="secondary" />
                </div>

                <div className="zst-row">
                  <span className="zst-rico" style={{ background: "#fff7ed", color: "#c2410c" }}>
                    <IoSparkles size={19} />
                  </span>
                  <div className="zst-rtext">
                    <h3>Offers & Coupon Drops</h3>
                    <p>Get notified when new flash sales go live</p>
                  </div>
                  <Switch checked={Boolean(notifSettings?.offersAndCoupons)} onChange={() => quickToggleNotif("offersAndCoupons")} color="secondary" />
                </div>
              </>
            )}
          </div>

          {/* Quick Shortcuts */}
          <div className="zst-card">
            <h2>Security, Privacy & Data</h2>
            <div className="zst-links">
              <Link to="/notification-settings" className="zst-link-row">
                <span className="zst-rico" style={{ background: "#f0fdfa", color: "#0f766e" }}><IoNotificationsOutline size={18} /></span>
                <div className="zst-rtext"><h3>All Notification Preferences</h3><p>Fine-tune push, email & seller alerts</p></div>
                <IoChevronForward className="zst-arr" />
              </Link>
              <Link to="/my-account" className="zst-link-row">
                <span className="zst-rico" style={{ background: "#eef2ff", color: "#4338ca" }}><IoLockClosedOutline size={18} /></span>
                <div className="zst-rtext"><h3>Profile & Password Security</h3><p>Update contact info or change password</p></div>
                <IoChevronForward className="zst-arr" />
              </Link>
              <Link to="/address" className="zst-link-row">
                <span className="zst-rico" style={{ background: "#ecfdf5", color: "#047857" }}><IoLocationOutline size={18} /></span>
                <div className="zst-rtext"><h3>Saved Addresses</h3><p>Manage home & work delivery spots</p></div>
                <IoChevronForward className="zst-arr" />
              </Link>
              <Link to="/privacy-policy" className="zst-link-row">
                <span className="zst-rico" style={{ background: "#f5f3ff", color: "#6d28d9" }}><IoDocumentTextOutline size={18} /></span>
                <div className="zst-rtext"><h3>Privacy Policy & Terms</h3><p>See how we safeguard your information</p></div>
                <IoChevronForward className="zst-arr" />
              </Link>
              <button type="button" className="zst-link-row zst-btn-row" onClick={handleClearCache}>
                <span className="zst-rico" style={{ background: "#fff1f2", color: "#be123c" }}><IoTrashOutline size={18} /></span>
                <div className="zst-rtext"><h3>Clear Local API Cache</h3><p>Force-refresh latest prices, categories & coupons</p></div>
                <IoShieldCheckmarkOutline className="zst-arr" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const SETTINGS_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zst-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 12% 10%, rgba(14, 165, 233, 0.09), transparent 36%), radial-gradient(circle at 88% 12%, rgba(124, 58, 237, 0.08), transparent 36%), #f8f7fc; }
  .zst-page * { box-sizing: border-box; font-family: inherit; }
  .zst-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zst-main { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .zst-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .zst-rainbow { height: 4px; background: linear-gradient(90deg, #0ea5e9, #6366f1, #ec4899, #10b981); }
  .zst-hero-body { padding: 22px 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .zst-eyebrow { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; color: #0369a1; background: #f0f9ff; padding: 3px 9px; border-radius: 999px; margin-bottom: 6px; }
  .zst-hero-body h1 { margin: 0 0 3px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .zst-hero-body p { margin: 0; font-size: 0.85rem; color: #64748b; }
  .zst-ico-big { width: 48px; height: 48px; border-radius: 6px; background: linear-gradient(135deg, #0ea5e9, #6366f1); color: #fff; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .zst-card { background: #fff; border-radius: 6px; padding: 20px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); display: flex; flex-direction: column; gap: 10px; }
  .zst-card h2 { margin: 0 0 4px; font-size: 1.05rem; font-weight: 800; color: #0f172a; }
  .zst-row, .zst-link-row { display: flex; align-items: center; gap: 13px; padding: 12px 14px; border-radius: 6px; border: 1px solid #f1f5f9; background: #fafafe; text-decoration: none; color: inherit; width: 100%; text-align: left; }
  .zst-link-row:hover { background: #f5f3ff; border-color: #ddd6fe; }
  .zst-btn-row { cursor: pointer; }
  .zst-rico { width: 38px; height: 38px; border-radius: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .zst-rtext { flex: 1; min-width: 0; }
  .zst-rtext h3 { margin: 0; font-size: 0.9rem; font-weight: 800; color: #0f172a; }
  .zst-rtext p { margin: 2px 0 0; font-size: 0.79rem; color: #64748b; }
  .zst-links { display: flex; flex-direction: column; gap: 8px; }
  .zst-arr { color: #94a3b8; flex-shrink: 0; }
  @media (max-width: 1023px) { .zst-layout { grid-template-columns: 1fr; } }
`;

export default SettingsPage;
