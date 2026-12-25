const SUCCESS_KEY = "zd_last_order_success";
const FAILURE_KEY = "zd_last_order_failed";

const isHapticsEnabled = () => {
  try {
    return localStorage.getItem("zd_haptics_enabled") !== "false";
  } catch {
    return true;
  }
};

export const triggerSuccessHaptics = () => {
  if (!isHapticsEnabled()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([45, 35, 85, 35, 140]);
    }
  } catch {
    // Ignore vibration permission or platform errors
  }

  try {
    const AudioCtx =
      typeof window !== "undefined" &&
      (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.095;
      const end = start + 0.28;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    });

    setTimeout(() => {
      ctx.close?.().catch?.(() => {});
    }, 800);
  } catch {
    // Autoplay policy or unsupported audio context — silently ignore
  }
};

export const triggerArrivalHaptics = () => {
  if (!isHapticsEnabled()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([30, 25, 60]);
    }
  } catch {
    // Ignore
  }
};

export const triggerErrorHaptics = () => {
  if (!isHapticsEnabled()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([110, 55, 110]);
    }
  } catch {
    // Ignore
  }
};

export const saveLastOrderSnapshot = (snapshot) => {
  try {
    sessionStorage.setItem(SUCCESS_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const readLastOrderSnapshot = () => {
  try {
    const raw = sessionStorage.getItem(SUCCESS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveLastOrderFailure = (info) => {
  try {
    sessionStorage.setItem(FAILURE_KEY, JSON.stringify(info));
  } catch {
    // Ignore
  }
};

export const readLastOrderFailure = () => {
  try {
    const raw = sessionStorage.getItem(FAILURE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};
