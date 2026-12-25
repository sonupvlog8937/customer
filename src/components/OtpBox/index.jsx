import React, { useEffect, useRef, useState } from "react";

const OtpBox = ({ length = 6, onChange, disabled = false, error = false }) => {
  const [otp, setOtp] = useState(() => new Array(length).fill(""));
  const inputsRef = useRef([]);

  useEffect(() => {
    setOtp(new Array(length).fill(""));
  }, [length]);

  const emit = (arr) => {
    setOtp(arr);
    onChange?.(arr.join(""));
  };

  const handleChange = (element, index) => {
    const raw = element.value.replace(/\D/g, "");
    if (!raw) {
      const next = [...otp];
      next[index] = "";
      emit(next);
      return;
    }

    const digit = raw.slice(-1);
    const next = [...otp];
    next[index] = digit;
    emit(next);

    if (index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (event, index) => {
    if (event.key === "Backspace") {
      if (!otp[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputsRef.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < length - 1) {
      event.preventDefault();
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pasted = (event.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, length);
    if (!pasted) return;
    const next = new Array(length).fill("");
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    emit(next);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputsRef.current[focusIdx]?.focus();
  };

  return (
    <div
      className="otpBox flex items-center justify-center gap-2 sm:gap-2.5"
      onPaste={handlePaste}
      aria-label="One-time password input"
    >
      {otp.map((digit, index) => (
        <input
          key={index}
          ref={(el) => { inputsRef.current[index] = el; }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(e.target, index)}
          onKeyDown={(e) => handleKeyDown(e, index)}
          onFocus={(e) => e.target.select()}
          aria-label={`Digit ${index + 1}`}
          className={`w-[38px] h-[42px] sm:w-[46px] sm:h-[48px] text-center text-[18px] font-[800] rounded-[5px] border-[1.5px] outline-none transition-all duration-150 ${
            error
              ? "border-rose-400 bg-rose-50 text-rose-700"
              : digit
              ? "border-indigo-500 bg-indigo-50/70 text-slate-900 shadow-[0_4px_12px_-6px_rgba(79,70,229,0.5)]"
              : "border-slate-300 bg-white text-slate-900 hover:border-indigo-300"
          } focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20 disabled:opacity-55`}
        />
      ))}
    </div>
  );
};

export default OtpBox;
