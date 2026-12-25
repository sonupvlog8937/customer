import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoPersonOutline,
  IoLockClosedOutline,
  IoWarningOutline,
  IoSaveOutline,
  IoCheckmarkCircle,
  IoTrashOutline,
  IoSparkles,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import { IoMdEye, IoMdEyeOff } from "react-icons/io";
import AccountSidebar from "../../components/AccountSidebar";
import { useAppContext } from "../../hooks/useAppContext";
import { clearApiCache, deleteData, editData, postData } from "../../utils/api";

const PHONE_EMAIL_RE = /^phone_\d+@zeedaddy\.in$/i;

const getPwStrength = (pw = "") => {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  const meta = [
    { label: "Too short", color: "#ef4444" },
    { label: "Weak", color: "#f97316" },
    { label: "Fair", color: "#eab308" },
    { label: "Good", color: "#06b6d4" },
    { label: "Strong", color: "#10b981" },
  ][score];
  return { pct: (score / 4) * 100, ...meta };
};

const MyAccount = () => {
  const context = useAppContext();
  const navigate = useNavigate();

  const [tab, setTab] = useState("profile"); // "profile" | "security" | "danger"
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [profile, setProfile] = useState({ name: "", email: "", mobile: "" });
  const [pwForm, setPwForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [deleteForm, setDeleteForm] = useState({
    email: "",
    password: "",
    confirmText: "",
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!localStorage.getItem("accessToken")) {
      navigate("/login");
    }
    return () => context?.setGlobalLoading?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [context?.isLogin, navigate]);

  useEffect(() => {
    const u = context?.userData;
    if (!u?._id) return;
    const rawEmail = String(u.email || "").trim();
    setProfile({
      name: u.name || "",
      email: PHONE_EMAIL_RE.test(rawEmail) ? "" : rawEmail,
      mobile: u.mobile ? String(u.mobile) : "",
    });
    setDeleteForm((prev) => ({ ...prev, email: rawEmail }));
  }, [context?.userData]);

  const userId = context?.userData?._id;
  const isGoogleUser = Boolean(context?.userData?.signUpWithGoogle);
  const rawUserEmail = String(context?.userData?.email || "").trim();
  const isPlaceholderEmail = PHONE_EMAIL_RE.test(rawUserEmail);

  const pwStrength = useMemo(() => getPwStrength(pwForm.newPassword), [pwForm.newPassword]);
  const canDelete = useMemo(() => {
    const hasEmail = Boolean(deleteForm.email.trim());
    const hasWord = deleteForm.confirmText.trim() === "DELETE";
    const hasPw = isGoogleUser ? true : Boolean(deleteForm.password.trim());
    return hasEmail && hasWord && hasPw;
  }, [deleteForm, isGoogleUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      context?.alertBox?.("error", "Please enter your full name");
      return;
    }
    if (!isPlaceholderEmail && !profile.email.trim()) {
      context?.alertBox?.("error", "Please enter your email address");
      return;
    }
    const mobileDigits = String(profile.mobile || "").replace(/\D/g, "").slice(-10);
    if (mobileDigits.length < 10) {
      context?.alertBox?.("error", "Please enter a valid 10-digit mobile number");
      return;
    }

    setSavingProfile(true);
    context?.setGlobalLoading?.({ active: true, mode: "private", message: "Saving profile..." });
    try {
      const payload = {
        name: profile.name.trim(),
        email: profile.email.trim() || rawUserEmail,
        mobile: mobileDigits,
      };
      const res = await editData(`/api/user/${userId}`, payload);
      context?.alertBox?.("success", res?.data?.message || "Profile updated successfully!");
      context?.getUserDetails?.();
    } catch (error) {
      context?.alertBox?.("error", error?.response?.data?.message || "Unable to update profile");
    } finally {
      setSavingProfile(false);
      context?.setGlobalLoading?.(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!isGoogleUser && !pwForm.oldPassword) {
      context?.alertBox?.("error", "Please enter your current password");
      return;
    }
    if (pwForm.newPassword.length < 6) {
      context?.alertBox?.("error", "New password must be at least 6 characters");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      context?.alertBox?.("error", "Passwords do not match");
      return;
    }

    setSavingPw(true);
    context?.setGlobalLoading?.({ active: true, mode: "private", message: "Updating password..." });
    try {
      const res = await postData("/api/user/profile/change-password", {
        email: rawUserEmail,
        oldPassword: pwForm.oldPassword,
        newPassword: pwForm.newPassword,
        confirmPassword: pwForm.confirmPassword,
      });
      if (res?.error === false || res?.success === true) {
        context?.alertBox?.("success", res?.message || "Password updated!");
        setPwForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
      } else {
        context?.alertBox?.("error", res?.message || "Could not update password");
      }
    } catch {
      context?.alertBox?.("error", "Failed to change password");
    } finally {
      setSavingPw(false);
      context?.setGlobalLoading?.(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!canDelete) return;
    setDeleting(true);
    context?.setGlobalLoading?.({ active: true, mode: "private", message: "Deleting account..." });
    try {
      const res = await deleteData("/api/user/delete-account", {
        email: deleteForm.email.trim(),
        password: deleteForm.password,
        confirmText: deleteForm.confirmText.trim(),
      });
      if (res?.error === false || res?.success === true || res?.data?.success === true) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("userEmail");
        clearApiCache();
        context?.setIsLogin?.(false);
        context?.setUserData?.(null);
        context?.setCartData?.([]);
        context?.setMyListData?.([]);
        context?.alertBox?.("success", "Your account has been deleted");
        navigate("/");
      } else {
        context?.alertBox?.("error", res?.message || res?.data?.message || "Could not delete account");
      }
    } catch {
      context?.alertBox?.("error", "Unable to delete account. Verify your password.");
    } finally {
      setDeleting(false);
      context?.setGlobalLoading?.(false);
    }
  };

  return (
    <section className="zma-page">
      <style>{ACCOUNT_STYLES}</style>
      <div className="container zma-layout">
        <div className="zma-side">
          <AccountSidebar />
        </div>

        <div className="zma-main">
          {/* Hero Card */}
          <div className="zma-hero">
            <div className="zma-rainbow" />
            <div className="zma-hero-body">
              <div>
                <span className="zma-eyebrow"><IoSparkles size={12} /> Account Hub</span>
                <h1>Manage Your Profile & Security</h1>
                <p>Keep your contact details up to date for faster checkout and delivery alerts.</p>
              </div>
              <div className="zma-shield-pill">
                <IoShieldCheckmarkOutline size={16} /> Protected Account
              </div>
            </div>

            <div className="zma-tabs" role="tablist">
              <button
                type="button"
                className={`zma-tab ${tab === "profile" ? "active" : ""}`}
                onClick={() => setTab("profile")}
              >
                <IoPersonOutline size={15} /> Profile Info
              </button>
              <button
                type="button"
                className={`zma-tab ${tab === "security" ? "active" : ""}`}
                onClick={() => setTab("security")}
              >
                <IoLockClosedOutline size={15} /> Security & Password
              </button>
              <button
                type="button"
                className={`zma-tab danger ${tab === "danger" ? "active" : ""}`}
                onClick={() => setTab("danger")}
              >
                <IoWarningOutline size={15} /> Danger Zone
              </button>
            </div>
          </div>

          {/* Profile Tab */}
          {tab === "profile" && (
            <form onSubmit={handleSaveProfile} className="zma-card">
              <h2>Personal Information</h2>
              <p className="zma-card-sub">Your name and verified contact details appear on order invoices.</p>

              <div className="zma-grid">
                <label className="zma-field">
                  <span>Full Name *</span>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    placeholder="Enter full name"
                    disabled={savingProfile}
                  />
                </label>

                <label className="zma-field">
                  <span>Mobile Number (+91) *</span>
                  <input
                    value={profile.mobile}
                    maxLength={10}
                    onChange={(e) =>
                      setProfile({ ...profile, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })
                    }
                    placeholder="10-digit mobile number"
                    disabled={savingProfile}
                  />
                </label>

                <label className="zma-field zma-full">
                  <span>Email Address {isPlaceholderEmail ? "(Add real email for invoices)" : "*"}</span>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                    placeholder={isPlaceholderEmail ? "Add your email address (optional)" : "you@example.com"}
                    disabled={savingProfile}
                  />
                </label>
              </div>

              <div className="zma-foot">
                <button type="submit" className="zma-btn-save" disabled={savingProfile}>
                  {savingProfile ? (
                    <><CircularProgress size={15} color="inherit" /><span>Saving...</span></>
                  ) : (
                    <><IoSaveOutline size={16} /><span>Update Profile</span></>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Security Tab */}
          {tab === "security" && (
            <form onSubmit={handleChangePassword} className="zma-card">
              <h2>Change Password</h2>
              <p className="zma-card-sub">
                {isGoogleUser
                  ? "Signed in with Google — you can set a backup password anytime."
                  : "Use a strong unique password with letters and numbers."}
              </p>

              <div className="zma-grid">
                {!isGoogleUser && (
                  <label className="zma-field zma-full">
                    <span>Current Password *</span>
                    <div className="zma-pw-wrap">
                      <input
                        type={showOld ? "text" : "password"}
                        value={pwForm.oldPassword}
                        onChange={(e) => setPwForm({ ...pwForm, oldPassword: e.target.value })}
                        placeholder="Enter current password"
                      />
                      <button type="button" onClick={() => setShowOld((v) => !v)}>
                        {showOld ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
                      </button>
                    </div>
                  </label>
                )}

                <label className="zma-field">
                  <span>New Password *</span>
                  <div className="zma-pw-wrap">
                    <input
                      type={showNew ? "text" : "password"}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      placeholder="Min 6 characters"
                    />
                    <button type="button" onClick={() => setShowNew((v) => !v)}>
                      {showNew ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
                    </button>
                  </div>
                  {pwForm.newPassword && (
                    <div className="zma-str">
                      <div className="zma-str-track">
                        <span style={{ width: `${pwStrength.pct}%`, background: pwStrength.color }} />
                      </div>
                      <small style={{ color: pwStrength.color }}>{pwStrength.label}</small>
                    </div>
                  )}
                </label>

                <label className="zma-field">
                  <span>Confirm New Password *</span>
                  <div className="zma-pw-wrap">
                    <input
                      type={showConfirm ? "text" : "password"}
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                      placeholder="Re-enter new password"
                    />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)}>
                      {showConfirm ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
                    </button>
                  </div>
                  {pwForm.confirmPassword && pwForm.newPassword === pwForm.confirmPassword && (
                    <small className="zma-match"><IoCheckmarkCircle size={13} /> Passwords match</small>
                  )}
                </label>
              </div>

              <div className="zma-foot">
                <button type="submit" className="zma-btn-save" disabled={savingPw}>
                  {savingPw ? (
                    <><CircularProgress size={15} color="inherit" /><span>Updating...</span></>
                  ) : (
                    <><IoLockClosedOutline size={16} /><span>Update Password</span></>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* Danger Zone Tab */}
          {tab === "danger" && (
            <form onSubmit={handleDeleteAccount} className="zma-card zma-danger-card">
              <div className="zma-danger-banner">
                <IoWarningOutline size={22} />
                <div>
                  <h2>Permanently Delete Account</h2>
                  <p>This action cannot be undone. Your wishlist, cart, saved addresses, and account access will be permanently removed.</p>
                </div>
              </div>

              <div className="zma-grid">
                <label className="zma-field zma-full">
                  <span>Account Email</span>
                  <input
                    value={deleteForm.email}
                    onChange={(e) => setDeleteForm({ ...deleteForm, email: e.target.value })}
                    placeholder="Your registered email"
                  />
                </label>

                {!isGoogleUser && (
                  <label className="zma-field">
                    <span>Current Password *</span>
                    <input
                      type="password"
                      value={deleteForm.password}
                      onChange={(e) => setDeleteForm({ ...deleteForm, password: e.target.value })}
                      placeholder="Confirm password"
                    />
                  </label>
                )}

                <label className="zma-field">
                  <span>Type <strong>DELETE</strong> to confirm *</span>
                  <input
                    value={deleteForm.confirmText}
                    onChange={(e) => setDeleteForm({ ...deleteForm, confirmText: e.target.value })}
                    placeholder="DELETE"
                  />
                </label>
              </div>

              <div className="zma-foot">
                <button type="submit" className="zma-btn-danger" disabled={!canDelete || deleting}>
                  {deleting ? (
                    <><CircularProgress size={15} color="inherit" /><span>Deleting...</span></>
                  ) : (
                    <><IoTrashOutline size={16} /><span>Delete My Account</span></>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

const ACCOUNT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .zma-page { min-height: calc(100vh - 80px); padding: 24px 0 60px; font-family: 'Plus Jakarta Sans', sans-serif; background: radial-gradient(circle at 10% 10%, rgba(99, 102, 241, 0.08), transparent 36%), radial-gradient(circle at 90% 12%, rgba(236, 72, 153, 0.08), transparent 36%), #f8f7fc; }
  .zma-page * { box-sizing: border-box; font-family: inherit; }
  .zma-layout { display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 20px; align-items: start; }
  .zma-main { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
  .zma-hero { background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 10px 28px rgba(79, 70, 229, 0.08); }
  .zma-rainbow { height: 4px; background: linear-gradient(90deg, #6366f1, #ec4899, #ff6b2b, #10b981, #06b6d4); }
  .zma-hero-body { padding: 22px 24px 16px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .zma-eyebrow { display: inline-flex; align-items: center; gap: 5px; font-size: 10.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #6d28d9; background: #f5f3ff; padding: 3.5px 10px; border-radius: 999px; margin-bottom: 8px; }
  .zma-hero-body h1 { margin: 0 0 4px; font-size: 1.5rem; font-weight: 800; color: #0f172a; }
  .zma-hero-body p { margin: 0; font-size: 0.86rem; color: #64748b; }
  .zma-shield-pill { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 999px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; font-size: 11.5px; font-weight: 800; }
  .zma-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 10px 24px 14px; border-top: 1px solid #f1f5f9; background: #fafafe; }
  .zma-tab { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 6px; border: 1px solid transparent; background: transparent; color: #475569; font-size: 12.5px; font-weight: 700; cursor: pointer; }
  .zma-tab.active { background: linear-gradient(135deg, #6366f1, #ec4899); color: #fff; box-shadow: 0 6px 16px rgba(99, 102, 241, 0.25); }
  .zma-tab.danger.active { background: linear-gradient(135deg, #f43f5e, #be123c); color: #fff; box-shadow: 0 6px 16px rgba(225, 29, 72, 0.26); }
  .zma-card { background: #fff; border-radius: 6px; padding: 24px; border: 1px solid rgba(15, 23, 42, 0.06); box-shadow: 0 8px 24px rgba(15, 23, 42, 0.05); }
  .zma-card h2 { margin: 0 0 4px; font-size: 1.15rem; font-weight: 800; color: #0f172a; }
  .zma-card-sub { margin: 0 0 18px; font-size: 0.84rem; color: #64748b; }
  .zma-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; }
  .zma-full { grid-column: 1 / -1; }
  .zma-field { display: flex; flex-direction: column; gap: 6px; }
  .zma-field span { font-size: 12px; font-weight: 700; color: #334155; }
  .zma-field input { width: 100%; height: 42px; padding: 0 13px; border-radius: 6px; border: 1.5px solid #e2e8f0; background: #f8fafc; font-size: 13px; color: #0f172a; outline: none; }
  .zma-field input:focus { border-color: #7c3aed; background: #fff; }
  .zma-pw-wrap { position: relative; }
  .zma-pw-wrap input { padding-right: 40px; }
  .zma-pw-wrap button { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); border: none; background: transparent; color: #64748b; cursor: pointer; display: flex; }
  .zma-str { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
  .zma-str-track { flex: 1; height: 5px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .zma-str-track span { display: block; height: 100%; transition: width 0.25s ease; }
  .zma-str small { font-size: 10.5px; font-weight: 800; }
  .zma-match { display: inline-flex; align-items: center; gap: 4px; color: #059669; font-size: 11px; font-weight: 700; }
  .zma-foot { margin-top: 18px; display: flex; justify-content: flex-end; }
  .zma-btn-save { height: 42px; padding: 0 22px; border: none; border-radius: 6px; background: linear-gradient(135deg, #ff6b2b, #ec4899, #7c3aed); color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; box-shadow: 0 6px 16px rgba(236, 72, 153, 0.26); }
  .zma-btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
  .zma-danger-card { border-color: #fecdd3; }
  .zma-danger-banner { display: flex; align-items: flex-start; gap: 12px; padding: 14px; border-radius: 6px; background: #fff1f2; border: 1px solid #fecdd3; color: #be123c; margin-bottom: 18px; }
  .zma-danger-banner h2 { color: #881337; margin: 0 0 3px; font-size: 1.05rem; }
  .zma-danger-banner p { margin: 0; font-size: 0.82rem; color: #9f1239; }
  .zma-btn-danger { height: 42px; padding: 0 22px; border: none; border-radius: 6px; background: linear-gradient(135deg, #e11d48, #be123c); color: #fff; font-size: 13px; font-weight: 800; display: inline-flex; align-items: center; gap: 7px; cursor: pointer; }
  .zma-btn-danger:disabled { opacity: 0.45; cursor: not-allowed; }
  @media (max-width: 1023px) { .zma-layout { grid-template-columns: 1fr; } }
  @media (max-width: 600px) { .zma-grid { grid-template-columns: 1fr; } }
`;

export default MyAccount;
