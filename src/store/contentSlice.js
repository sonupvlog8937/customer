import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { deleteData, editData, fetchDataFromApi, postData } from "../utils/api";

const TTL_SHORT = 60 * 1000; // 1 min
const TTL_MED = 2 * 60 * 1000; // 2 min
const TTL_LONG = 5 * 60 * 1000; // 5 min

const isFresh = (lastFetched, ttl = TTL_MED) =>
  Boolean(lastFetched && Date.now() - lastFetched < ttl);

const initialState = {
  blogs: [],
  blogsStatus: "idle", // "idle" | "loading" | "succeeded" | "failed"
  blogsLastFetched: 0,
  blogById: {},
  blogDetailStatus: "idle",

  coupons: [],
  couponsStatus: "idle",
  couponsLastFetched: 0,

  flashDeals: [],
  flashDealsStatus: "idle",
  flashDealsLastFetched: 0,

  notifications: [],
  notificationsStatus: "idle",
  notificationsLastFetched: 0,
  unreadCount: 0,

  notificationSettings: null,
  notificationSettingsStatus: "idle",
  notificationSettingsSaving: false,

  commerceSettings: {
    shippingFee: 0,
    deliveryFee: 0,
    freeShippingAbove: 499,
    goMarketShippingFee: 0,
    goMarketBaseDeliveryFee: 0,
    goMarketDeliveryFeePerKm: 0,
    firstOrderFreeDelivery: true,
  },
  commerceSettingsStatus: "idle",
  commerceSettingsLastFetched: 0,

  publicStats: {
    totalProducts: 0,
    markets: [],
    lastFetched: 0,
  },
  publicStatsStatus: "idle",

  sellerRegisterStatus: "idle",
  sellerRegisterError: "",
};

/* ─── BLOG THUNKS ─── */
export const fetchBlogs = createAsyncThunk(
  "content/fetchBlogs",
  async ({ force = false } = {}) => {
    const res = await fetchDataFromApi("/api/blog");
    if (Array.isArray(res?.blogs)) return res.blogs;
    if (Array.isArray(res?.data)) return res.data;
    return [];
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.blogsStatus === "loading") return false;
      if (!force && isFresh(s.blogsLastFetched, TTL_LONG) && s.blogs.length > 0) return false;
      return true;
    },
  },
);

export const fetchBlogById = createAsyncThunk(
  "content/fetchBlogById",
  async (id) => {
    const res = await fetchDataFromApi(`/api/blog/${encodeURIComponent(id)}`);
    return { id, blog: res?.blog || res?.data || null };
  },
);

/* ─── COUPONS & FLASH DEALS THUNKS ─── */
export const fetchActiveCoupons = createAsyncThunk(
  "content/fetchActiveCoupons",
  async () => {
    const res = await fetchDataFromApi("/api/coupon/active");
    if (Array.isArray(res)) return res;
    if (Array.isArray(res?.data)) return res.data;
    if (Array.isArray(res?.coupons)) return res.coupons;
    return [];
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.couponsStatus === "loading") return false;
      if (!force && isFresh(s.couponsLastFetched, TTL_MED)) return false;
      return true;
    },
  },
);

export const fetchFlashDeals = createAsyncThunk(
  "content/fetchFlashDeals",
  async () => {
    const res = await fetchDataFromApi("/api/product/getAllProducts?page=1&limit=16");
    const list = Array.isArray(res?.products) ? res.products : [];
    return [...list].sort((a, b) => Number(b?.discount || 0) - Number(a?.discount || 0));
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.flashDealsStatus === "loading") return false;
      if (!force && isFresh(s.flashDealsLastFetched, TTL_MED) && s.flashDeals.length > 0) return false;
      return true;
    },
  },
);

/* ─── NOTIFICATIONS THUNKS ─── */
export const fetchNotifications = createAsyncThunk(
  "content/fetchNotifications",
  async () => {
    const res = await fetchDataFromApi("/api/notifications", { forceRefresh: true });
    if (res?.success && Array.isArray(res?.data)) {
      return res.data.map((n) => ({ ...n, category: n?.category || "System" }));
    }
    return [];
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.notificationsStatus === "loading") return false;
      if (!force && isFresh(s.notificationsLastFetched, TTL_SHORT)) return false;
      return true;
    },
  },
);

export const markNotificationRead = createAsyncThunk(
  "content/markNotificationRead",
  async (id) => {
    await editData(`/api/notifications/${encodeURIComponent(id)}/read`, {});
    return id;
  },
);

