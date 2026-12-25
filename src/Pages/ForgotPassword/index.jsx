import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoMailOutline,
  IoLockClosedOutline,
  IoArrowForward,
  IoArrowBack,
  IoCheckmarkCircle,
  IoKeyOutline,
} from "react-icons/io5";
import { IoMdEye, IoMdEyeOff } from "react-icons/io";
import {
  AuthShell,
  AuthStepBar,
  AuthInput,
  isValidEmail,
} from "../../components/Auth/AuthShared";
import { postData } from "../../utils/api";
import { useAppContext } from "../../hooks/useAppContext";

const getPasswordStrength = (pw = "") => {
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
  return { score, pct: (score / 4) * 100, ...meta };
};

const ForgotPassword = () => {
  const navigate = useNavigate();
  const context = useAppContext();

  const storedEmail = localStorage.getItem("userEmail") || "";
  const hasVerifiedStep = Boolean(storedEmail && localStorage.getItem("actionType") !== "forgot-password");

  const [step, setStep] = useState(hasVerifiedStep ? "reset" : "email");
  const [email, setEmail] = useState(storedEmail);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw1, setShowPw1] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => context?.setGlobalLoading?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const strength = useMemo(() => getPasswordStrength(newPassword), [newPassword]);
  const passwordsMatch = Boolean(newPassword && confirmPassword && newPassword === confirmPassword);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      context?.alertBox?.("error", "Please enter a valid registered email address");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context?.setGlobalLoading?.({
      active: true,
      mode: "private",
      message: "Sending reset OTP...",
    });

    try {
      const res = await postData("/api/user/forgot-password", { email: cleanEmail });
      if (res?.error === false) {
        localStorage.setItem("userEmail", cleanEmail);
        localStorage.setItem("actionType", "forgot-password");
        context?.alertBox?.("success", res?.message || "Reset OTP sent to your email!");
        navigate("/verify");
      } else {
        context?.alertBox?.("error", res?.message || "Could not find account with this email");
        triggerShake();
      }
    } catch {
      context?.alertBox?.("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setStep("email");
      context?.alertBox?.("error", "Please verify your email first");
      return;
    }
    if (newPassword.length < 6) {
      context?.alertBox?.("error", "Password must be at least 6 characters");
      triggerShake();
      return;
    }
    if (newPassword !== confirmPassword) {
      context?.alertBox?.("error", "Passwords do not match");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context?.setGlobalLoading?.({
      active: true,
      mode: "private",
      message: "Updating password securely...",
    });

    try {
      const res = await postData("/api/user/forgot-password/change-password", {
        email: cleanEmail,
        newPassword,
        confirmPassword,
      });
      if (res?.error === false) {
        localStorage.removeItem("userEmail");
        localStorage.removeItem("actionType");
        context?.alertBox?.("success", res?.message || "Password reset successfully!");
        navigate("/login");
      } else {
        context?.alertBox?.("error", res?.message || "Invalid or expired OTP session");
        triggerShake();
      }
    } catch {
      context?.alertBox?.("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
    }
  };

  return (
    <AuthShell mode="login" shake={shake}>
      <AuthStepBar steps={["Email", "Verify OTP", "New Password"]} activeIndex={step === "email" ? 0 : 2} />

      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 6,
            margin: "0 auto 12px",
            background:
              step === "email"
                ? "linear-gradient(135deg, #06b6d4 0%, #6366f1 100%)"
                : "linear-gradient(135deg, #10b981 0%, #0d9488 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            boxShadow: "0 10px 22px rgba(99, 102, 241, 0.25)",
          }}
        >
          {step === "email" ? <IoKeyOutline size={26} /> : <IoLockClosedOutline size={26} />}
        </div>
        <h2 className="za-form-title" style={{ marginBottom: 6 }}>
          {step === "email" ? "Forgot Password?" : "Create New Password"}
        </h2>
        <p className="za-form-sub" style={{ marginBottom: 0 }}>
          {step === "email"
            ? "Enter your registered email and we'll send a 6-digit reset OTP."
            : `Setting a new password for ${email}`}
        </p>
      </div>

      {step === "email" ? (
        <form onSubmit={handleRequestOtp} className="za-form">
          <AuthInput
            label="Registered Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<IoMailOutline />}
            valid={isValidEmail(email)}
            disabled={isLoading}
            autoComplete="email"
          />

          <button type="submit" className="za-submit-btn" disabled={isLoading}>
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Sending OTP...</span>
              </>
            ) : (
              <>
                <span>Send Reset OTP</span>
                <IoArrowForward />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="za-form">
          <AuthInput
            label="New Password"
            type={showPw1 ? "text" : "password"}
            name="newPassword"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            icon={<IoLockClosedOutline />}
            disabled={isLoading}
            rightSlot={
              <button
                type="button"
                className="za-eye-btn"
                onClick={() => setShowPw1((v) => !v)}
                aria-label="Toggle password visibility"
              >
                {showPw1 ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
              </button>
            }
          />

          {/* Live 4-level password strength bar */}
          {newPassword.length > 0 && (
            <div style={{ marginTop: -6, marginBottom: 12 }}>
              <div
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: "#e2e8f0",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${strength.pct}%`,
                    background: strength.color,
                    transition: "width 0.25s ease, background 0.25s ease",
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 11,
                  fontWeight: 700,
                  marginTop: 4,
                  color: strength.color,
                }}
              >
                <span>Strength: {strength.label}</span>
                <span style={{ color: "#64748b" }}>{newPassword.length} chars</span>
              </div>
            </div>
          )}

          <AuthInput
            label="Confirm New Password"
            type={showPw2 ? "text" : "password"}
            name="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            icon={<IoLockClosedOutline />}
            valid={passwordsMatch}
            disabled={isLoading}
            rightSlot={
              <button
                type="button"
                className="za-eye-btn"
                onClick={() => setShowPw2((v) => !v)}
                aria-label="Toggle confirm password visibility"
              >
                {showPw2 ? <IoMdEyeOff size={18} /> : <IoMdEye size={18} />}
              </button>
            }
          />

          {confirmPassword.length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11.5,
                fontWeight: 700,
                color: passwordsMatch ? "#059669" : "#e11d48",
                marginTop: -6,
                marginBottom: 12,
              }}
            >
              {passwordsMatch && <IoCheckmarkCircle size={14} />}
              <span>{passwordsMatch ? "Passwords match!" : "Passwords do not match yet"}</span>
            </div>
          )}

          <button
            type="submit"
            className="za-submit-btn"
            disabled={isLoading || !passwordsMatch || newPassword.length < 6}
          >
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Updating Password...</span>
              </>
            ) : (
              <>
                <span>Save New Password</span>
                <IoArrowForward />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStep("email")}
            style={{
              width: "100%",
              marginTop: 10,
              padding: "8px 0",
              background: "transparent",
              border: "none",
              color: "#64748b",
              fontSize: 12.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Request a new OTP instead
          </button>
        </form>
      )}

      <div style={{ textAlign: "center", marginTop: 14 }}>
        <Link
          to="/login"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 13,
            fontWeight: 700,
            color: "#6366f1",
            textDecoration: "none",
          }}
        >
          <IoArrowBack size={14} /> Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
};

export default ForgotPassword;
