import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAppContext } from "../../hooks/useAppContext";
import { postData } from "../../utils/api";
import { hasStoredSession, saveAuthSession } from "../../utils/authStorage";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoCallOutline,
  IoMailOutline,
  IoKeyOutline,
  IoPersonOutline,
  IoArrowForward,
  IoArrowBack,
  IoEyeOutline,
  IoEyeOffOutline,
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

const REMEMBER_PHONE_KEY = "zd_last_login_phone";
const REMEMBER_EMAIL_KEY = "zd_last_login_email";

const LOGIN_TABS = [
  { id: "phone", label: "Phone OTP", icon: <IoCallOutline /> },
  { id: "emailOtp", label: "Email OTP", icon: <IoMailOutline /> },
  { id: "password", label: "Password", icon: <IoKeyOutline /> },
];

const Login = () => {
  const [mode, setMode] = useState("phone"); // "phone" | "emailOtp" | "password"
  // Phone steps: "phone" | "otp" | "name" | Email OTP steps: "email" | "otp"
  const [step, setStep] = useState("phone");

  const [phone, setPhone] = useState(() => {
    try {
      return normalizeIndianPhone(localStorage.getItem(REMEMBER_PHONE_KEY) || "");
    } catch {
      return "";
    }
  });
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");

  const [rememberPhone, setRememberPhone] = useState(true);
  const [rememberEmail, setRememberEmail] = useState(true);
  const [registrationPendingEmail, setRegistrationPendingEmail] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [shake, setShake] = useState(false);

  const context = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!context.authChecking && (context.isLogin || hasStoredSession())) {
      navigate(redirectTo || "/", { replace: true });
    }
    return () => context.setGlobalLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, redirectTo, context.authChecking, context.isLogin]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 460);
  };

  const persistAuthAndRedirect = (res, message = "Welcome back!") => {
    const accessToken = res?.data?.accesstoken || res?.data?.accessToken;
    const refreshToken = res?.data?.refreshToken;
    const user = res?.data?.user;
    const expiresAt = res?.data?.expiresAt;

    const saved = saveAuthSession({ accessToken, refreshToken, user, expiresAt });
    if (!saved) {
      context.alertBox("error", "Login session could not be saved. Please try again.");
      triggerShake();
      return;
    }

    if (user && user._id) {
      context.setUserData(user);
    }
    context.setIsLogin(true);
    context.alertBox("success", message);
    setOtp("");
    setPassword("");
    setTimeout(() => navigate(redirectTo || "/go-market", { replace: true }), 700);
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === mode || isLoading) return;
    setMode(nextMode);
    setOtp("");
    setRegistrationPendingEmail("");
    setResendTimer(0);
    if (nextMode === "phone") setStep("phone");
    else if (nextMode === "emailOtp") setStep("email");
    else setStep("password");
  };

  // ── PHONE OTP: Send ──
  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    const digits = normalizeIndianPhone(phone);
    if (digits.length !== 10) {
      context.alertBox("error", "Please enter a valid 10-digit phone number");
      triggerShake();
      return;
    }

    try {
      if (rememberPhone) localStorage.setItem(REMEMBER_PHONE_KEY, digits);
      else localStorage.removeItem(REMEMBER_PHONE_KEY);
    } catch { /* ignore storage errors */ }

    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Sending OTP..." });
    try {
      const res = await postData("/api/user/login-phone-otp/send", { mobile: digits });
      if (res?.error === false) {
        setStep("otp");
        setOtp("");
        setResendTimer(60);
        if (res?.attemptsRemaining !== undefined) {
          context.alertBox("success", `OTP sent! ${res.attemptsRemaining} attempt(s) remaining`);
        } else {
          context.alertBox("success", `OTP sent to +91 ${digits}`);
        }
      } else {
        if (res?.suspendedUntil) {
          const hours = Math.ceil((new Date(res.suspendedUntil).getTime() - Date.now()) / (60 * 60 * 1000));
          context.alertBox("error", `Number suspended for ${hours} hours due to too many OTP requests`);
        } else {
          context.alertBox("error", res?.message || "Failed to send OTP");
        }
        triggerShake();
      }
    } catch (err) {
      context.alertBox("error", err?.response?.data?.message || err?.message || "Failed to send OTP. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── PHONE OTP: Verify ──
  const handleVerifyPhoneOtp = async (e) => {
    e?.preventDefault?.();
    if (otp.trim().length < 6) {
      context.alertBox("error", "Please enter the 6-digit OTP");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Verifying OTP..." });
    try {
      const digits = normalizeIndianPhone(phone);
      const res = await postData("/api/user/login-phone-otp/verify", {
        mobile: digits,
        otp: otp.trim(),
      });

      if (res?.error === false) {
        if (res?.needsName) {
          setStep("name");
          context.alertBox("success", "Phone verified! Please enter your name.");
        } else {
          persistAuthAndRedirect(res, "Welcome back!");
        }
      } else {
        context.alertBox("error", res?.message || "Invalid OTP");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── PHONE OTP: Complete new user name ──
  const handleNameSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      context.alertBox("error", "Please enter your name (minimum 2 characters)");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Completing signup..." });
    try {
      const digits = normalizeIndianPhone(phone);
      const res = await postData("/api/user/login-phone-otp/complete", {
        mobile: digits,
        name: name.trim(),
      });

      if (res?.error === false) {
        persistAuthAndRedirect(res, `Welcome ${name.trim()}!`);
      } else {
        context.alertBox("error", res?.message || "Registration failed");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── EMAIL OTP: Send ──
  const handleEmailOtpSend = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      context.alertBox("error", "Please enter a valid email address");
      triggerShake();
      return;
    }

    try {
      if (rememberEmail) localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      else localStorage.removeItem(REMEMBER_EMAIL_KEY);
    } catch { /* ignore storage errors */ }

    setRegistrationPendingEmail("");
    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Sending email OTP..." });
    try {
      const res = await postData("/api/user/send-login-otp", { email: cleanEmail });
      if (res?.error === false) {
        setEmail(cleanEmail);
        setStep("otp");
        setOtp("");
        setResendTimer(60);
        context.alertBox("success", `OTP sent to ${cleanEmail}`);
      } else {
        if (res?.registrationPending) {
          setRegistrationPendingEmail(cleanEmail);
        }
        context.alertBox("error", res?.message || "Could not send OTP email");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── EMAIL OTP: Verify ──
  const handleVerifyEmailOtp = async (e) => {
    e?.preventDefault?.();
    if (otp.trim().length < 6) {
      context.alertBox("error", "Please enter the 6-digit OTP");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Verifying email OTP..." });
    try {
      const res = await postData("/api/user/verify-login-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      if (res?.error === false) {
        persistAuthAndRedirect(res, "Welcome back!");
      } else {
        context.alertBox("error", res?.message || "Invalid OTP");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── PASSWORD LOGIN ──
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      context.alertBox("error", "Please enter a valid email address");
      triggerShake();
      return;
    }
    if (!password || password.length < 4) {
      context.alertBox("error", "Please enter your password");
      triggerShake();
      return;
    }

    try {
      if (rememberEmail) localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
      else localStorage.removeItem(REMEMBER_EMAIL_KEY);
    } catch { /* ignore storage errors */ }

    setIsLoading(true);
    context.setGlobalLoading({ active: true, mode: "private", message: "Signing you in..." });
    try {
      const res = await postData("/api/user/login", { email: cleanEmail, password });
      if (res?.error === false) {
        persistAuthAndRedirect(res, "Welcome back!");
      } else {
        context.alertBox("error", res?.message || "Invalid email or password");
        triggerShake();
      }
    } catch {
      context.alertBox("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context.setGlobalLoading(false);
    }
  };

  // ── RESEND OTP (Phone or Email) ──
  const handleResendOtp = async () => {
    setIsResending(true);
    try {
      if (mode === "phone") {
        const digits = normalizeIndianPhone(phone);
        const res = await postData("/api/user/login-phone-otp/send", { mobile: digits });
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
      } else if (mode === "emailOtp") {
        const res = await postData("/api/user/send-login-otp", { email: email.trim().toLowerCase() });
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

  const handleBack = () => {
    setOtp("");
    if (mode === "phone") {
      if (step === "name") setStep("otp");
      else setStep("phone");
    } else if (mode === "emailOtp") {
      setStep("email");
    }
  };

  const stepMeta =
    mode === "phone"
      ? {
          steps: ["Phone", "Verify OTP", "Profile"],
          activeIndex: step === "phone" ? 0 : step === "otp" ? 1 : 2,
        }
      : mode === "emailOtp"
        ? {
            steps: ["Email", "Verify OTP"],
            activeIndex: step === "email" ? 0 : 1,
          }
        : null;

  const heading = (() => {
    if (step === "otp") return { title: "Verify OTP", subtitle: "Enter the 6-digit code we just sent you" };
    if (step === "name") return { title: "Almost there!", subtitle: "Complete your profile to start shopping" };
    return { title: "Welcome back", subtitle: "Choose your preferred sign-in method" };
  })();

  const phoneValid = normalizeIndianPhone(phone).length === 10;
  const emailValid = isValidEmail(email);
  const nameValid = name.trim().length >= 2;

  return (
    <AuthShell mode="login" shake={shake}>
      <div className="za-form-head">
        <h2 className="za-title">{heading.title}</h2>
        <p className="za-subtitle">{heading.subtitle}</p>
      </div>

      {stepMeta && <AuthStepBar steps={stepMeta.steps} activeIndex={stepMeta.activeIndex} />}

      {/* Show method tabs on initial entry step */}
      {(step === "phone" || step === "email" || step === "password") && (
        <AuthMethodTabs
          tabs={LOGIN_TABS}
          activeTab={mode}
          onChange={handleModeChange}
          disabled={isLoading}
        />
      )}

      {/* ── PHONE OTP: Step 1 ── */}
      {mode === "phone" && step === "phone" && (
        <form onSubmit={handlePhoneSubmit} className="za-form" noValidate>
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

          <div className="za-options-row">
            <label className="za-check-label">
              <input
                type="checkbox"
                checked={rememberPhone}
                onChange={(e) => setRememberPhone(e.target.checked)}
              />
              <span>Remember my number</span>
            </label>
          </div>

          <button type="submit" disabled={isLoading || !phoneValid} className="za-submit-btn">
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
      )}

      {/* ── PHONE OTP: Step 2 (Verify) ── */}
      {mode === "phone" && step === "otp" && (
        <form onSubmit={handleVerifyPhoneOtp} className="za-form" noValidate>
          <div className="za-contact-chip">
            <span>+91 {formatIndianPhone(phone)}</span>
            <button type="button" className="za-edit-btn" onClick={handleBack} disabled={isLoading}>
              <IoPencilOutline size={12} />
              <span>Edit</span>
            </button>
          </div>

          <OtpSixBoxInput
            otp={otp}
            setOtp={setOtp}
            disabled={isLoading}
            onSubmit={handleVerifyPhoneOtp}
          />

          <button type="submit" disabled={isLoading || otp.length < 6} className="za-submit-btn">
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Verify & Sign In</span>
                <IoArrowForward />
              </>
            )}
          </button>

          <ResendCountdown
            seconds={resendTimer}
            total={60}
            isResending={isResending}
            disabled={isLoading}
            onResend={handleResendOtp}
          />
        </form>
      )}

      {/* ── PHONE OTP: Step 3 (New User Name) ── */}
      {mode === "phone" && step === "name" && (
        <form onSubmit={handleNameSubmit} className="za-form" noValidate>
          <button type="button" className="za-back-btn" onClick={handleBack} disabled={isLoading}>
            <IoArrowBack />
            <span>Back</span>
          </button>

          <AuthInput
            label="Your Full Name"
            type="text"
            name="name"
            icon={<IoPersonOutline />}
            value={name}
            onChange={(e) => setName(e.target.value)}
            valid={nameValid}
            autoComplete="name"
            disabled={isLoading}
          />

          <button type="submit" disabled={isLoading || !nameValid} className="za-submit-btn">
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Completing...</span>
              </>
            ) : (
              <>
                <span>Complete Sign Up</span>
                <IoArrowForward />
              </>
            )}
          </button>
        </form>
      )}

      {/* ── EMAIL OTP: Step 1 ── */}
      {mode === "emailOtp" && step === "email" && (
        <form onSubmit={handleEmailOtpSend} className="za-form" noValidate>
          <AuthInput
            label="Email Address"
            type="email"
            name="email"
            icon={<IoMailOutline />}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (registrationPendingEmail) setRegistrationPendingEmail("");
            }}
            valid={emailValid}
            helperText="We'll email you a 6-digit one-time passcode"
            autoComplete="email"
            disabled={isLoading}
          />

          {registrationPendingEmail && (
            <div className="za-callout">
              <span>This email isn't registered yet.</span>
              <button
                type="button"
                className="za-callout-btn"
                onClick={() =>
                  navigate(`/register?email=${encodeURIComponent(registrationPendingEmail)}`)
                }
              >
                Register →
              </button>
            </div>
          )}

          <div className="za-options-row">
            <label className="za-check-label">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
              />
              <span>Remember email</span>
            </label>
          </div>

          <button type="submit" disabled={isLoading || !emailValid} className="za-submit-btn">
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Sending OTP...</span>
              </>
            ) : (
              <>
                <span>Send Email OTP</span>
                <IoArrowForward />
              </>
            )}
          </button>
        </form>
      )}

      {/* ── EMAIL OTP: Step 2 ── */}
      {mode === "emailOtp" && step === "otp" && (
        <form onSubmit={handleVerifyEmailOtp} className="za-form" noValidate>
          <div className="za-contact-chip">
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {email}
            </span>
            <button type="button" className="za-edit-btn" onClick={handleBack} disabled={isLoading}>
              <IoPencilOutline size={12} />
              <span>Edit</span>
            </button>
          </div>

          <OtpSixBoxInput
            otp={otp}
            setOtp={setOtp}
            disabled={isLoading}
            onSubmit={handleVerifyEmailOtp}
          />

          <button type="submit" disabled={isLoading || otp.length < 6} className="za-submit-btn">
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Verify & Sign In</span>
                <IoArrowForward />
              </>
            )}
          </button>

          <ResendCountdown
            seconds={resendTimer}
            total={60}
            isResending={isResending}
            disabled={isLoading}
            onResend={handleResendOtp}
          />
        </form>
      )}

      {/* ── PASSWORD LOGIN ── */}
      {mode === "password" && (
        <form onSubmit={handlePasswordLogin} className="za-form" noValidate>
          <AuthInput
            label="Email Address"
            type="email"
            name="email"
            icon={<IoMailOutline />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            valid={emailValid}
            autoComplete="email"
            disabled={isLoading}
          />

          <AuthInput
            label="Password"
            type={showPassword ? "text" : "password"}
            name="password"
            icon={<IoKeyOutline />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            disabled={isLoading}
            rightSlot={
              <button
                type="button"
                className="za-eye-btn"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <IoEyeOffOutline /> : <IoEyeOutline />}
              </button>
            }
          />

          <div className="za-options-row">
            <label className="za-check-label">
              <input
                type="checkbox"
                checked={rememberEmail}
                onChange={(e) => setRememberEmail(e.target.checked)}
              />
              <span>Remember email</span>
            </label>
            <Link to="/forgot-password" className="za-link">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading || !emailValid || !password}
            className="za-submit-btn"
          >
            {isLoading ? (
              <>
                <CircularProgress size={17} color="inherit" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <IoArrowForward />
              </>
            )}
          </button>
        </form>
      )}

      <p className="za-switch">
        New to ZeeDaddy?{" "}
        <Link to="/register" className="za-link">
          Create free account →
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