export const markAllNotificationsRead = createAsyncThunk(
  "content/markAllNotificationsRead",
  async () => {
    await editData("/api/notifications/read-all", {});
    return true;
  },
);

export const deleteNotification = createAsyncThunk(
  "content/deleteNotification",
  async (id) => {
    await deleteData(`/api/notifications/${encodeURIComponent(id)}`);
    return id;
  },
);

/* ─── NOTIFICATION SETTINGS THUNKS ─── */
export const fetchNotificationSettings = createAsyncThunk(
  "content/fetchNotificationSettings",
  async () => {
    const res = await fetchDataFromApi("/api/notification-settings", { forceRefresh: true });
    return res?.success ? res.data || {} : {};
  },
);

export const updateNotificationSettings = createAsyncThunk(
  "content/updateNotificationSettings",
  async (payload, { rejectWithValue }) => {
    const res = await editData("/api/notification-settings", payload);
    if (res?.data?.success || res?.success) {
      return res?.data?.data || payload;
    }
    return rejectWithValue(res?.data?.message || "Failed to update settings");
  },
);

/* ─── COMMERCE SETTINGS & PUBLIC STATS THUNKS ─── */
export const fetchCommerceSettings = createAsyncThunk(
  "content/fetchCommerceSettings",
  async () => {
    const res = await fetchDataFromApi("/api/settings/commerce");
    return res?.data || null;
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.commerceSettingsStatus === "loading") return false;
      if (!force && isFresh(s.commerceSettingsLastFetched, TTL_LONG)) return false;
      return true;
    },
  },
);

export const fetchPublicStats = createAsyncThunk(
  "content/fetchPublicStats",
  async () => {
    const [countRes, marketsRes] = await Promise.allSettled([
      fetchDataFromApi("/api/product/getAllProductsCount"),
      fetchDataFromApi("/api/go-market/markets"),
    ]);

    const totalProducts =
      countRes.status === "fulfilled"
        ? Number(countRes.value?.productCount ?? countRes.value?.count ?? 0)
        : 0;

    let markets = [];
    if (marketsRes.status === "fulfilled") {
      if (Array.isArray(marketsRes.value?.data)) markets = marketsRes.value.data;
      else if (Array.isArray(marketsRes.value?.items)) markets = marketsRes.value.items;
      else if (Array.isArray(marketsRes.value?.markets)) markets = marketsRes.value.markets;
    }

    return { totalProducts, markets };
  },
  {
    condition: ({ force = false } = {}, { getState }) => {
      const s = getState()?.content;
      if (!s) return true;
      if (s.publicStatsStatus === "loading") return false;
      if (!force && isFresh(s.publicStats?.lastFetched, TTL_LONG)) return false;
      return true;
    },
  },
);

export const submitSellerRegistration = createAsyncThunk(
  "content/submitSellerRegistration",
  async (payload, { rejectWithValue }) => {
    const res = await postData("/api/user/register-seller", payload);
    if (res?.error === false || res?.success === true) {
      return res;
    }
    return rejectWithValue(res?.message || "Could not submit seller registration");
  },
);

const calcUnread = (list) =>
  Array.isArray(list) ? list.filter((n) => n?.unread).length : 0;

