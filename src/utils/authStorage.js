export const SESSION_DURATION_MS = 365 * 24 * 60 * 60 * 1000;
export const ACCESS_TOKEN_KEY = "accessToken";
export const REFRESH_TOKEN_KEY = "refreshToken";
export const USER_DATA_KEY = "zd_user_data";
export const SESSION_EXPIRES_KEY = "zd_auth_expires_at";
export const SESSION_HINT_COOKIE = "zd_logged_in";

const canUseStorage = () => {
  if (typeof window === "undefined") return false;
  try {
    return typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
};

export const isValidTokenString = (token) => {
  if (typeof token !== "string") return false;
  const trimmed = token.trim();
  if (trimmed.length <= 10) return false;
  if (trimmed === "undefined" || trimmed === "null") return false;
  return true;
};

export const decodeJwtPayload = (token) => {
  if (!isValidTokenString(token)) return null;
  try {
    const parts = token.trim().split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const decoded =
      typeof window !== "undefined" && typeof window.atob === "function"
        ? window.atob(padded)
        : null;
    if (!decoded) return null;
    const parsed = JSON.parse(decoded);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token, bufferMs = 60 * 1000) => {
  if (!isValidTokenString(token)) return true;
  const payload = decodeJwtPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== "number") return false;
  return payload.exp * 1000 <= Date.now() + bufferMs;
};

const readTokenKey = (key) => {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    if (!isValidTokenString(raw)) {
      window.localStorage.removeItem(key);
      return null;
    }
    return raw.trim();
  } catch {
    return null;
  }
};

export const getAccessToken = () => readTokenKey(ACCESS_TOKEN_KEY);

export const getRefreshToken = () => readTokenKey(REFRESH_TOKEN_KEY);

export const sanitizeUserForStorage = (user) => {
  if (!user || typeof user !== "object" || !user._id) return null;
  return {
    _id: user._id,
    name: user.name ?? "",
    email: user.email ?? "",
    mobile: user.mobile ?? null,
    avatar: user.avatar ?? "",
    role: user.role ?? "USER",
    status: user.status ?? "Active",
    verify_email: Boolean(user.verify_email),
    signUpWithGoogle: Boolean(user.signUpWithGoogle),
    address_details: Array.isArray(user.address_details) ? user.address_details : [],
    preferredMarketId: user.preferredMarketId ?? null,
    goMarketLocation: user.goMarketLocation ?? null,
    createdAt: user.createdAt ?? null,
    storeProfile: user.storeProfile ?? null,
  };
};

export const getStoredUser = () => {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(USER_DATA_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeUserForStorage(parsed);
  } catch {
    try {
      window.localStorage.removeItem(USER_DATA_KEY);
    } catch {
      // ignore storage errors
    }
    return null;
  }
};

export const saveStoredUser = (user) => {
  if (!canUseStorage()) return null;
  const safe = sanitizeUserForStorage(user);
  if (!safe) return null;
  try {
    window.localStorage.setItem(USER_DATA_KEY, JSON.stringify(safe));
  } catch {
    // ignore storage quota errors
  }
  return safe;
};

export const hasSessionCookieHint = () => {
  if (typeof document === "undefined") return false;
  try {
    return document.cookie
      .split(";")
      .some((part) => part.trim() === `${SESSION_HINT_COOKIE}=1`);
  } catch {
    return false;
  }
};

export const setSessionCookieHint = (active) => {
  if (typeof document === "undefined") return;
  try {
    const secureFlag =
      typeof window !== "undefined" && window.location?.protocol === "https:"
        ? "; Secure"
        : "";
    if (active) {
      document.cookie = `${SESSION_HINT_COOKIE}=1; Max-Age=${Math.floor(
        SESSION_DURATION_MS / 1000
      )}; Path=/; SameSite=Lax${secureFlag}`;
    } else {
      document.cookie = `${SESSION_HINT_COOKIE}=; Max-Age=0; Path=/; SameSite=Lax${secureFlag}`;
    }
  } catch {
    // ignore cookie errors
  }
};

export const saveAuthSession = ({ accessToken, refreshToken, user, expiresAt } = {}) => {
  if (!isValidTokenString(accessToken)) return false;
  if (!canUseStorage()) return false;

  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken.trim());
    if (isValidTokenString(refreshToken)) {
      window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken.trim());
    }
    const resolvedExpiresAt =
      typeof expiresAt === "number" && Number.isFinite(expiresAt)
        ? expiresAt
        : Date.now() + SESSION_DURATION_MS;
    window.localStorage.setItem(SESSION_EXPIRES_KEY, String(resolvedExpiresAt));
    if (user && user._id) {
      saveStoredUser(user);
    }
    setSessionCookieHint(true);
    return true;
  } catch {
    return false;
  }
};

export const clearAuthSession = () => {
  if (canUseStorage()) {
    try {
      window.localStorage.removeItem(ACCESS_TOKEN_KEY);
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.localStorage.removeItem(USER_DATA_KEY);
      window.localStorage.removeItem(SESSION_EXPIRES_KEY);
      window.localStorage.removeItem("userEmail");
    } catch {
      // ignore storage errors
    }
  }
  setSessionCookieHint(false);
};

export const hasStoredSession = () => {
  const accessToken = getAccessToken();
  if (accessToken && !isTokenExpired(accessToken)) return true;
  const refreshToken = getRefreshToken();
  if (refreshToken && !isTokenExpired(refreshToken)) return true;
  return false;
};

export const hasRecoverableSession = () =>
  Boolean(getAccessToken() || getRefreshToken() || getStoredUser() || hasSessionCookieHint());

export const notifyAuthExpired = () => {
  if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
  try {
    window.dispatchEvent(new CustomEvent("zd:auth-expired"));
  } catch {
    // ignore dispatch errors
  }
};
