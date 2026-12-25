import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";
import { postData } from "../../utils/api";
import { hasStoredSession, saveAuthSession } from "../../utils/authStorage";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoCallOutline,
  IoMailOutline,
  IoPersonOutline,
  IoArrowForward,
  IoPencilOutline,
} from "react-icons/io5";
import {
  AuthShell,
  AuthStepBar,
  AuthMethodTabs,
  AuthInput,
  OtpSixBoxInput,
  ResendCountdown,
  normalizeIndianPhone,
  formatIndianPhone,
  isValidEmail,
} from "../../components/Auth/AuthShared";

const REGISTER_TABS = [
  { id: "phone", label: "Phone OTP", icon: <IoCallOutline /> },
  { id: "emailOtp", label: "Email OTP", icon: <IoMailOutline /> },
];

const Register = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const context = useAppContext();

  const [mode, setMode] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("email") ? "emailOtp" : "phone";
  });
  const [step, setStep] = useState("form"); // "form" | "otp"

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState(() => {
    const params = new URLSearchParams(location.search);
    return params.get("email") || "";
  });
  const [otp, setOtp] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!context.authChecking && (context.isLogin || hasStoredSession())) navigate("/");
  }, [navigate, context.authChecking, context.isLogin]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const qEmail = params.get("email");
    if (qEmail) {
      setMode("emailOtp");
      setEmail(qEmail);
    }
  }, [location.search]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 460);
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === mode || isLoading) return;
    setMode(nextMode);
    setStep("form");
    setOtp("");
    setResendTimer(0);
  };

  const finishRegistration = (res) => {
    const accessToken = res?.data?.accesstoken || res?.data?.accessToken;
    const refreshToken = res?.data?.refreshToken;
    const user = res?.data?.user;
    const expiresAt = res?.data?.expiresAt;

    const saved = saveAuthSession({ accessToken, refreshToken, user, expiresAt });
    if (!saved) {
      context.alertBox("error", "Account created, please sign in to continue.");
      navigate("/login");
      return;
    }

    if (user && user._id) {
      context.setUserData(user);
    }
    context.setIsLogin(true);
    context.alertBox("success", `Welcome ${name.trim()}! Account created.`);
    setTimeout(() => navigate("/"), 700);
  };

  // ── Step 1: Send OTP (Phone or Email) ──
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      context.alertBox("error", "Please enter your full name (minimum 2 characters)");
      triggerShake();
      return;
    }
    if (!acceptedTerms) {
      context.alertBox("error", "Please accept the Privacy Policy to continue");
      triggerShake();
      return;
    }

    if (mode === "phone") {
      const digits = normalizeIndianPhone(phone);
      if (digits.length !== 10) {
        context.alertBox("error", "Please enter a valid 10-digit phone number");
        triggerShake();
        return;
      }

      setIsLoading(true);
      try {
        const res = await postData("/api/user/register-phone-otp/send", {
          mobile: digits,
          name: name.trim(),
        });

        if (res?.error === false) {
          setStep("otp");
          setOtp("");
          setResendTimer(60);
          context.alertBox(
            "success",
            res?.attemptsRemaining !== undefined
              ? `OTP sent! ${res.attemptsRemaining} attempt(s) remaining`
              : `OTP sent to +91 ${digits}`,
          );
        } else if (res?.suspendedUntil) {
          const hours = Math.ceil((new Date(res.suspendedUntil).getTime() - Date.now()) / (60 * 60 * 1000));
          context.alertBox("error", `Number suspended for ${hours} hours due to too many OTP requests`);
          triggerShake();
        } else {
          context.alertBox("error", res?.message || "Failed to send OTP");
          triggerShake();
        }
      } catch (err) {
        context.alertBox("error", err?.response?.data?.message || err?.message || "Failed to send OTP");
        triggerShake();
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // Email OTP
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      context.alertBox("error", "Please enter a valid email address");
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      const res = await postData("/api/user/send-register-otp", {
        name: name.trim(),
        email: cleanEmail,
      });

      if (res?.error === false) {
        setEmail(cleanEmail);
        setStep("otp");
        setOtp("");
        setResendTimer(60);
        context.alertBox("success", `OTP sent to ${cleanEmail}`);
      } else {
        context.alertBox("error", res?.message || "Failed to send OTP email");
        triggerShake();
      }
    } catch (err) {
      context.alertBox("error", err?.response?.data?.message || err?.message || "Failed to send OTP email");
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  // ── Step 2: Verify OTP & Create Account ──
  const handleVerifyOtp = async (e) => {
    e?.preventDefault?.();
    if (otp.length !== 6) {
      context.alertBox("error", "Please enter the 6-digit OTP");
      triggerShake();
      return;
    }

    setIsLoading(true);
    try {
      let res;
      if (mode === "phone") {
        res = await postData("/api/user/register-phone-otp/verify", {
          mobile: normalizeIndianPhone(phone),
          otp,
          name: name.trim(),
        });
      } else {
        res = await postData("/api/user/verify-register-otp", {
          name: name.trim(),
          email: email.trim().toLowerCase(),
          otp,
        });
      }

      if (res?.error === false) {
        finishRegistration(res);
      } else {
        context.alertBox("error", res?.message || "Registration failed");
        setOtp("");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      setOtp("");
      triggerShake();
    } finally {
      setIsLoading(false);
    }
  };

  // ── Resend OTP ──
  const handleResend = async () => {
    setIsResending(true);
    try {
      if (mode === "phone") {
        const res = await postData("/api/user/register-phone-otp/send", {
          mobile: normalizeIndianPhone(phone),
          name: name.trim(),
        });
        if (res?.error === false) {
          setOtp("");
          setResendTimer(60);
          context.alertBox(
            "success",
            res?.attemptsRemaining !== undefined
              ? `New OTP sent! ${res.attemptsRemaining} attempt(s) remaining`
              : "New OTP sent!",
          );
        } else if (res?.suspendedUntil) {
          const hours = Math.ceil((new Date(res.suspendedUntil).getTime() - Date.now()) / (60 * 60 * 1000));
          context.alertBox("error", `Number suspended for ${hours} hours due to too many OTP requests`);
        } else {
          context.alertBox("error", res?.message || "Failed to resend OTP");
        }
      } else {
        const res = await postData("/api/user/send-register-otp", {
          name: name.trim(),
          email: email.trim().toLowerCase(),
        });
        if (res?.error === false) {
          setOtp("");
          setResendTimer(60);
          context.alertBox("success", "New OTP sent to your email!");
        } else {
          context.alertBox("error", res?.message || "Failed to resend OTP");
        }
      }
    } catch (err) {
      context.alertBox("error", err?.response?.data?.message || err?.message || "Failed to resend OTP");
    } finally {
      setIsResending(false);
    }
  };

  const nameValid = name.trim().length >= 2;
  const phoneValid = normalizeIndianPhone(phone).length === 10;
  const emailValid = isValidEmail(email);
  const canSend =
    nameValid &&
    acceptedTerms &&
    (mode === "phone" ? phoneValid : emailValid);

  return (
    <AuthShell mode="register" shake={shake}>
      <div className="za-form-head">
        <h2 className="za-title">
          {step === "form" ? "Create account" : "Verify your account"}
        </h2>
        <p className="za-subtitle">
          {step === "form"
            ? "Join ZeeDaddy for free — takes under 30 seconds"
            : `Enter the 6-digit code sent to your ${mode === "phone" ? "mobile" : "email"}`}
        </p>
      </div>

      <AuthStepBar
        steps={["Details", "Verify OTP"]}
        activeIndex={step === "form" ? 0 : 1}
      />

      {step === "form" && (
        <>
          <AuthMethodTabs
            tabs={REGISTER_TABS}
            activeTab={mode}
            onChange={handleModeChange}
            disabled={isLoading}
          />

          <form onSubmit={handleSendOtp} className="za-form" noValidate>
            <AuthInput
              label="Full Name"
              type="text"
              name="name"
              icon={<IoPersonOutline />}
              value={name}
              onChange={(e) => setName(e.target.value)}
              valid={nameValid}
              autoComplete="name"
              disabled={isLoading}
            />

            {mode === "phone" ? (
              <AuthInput
                label="Mobile Number"
                type="tel"
                name="phone"
                prefix="+91"
                icon={<IoCallOutline />}
                value={phone}
                onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                onPaste={(e) => {
                  e.preventDefault();
                  setPhone(normalizeIndianPhone(e.clipboardData.getData("text")));
                }}
                valid={phoneValid}
                rightSlot={
                  !phoneValid && phone.length > 0 ? (
                    <span className="za-count-pill">{phone.length}/10</span>
                  ) : null
                }
                helperText="We'll send a 6-digit verification code via SMS"
                autoComplete="tel"
                disabled={isLoading}
              />
            ) : (
              <AuthInput
                label="Email Address"
                type="email"
                name="email"
                icon={<IoMailOutline />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                valid={emailValid}
                helperText="We'll email you a 6-digit verification code"
                autoComplete="email"
                disabled={isLoading}
              />
            )}

            <div className="za-options-row">
              <label className="za-check-label">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  I agree to the{" "}
                  <Link to="/privacy-policy" className="za-link">
                    Privacy Policy
                  </Link>
                </span>
              </label>
            </div>

            <button type="submit" disabled={isLoading || !canSend} className="za-submit-btn">
              {isLoading ? (
                <>
                  <CircularProgress size={17} color="inherit" />
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send OTP</span>
                  <IoArrowForward />
                </>
              )}
            </button>
          </form>
        </>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="za-form" noValidate>
          <div className="za-contact-chip">
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {mode === "phone" ? `+91 ${formatIndianPhone(phone)}` : email}
            </span>
            <button
              type="button"
              className="za-edit-btn"
              onClick={() => {
                setStep("form");
                setOtp("");
              }}
              disabled={isLoading}
            >
              <IoPencilOutline size={12} />
              <span>Edit</span>
            </button>
          </div>

          <OtpSixBoxInput
            otp={otp}
            setOtp={setOtp}
            disabled={isLoading}
            onSubmit={handleVerifyOtp}
          />

          <button type="submit" disabled={isLoading || otp.length !== 6} className="za-submit-btn">
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Verify & Create Account</span>
                <IoArrowForward />
              </>
            )}
          </button>

          <ResendCountdown
            seconds={resendTimer}
            total={60}
            isResending={isResending}
            disabled={isLoading}
            onResend={handleResend}
          />
        </form>
      )}

      <p className="za-switch">
        Already have an account?{" "}
        <Link to="/login" className="za-link">
          Sign in →
        </Link>
      </p>
    </AuthShell>
  );
};

export default Register;