const contentSlice = createSlice({
  name: "content",
  initialState,
  reducers: {
    clearContentAuthState: (state) => {
      state.notifications = [];
      state.unreadCount = 0;
      state.notificationsLastFetched = 0;
      state.notificationSettings = null;
    },
    resetSellerRegisterState: (state) => {
      state.sellerRegisterStatus = "idle";
      state.sellerRegisterError = "";
    },
  },
  extraReducers: (builder) => {
    builder
      // Blogs
      .addCase(fetchBlogs.pending, (state) => {
        state.blogsStatus = "loading";
      })
      .addCase(fetchBlogs.fulfilled, (state, action) => {
        state.blogs = action.payload;
        state.blogsStatus = "succeeded";
        state.blogsLastFetched = Date.now();
      })
      .addCase(fetchBlogs.rejected, (state) => {
        state.blogsStatus = "failed";
      })
      .addCase(fetchBlogById.pending, (state) => {
        state.blogDetailStatus = "loading";
      })
      .addCase(fetchBlogById.fulfilled, (state, action) => {
        const { id, blog } = action.payload || {};
        if (id && blog) state.blogById[String(id)] = blog;
        state.blogDetailStatus = "succeeded";
      })
      .addCase(fetchBlogById.rejected, (state) => {
        state.blogDetailStatus = "failed";
      })

      // Coupons
      .addCase(fetchActiveCoupons.pending, (state) => {
        state.couponsStatus = "loading";
      })
      .addCase(fetchActiveCoupons.fulfilled, (state, action) => {
        state.coupons = action.payload;
        state.couponsStatus = "succeeded";
        state.couponsLastFetched = Date.now();
      })
      .addCase(fetchActiveCoupons.rejected, (state) => {
        state.couponsStatus = "failed";
      })

      // Flash Deals
      .addCase(fetchFlashDeals.pending, (state) => {
        state.flashDealsStatus = "loading";
      })
      .addCase(fetchFlashDeals.fulfilled, (state, action) => {
        state.flashDeals = action.payload;
        state.flashDealsStatus = "succeeded";
        state.flashDealsLastFetched = Date.now();
      })
      .addCase(fetchFlashDeals.rejected, (state) => {
        state.flashDealsStatus = "failed";
      })

      // Notifications
      .addCase(fetchNotifications.pending, (state) => {
        state.notificationsStatus = "loading";
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.notifications = action.payload;
        state.unreadCount = calcUnread(action.payload);
        state.notificationsStatus = "succeeded";
        state.notificationsLastFetched = Date.now();
      })
      .addCase(fetchNotifications.rejected, (state) => {
        state.notificationsStatus = "failed";
      })
      .addCase(markNotificationRead.pending, (state, action) => {
        const id = action.meta.arg;
        state.notifications = state.notifications.map((n) =>
          String(n._id) === String(id) ? { ...n, unread: false } : n,
        );
        state.unreadCount = calcUnread(state.notifications);
      })
      .addCase(markAllNotificationsRead.pending, (state) => {
        state.notifications = state.notifications.map((n) => ({ ...n, unread: false }));
        state.unreadCount = 0;
      })
      .addCase(deleteNotification.pending, (state, action) => {
        const id = action.meta.arg;
        state.notifications = state.notifications.filter((n) => String(n._id) !== String(id));
        state.unreadCount = calcUnread(state.notifications);
      })

      // Notification Settings
      .addCase(fetchNotificationSettings.pending, (state) => {
        state.notificationSettingsStatus = "loading";
      })
      .addCase(fetchNotificationSettings.fulfilled, (state, action) => {
        state.notificationSettings = action.payload;
        state.notificationSettingsStatus = "succeeded";
      })
      .addCase(fetchNotificationSettings.rejected, (state) => {
        state.notificationSettingsStatus = "failed";
      })
      .addCase(updateNotificationSettings.pending, (state) => {
        state.notificationSettingsSaving = true;
      })
      .addCase(updateNotificationSettings.fulfilled, (state, action) => {
        state.notificationSettings = action.payload;
        state.notificationSettingsSaving = false;
      })
      .addCase(updateNotificationSettings.rejected, (state) => {
        state.notificationSettingsSaving = false;
      })

      // Commerce Settings
      .addCase(fetchCommerceSettings.pending, (state) => {
        state.commerceSettingsStatus = "loading";
      })
      .addCase(fetchCommerceSettings.fulfilled, (state, action) => {
        if (action.payload) {
          state.commerceSettings = {
            ...state.commerceSettings,
            ...action.payload,
            firstOrderFreeDelivery: action.payload.firstOrderFreeDelivery === true,
          };
        }
        state.commerceSettingsStatus = "succeeded";
        state.commerceSettingsLastFetched = Date.now();
      })
      .addCase(fetchCommerceSettings.rejected, (state) => {
        state.commerceSettingsStatus = "failed";
      })

      // Public Stats
      .addCase(fetchPublicStats.pending, (state) => {
        state.publicStatsStatus = "loading";
      })
      .addCase(fetchPublicStats.fulfilled, (state, action) => {
        state.publicStats = {
          ...action.payload,
          lastFetched: Date.now(),
        };
        state.publicStatsStatus = "succeeded";
      })
      .addCase(fetchPublicStats.rejected, (state) => {
        state.publicStatsStatus = "failed";
      })

      // Seller Registration
      .addCase(submitSellerRegistration.pending, (state) => {
        state.sellerRegisterStatus = "loading";
        state.sellerRegisterError = "";
      })
      .addCase(submitSellerRegistration.fulfilled, (state) => {
        state.sellerRegisterStatus = "succeeded";
        state.sellerRegisterError = "";
      })
      .addCase(submitSellerRegistration.rejected, (state, action) => {
        state.sellerRegisterStatus = "failed";
        state.sellerRegisterError = action.payload || "Registration failed";
      });
  },
});

export const { clearContentAuthState, resetSellerRegisterState } = contentSlice.actions;
export default contentSlice.reducer;
