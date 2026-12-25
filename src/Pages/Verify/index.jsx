import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CircularProgress from "@mui/material/CircularProgress";
import {
  IoMailOutline,
  IoArrowForward,
  IoArrowBack,
  IoShieldCheckmarkOutline,
} from "react-icons/io5";
import {
  AuthShell,
  AuthStepBar,
  AuthInput,
  OtpSixBoxInput,
  ResendCountdown,
  isValidEmail,
} from "../../components/Auth/AuthShared";
import { postData } from "../../utils/api";
import { saveAuthSession } from "../../utils/authStorage";
import { useAppContext } from "../../hooks/useAppContext";

const Verify = () => {
  const navigate = useNavigate();
  const context = useAppContext();

  const storedEmail = localStorage.getItem("userEmail") || "";
  const actionType = localStorage.getItem("actionType") || "";
  const isForgot = actionType === "forgot-password";

  const [email, setEmail] = useState(storedEmail);
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendTimer, setResendTimer] = useState(60);
  const [shake, setShake] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => context?.setGlobalLoading?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 450);
  };

  const handleVerify = async (e) => {
    e?.preventDefault?.();
    const cleanEmail = email.trim().toLowerCase();

    if (!isValidEmail(cleanEmail)) {
      context?.alertBox?.("error", "Please enter a valid email address");
      triggerShake();
      return;
    }

    if (otp.trim().length !== 6) {
      context?.alertBox?.("error", "Please enter the 6-digit verification code");
      triggerShake();
      return;
    }

    setIsLoading(true);
    context?.setGlobalLoading?.({
      active: true,
      mode: "private",
      message: "Verifying OTP securely...",
    });

    try {
      if (isForgot) {
        const res = await postData("/api/user/verify-forgot-password-otp", {
          email: cleanEmail,
          otp: otp.trim(),
        });
        if (res?.error === false) {
          localStorage.setItem("userEmail", cleanEmail);
          localStorage.removeItem("actionType");
          context?.alertBox?.("success", res?.message || "OTP verified!");
          navigate("/forgot-password");
        } else {
          context?.alertBox?.("error", res?.message || "Invalid or expired OTP");
          triggerShake();
        }
      } else {
        const res = await postData("/api/user/verify-email", {
          email: cleanEmail,
          otp: otp.trim(),
        });
        if (res?.error === false) {
          const accessToken = res?.data?.accesstoken || res?.data?.accessToken;
          const refreshToken = res?.data?.refreshToken;
          const user = res?.data?.user;
          const expiresAt = res?.data?.expiresAt;
          const saved = saveAuthSession({ accessToken, refreshToken, user, expiresAt });
          localStorage.removeItem("userEmail");

          if (saved) {
            if (user && user._id) {
              context?.setUserData?.(user);
            }
            context?.setIsLogin?.(true);
            context?.alertBox?.("success", res?.message || "Email verified! Welcome to ZeeDaddy.");
            navigate("/");
          } else {
            context?.alertBox?.("success", res?.message || "Email verified! Please login to continue.");
            navigate("/login");
          }
        } else {
          context?.alertBox?.("error", res?.message || "Invalid or expired OTP");
          triggerShake();
        }
      }
    } catch {
      context?.alertBox?.("error", "Network error. Please try again.");
      triggerShake();
    } finally {
      setIsLoading(false);
      context?.setGlobalLoading?.(false);
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      context?.alertBox?.("error", "Please enter your email address first");
      triggerShake();
      return;
    }

    setIsResending(true);
    try {
      const endpoint = isForgot ? "/api/user/forgot-password" : "/api/user/resend-otp";
      const res = await postData(endpoint, { email: cleanEmail });
      if (res?.error === false) {
        context?.alertBox?.("success", "A fresh 6-digit OTP has been sent!");
        setOtp("");
        setResendTimer(60);
      } else {
        context?.alertBox?.("error", res?.message || "Could not resend OTP");
      }
    } catch {
      context?.alertBox?.("error", "Network error while resending OTP");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell mode={isForgot ? "login" : "register"} shake={shake}>
      <AuthStepBar
        steps={isForgot ? ["Email", "Verify OTP", "Reset"] : ["Details", "Verify OTP", "Done"]}
        activeIndex={1}
      />

      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: 6,
            margin: "0 auto 12px",
            background: "linear-gradient(135deg, #6366f1 0%, #ec4899 60%, #f97316 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            boxShadow: "0 10px 24px rgba(236, 72, 153, 0.28)",
          }}
        >
          <IoShieldCheckmarkOutline size={28} />
        </div>
        <h2 className="za-form-title" style={{ marginBottom: 6 }}>
          {isForgot ? "Verify Reset Code" : "Verify Your Email"}
        </h2>
        <p className="za-form-sub" style={{ marginBottom: 0 }}>
          Enter the 6-digit code sent to{" "}
          <strong style={{ color: "#4f46e5" }}>{email || "your email"}</strong>
        </p>
      </div>

      <form onSubmit={handleVerify} className="za-form">
        {!storedEmail && (
          <AuthInput
            label="Email Address"
            type="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={<IoMailOutline />}
            valid={isValidEmail(email)}
            disabled={isLoading}
          />
        )}

        <OtpSixBoxInput
          otp={otp}
          setOtp={setOtp}
          disabled={isLoading}
          onSubmit={handleVerify}
        />

        <ResendCountdown
          seconds={resendTimer}
          total={60}
          isResending={isResending}
          disabled={isLoading}
          onResend={handleResend}
        />

        <button
          type="submit"
          className="za-submit-btn"
          disabled={isLoading || otp.trim().length !== 6}
          style={{ marginTop: 14 }}
        >
          {isLoading ? (
            <>
              <CircularProgress size={17} color="inherit" />
              <span>Verifying...</span>
            </>
          ) : (
            <>
              <span>Verify & Continue</span>
              <IoArrowForward />
            </>
          )}
        </button>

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
            <IoArrowBack size={14} /> Back to Login
          </Link>
        </div>
      </form>
    </AuthShell>
  );
};

export default Verify;
