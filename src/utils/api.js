import axios from "axios";
import {
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  isValidTokenString,
  notifyAuthExpired,
  saveAuthSession,
} from "./authStorage";

// Use proxy in development, direct URL in production
const getApiUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  return ""; // Use proxy
};

const apiUrl = getApiUrl();

const apiCache = new Map();

export const clearApiCache = () => {
  apiCache.clear();
};

const getCacheKey = (url) => `${getAccessToken() || "guest"}:${url}`;

const getCachedResponse = (url) => {
  const cacheKey = getCacheKey(url);
  const cached = apiCache.get(cacheKey);
  if (!cached) return null;

  if (Date.now() > cached.expireAt) {
    apiCache.delete(cacheKey);
    return null;
  }

  return cached.data;
};

const getAuthHeaders = (contentType = "application/json") => {
  const headers = {};
  if (contentType) {
    headers["Content-Type"] = contentType;
  }
  const token = getAccessToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

const AUTH_SKIP_REFRESH_PATTERNS = [
  "/api/user/login",
  "/api/user/register",
  "/api/user/refresh-token",
  "/api/user/verify",
  "/api/user/send-",
  "/api/user/login-phone-otp",
  "/api/user/register-phone-otp",
  "/api/user/forgot-password",
  "/api/user/reset-password",
  "/api/user/logout",
];

const isAuthEndpoint = (url) => {
  const path = String(url || "");
  return AUTH_SKIP_REFRESH_PATTERNS.some((pattern) => path.includes(pattern));
};

let refreshPromise = null;

export const refreshAccessToken = async () => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getRefreshToken();
      const body = refreshToken ? { refreshToken } : {};
      const headers = { "Content-Type": "application/json" };
      if (refreshToken) {
        headers["Authorization"] = `Bearer ${refreshToken}`;
      }

      const { data } = await axios.post(`${apiUrl}/api/user/refresh-token`, body, {
        withCredentials: true,
        headers,
      });

      const newAccessToken = data?.data?.accessToken || data?.data?.accesstoken;
      const newRefreshToken = data?.data?.refreshToken || refreshToken;
      const expiresAt = data?.data?.expiresAt;

      if (data?.error === false && isValidTokenString(newAccessToken)) {
        saveAuthSession({
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
          expiresAt,
        });
        clearApiCache();
        return { ok: true, accessToken: newAccessToken };
      }

      clearAuthSession();
      clearApiCache();
      notifyAuthExpired();
      return { ok: false, unauthorized: true };
    } catch (error) {
      const status = error?.response?.status || 0;
      if (status === 401 || status === 403) {
        clearAuthSession();
        clearApiCache();
        notifyAuthExpired();
        return { ok: false, unauthorized: true, status };
      }
      return { ok: false, unauthorized: false, networkError: true, status };
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const postData = async (url, formData, retried = false) => {
  try {
    const response = await fetch(apiUrl + url, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify(formData),
    });

    if (response.status === 401 && !retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return postData(url, formData, true);
      }
    }

    const data = await response.json();
    if (!response.ok && data && typeof data === "object" && data.status === undefined) {
      return { ...data, status: response.status };
    }
    return data;
  } catch (error) {
    console.error("Error:", error);
    return {
      error: true,
      success: false,
      status: 0,
      message: error?.message || "Network error",
    };
  }
};

export const fetchDataFromApi = async (url, options = {}) => {
  const {
    useCache = false,
    ttl = 120000,
    forceRefresh = false,
    signal,
    _retried = false,
  } = options;
  try {
    // Auto-enable cache for specific endpoints
    const autoCacheEndpoints = [
      "/api/category",
      "/api/homeSlides",
      "/api/bannerV1",
      "/api/bannerList2",
    ];
    const shouldCache =
      useCache || autoCacheEndpoints.some((endpoint) => url.includes(endpoint));

    if (shouldCache && !forceRefresh) {
      const cachedData = getCachedResponse(url);
      if (cachedData) return cachedData;
    }
    const params = {
      headers: getAuthHeaders(),
      withCredentials: true,
      ...(signal ? { signal } : {}),
    };

    const { data } = await axios.get(apiUrl + url, params);
    if (shouldCache) {
      apiCache.set(getCacheKey(url), {
        data,
        expireAt: Date.now() + ttl,
      });
    }
    return data;
  } catch (error) {
    if (
      axios.isCancel?.(error) ||
      error?.code === "ERR_CANCELED" ||
      error?.name === "CanceledError" ||
      error?.name === "AbortError"
    ) {
      return { aborted: true };
    }

    const status = error?.response?.status || 0;
    if (status === 401 && !_retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return fetchDataFromApi(url, { ...options, forceRefresh: true, _retried: true });
      }
    }

    console.log(error);
    // Return plain serializable error, not the Axios error object
    return {
      error: true,
      success: false,
      status,
      message: error?.response?.data?.message || error?.message || "Request failed",
    };
  }
};

export const getCachedDataFromApi = (url) => getCachedResponse(url);

export const prefetchDataFromApi = (url, options = {}) =>
  fetchDataFromApi(url, { ...options, useCache: true });

export const uploadImage = async (url, formData, retried = false) => {
  try {
    console.log("Client uploading to:", apiUrl + url);

    // For multipart/form-data, don't set Content-Type manually
    // Let axios set it with proper boundary
    const headers = getAuthHeaders(null);

    const response = await axios.put(apiUrl + url, formData, {
      headers,
      withCredentials: true,
    });

    console.log("Client upload success:", response.data);
    return response.data;
  } catch (error) {
    const status = error?.response?.status || 0;
    if (status === 401 && !retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return uploadImage(url, formData, true);
      }
    }
    console.error("Client upload error:", error.response?.data || error.message);
    return (
      error.response?.data || {
        error: true,
        success: false,
        status,
        message: "Upload failed",
      }
    );
  }
};

export const editData = async (url, updatedData, retried = false) => {
  const params = {
    headers: getAuthHeaders(),
    withCredentials: true,
  };

  try {
    return await axios.put(apiUrl + url, updatedData, params);
  } catch (error) {
    const status = error?.response?.status || 0;
    if (status === 401 && !retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return editData(url, updatedData, true);
      }
    }
    throw error;
  }
};

export const putData = async (url, updatedData, retried = false) => {
  try {
    const response = await fetch(apiUrl + url, {
      method: "PUT",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify(updatedData),
    });

    if (response.status === 401 && !retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return putData(url, updatedData, true);
      }
    }

    const data = await response.json();
    if (!response.ok && data && typeof data === "object" && data.status === undefined) {
      return { ...data, status: response.status };
    }
    return data;
  } catch (error) {
    console.error("Error:", error);
    return { error: true, success: false, status: 0, message: error.message };
  }
};

export const deleteData = async (url, data = null, retried = false) => {
  try {
    const config = {
      headers: getAuthHeaders(),
      withCredentials: true,
    };

    // Only add data to config if it's provided
    if (data) {
      config.data = data;
    }

    const response = await axios.delete(apiUrl + url, config);
    return { data: response.data };
  } catch (error) {
    const status = error?.response?.status || 0;
    if (status === 401 && !retried && !isAuthEndpoint(url)) {
      const refreshed = await refreshAccessToken();
      if (refreshed.ok) {
        return deleteData(url, data, true);
      }
    }
    console.error("Delete error:", error);
    return {
      data: {
        error: true,
        success: false,
        status,
        message: error.response?.data?.message || error.message,
      },
    };
  }
};
