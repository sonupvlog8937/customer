import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import {
  clearApiCache,
  fetchDataFromApi,
  postData,
  refreshAccessToken,
} from "../utils/api";
import {
  clearAuthSession,
  getAccessToken,
  getStoredUser,
  hasRecoverableSession,
  hasStoredSession,
  isTokenExpired,
  saveStoredUser,
} from "../utils/authStorage";

const initialState = {
  openProductDetailsModal: { open: false, item: {} },
  isLogin: hasStoredSession(),
  userData: getStoredUser(),
  catData: [],
  cartData: [],
  myListData: [],
  openCartPanel: false,
  openAddressPanel: false,
  addressMode: "add",
  addressId: "",
  searchData: [],
  windowWidth: window.innerWidth,
  openFilter: false,
  isFilterBtnShow: false,
  openSearchPanel: false,
  globalLoading: false,
  loadingMode: "public", // "public" | "private"
  loadingMessage: "",
  authChecking: hasRecoverableSession(),
};

export const fetchCategories = createAsyncThunk("app/fetchCategories", async () => {
  const res = await fetchDataFromApi("/api/category");
  return res?.error === false ? res?.data : [];
});

export const fetchUserDetails = createAsyncThunk(
  "app/fetchUserDetails",
  async (_, { dispatch, getState }) => {
    const res = await fetchDataFromApi("/api/user/user-details", { forceRefresh: true });
    if (res?.error === false && res?.data?._id) {
      return saveStoredUser(res.data) || res.data;
    }
    if (res?.status === 401 || res?.status === 403) {
      clearAuthSession();
      clearApiCache();
      dispatch(clearAuthState());
      dispatch(
        alertBox({
          type: "error",
          msg: "Your session has expired. Please login again.",
        })
      );
      return null;
    }
    // Preserve cached/existing user details during transient network or server errors
    return getState()?.app?.userData || getStoredUser();
  }
);

export const bootstrapAuth = createAsyncThunk(
  "app/bootstrapAuth",
  async (_, { dispatch }) => {
    if (!hasRecoverableSession()) {
      dispatch(clearAuthState());
      return { authenticated: false };
    }

    let accessToken = getAccessToken();
    if (!accessToken || isTokenExpired(accessToken, 5 * 60 * 1000)) {
      const refreshRes = await refreshAccessToken();
      if (!refreshRes?.ok) {
        if (refreshRes?.unauthorized) {
          dispatch(clearAuthState());
          return { authenticated: false };
        }
        // Network/server temporarily unreachable: preserve local session & cached user
        const stillHasSession = hasStoredSession();
        dispatch(setIsLogin(stillHasSession));
        dispatch(setAuthChecking(false));
        return { authenticated: stillHasSession, offline: true };
      }
      accessToken = refreshRes.accessToken;
    }

    if (accessToken) {
      dispatch(setIsLogin(true));
      await dispatch(fetchUserDetails());
      dispatch(fetchCartItems());
      dispatch(fetchMyListData());
      return { authenticated: true };
    }

    dispatch(clearAuthState());
    return { authenticated: false };
  }
);

export const fetchCartItems = createAsyncThunk("app/fetchCartItems", async () => {
  const res = await fetchDataFromApi(`/api/cart/get`);
  return res?.error === false ? res?.data : [];
});

export const fetchMyListData = createAsyncThunk("app/fetchMyListData", async () => {
  const res = await fetchDataFromApi("/api/myList");
  return res?.error === false ? res?.data : [];
});

export const addToCart = createAsyncThunk("app/addToCart", async ({ product, userId, quantity }, { dispatch }) => {
  if (userId === undefined) {
    dispatch(alertBox({ type: "error", msg: "you are not login please login first" }));
    return false;
  }

  const data = {
    productTitle: product?.name,
    image: product?.image,
    rating: product?.rating,
    price: product?.price,
    oldPrice: product?.oldPrice,
    discount: product?.discount,
    quantity,
    subTotal: parseInt(product?.price * quantity),
    productId: product?._id,
    countInStock: product?.countInStock,
    brand: product?.brand,
    source: product?.source || "",
    size: product?.size,
    weight: product?.weight,
    ram: product?.ram,
    color: product?.color,
    selectedOptions: product?.selectedOptions || {},
    shopId: product?.shopId || "",
    shopLatitude: product?.shopLatitude,
    shopLongitude: product?.shopLongitude,
    restaurantId: product?.restaurantId || "",
    restaurantLatitude: product?.restaurantLatitude,
    restaurantLongitude: product?.restaurantLongitude,
  };

  const res = await postData("/api/cart/add", data);

  if (res?.error === false) {
    dispatch(alertBox({ type: "success", msg: res?.message }));
    dispatch(fetchCartItems());
  } else {
    dispatch(alertBox({ type: "error", msg: res?.message }));
  }

  return res;
});

const appSlice = createSlice({
  name: "app",
  initialState,
  reducers: {
    setOpenProductDetailsModal: (state, action) => {
      state.openProductDetailsModal = action.payload;
    },
    setOpenCartPanel: (state, action) => {
      state.openCartPanel = action.payload;
    },
    setOpenAddressPanel: (state, action) => {
      state.openAddressPanel = action.payload;
    },
    setIsLogin: (state, action) => {
      state.isLogin = action.payload;
    },
    setUserData: (state, action) => {
      state.userData = action.payload;
      if (action.payload && action.payload._id) {
        saveStoredUser(action.payload);
      }
    },
    clearAuthState: (state) => {
      state.isLogin = false;
      state.userData = null;
      state.cartData = [];
      state.myListData = [];
      state.authChecking = false;
    },
    setCatData: (state, action) => {
      state.catData = action.payload;
    },
    setCartData: (state, action) => {
      state.cartData = action.payload;
    },
    setMyListData: (state, action) => {
      state.myListData = action.payload;
    },
    setAddressMode: (state, action) => {
      state.addressMode = action.payload;
    },
    setAddressId: (state, action) => {
      state.addressId = action.payload;
    },
    setSearchData: (state, action) => {
      state.searchData = action.payload;
    },
    setWindowWidth: (state, action) => {
      state.windowWidth = action.payload;
    },
    setOpenFilter: (state, action) => {
      state.openFilter = action.payload;
    },
    setisFilterBtnShow: (state, action) => {
      state.isFilterBtnShow = action.payload;
    },
    setOpenSearchPanel: (state, action) => {
      state.openSearchPanel = action.payload;
    },
    setGlobalLoading: (state, action) => {
      const payload = action.payload;
      if (typeof payload === "boolean") {
        state.globalLoading = payload;
        if (!payload) state.loadingMessage = "";
        return;
      }
      if (payload && typeof payload === "object") {
        state.globalLoading = Boolean(payload.active);
        if (payload.mode === "private" || payload.mode === "public") {
          state.loadingMode = payload.mode;
        }
        state.loadingMessage = payload.active ? String(payload.message || "") : "";
      }
    },
    setAuthChecking: (state, action) => {
      state.authChecking = Boolean(action.payload);
    },
    alertBox: (_, action) => {
      const { type, msg } = action.payload;
      if (type === "success") toast.success(msg);
      if (type === "error") toast.error(msg);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.catData = action.payload;
      })
      .addCase(bootstrapAuth.pending, (state) => {
        state.authChecking = true;
      })
      .addCase(bootstrapAuth.fulfilled, (state) => {
        state.authChecking = false;
      })
      .addCase(bootstrapAuth.rejected, (state) => {
        state.authChecking = false;
      })
      .addCase(fetchUserDetails.pending, (state) => {
        state.authChecking = true;
      })
      .addCase(fetchUserDetails.fulfilled, (state, action) => {
        state.userData = action.payload;
        state.authChecking = false;
      })
      .addCase(fetchUserDetails.rejected, (state) => {
        state.authChecking = false;
      })
      .addCase(fetchCartItems.fulfilled, (state, action) => {
        state.cartData = action.payload;
      })
      .addCase(fetchMyListData.fulfilled, (state, action) => {
        state.myListData = action.payload;
      });
  },
});

export const {
  setOpenProductDetailsModal,
  setOpenCartPanel,
  setOpenAddressPanel,
  setIsLogin,
  setUserData,
  clearAuthState,
  setCatData,
  setCartData,
  setMyListData,
  setAddressMode,
  setAddressId,
  setSearchData,
  setWindowWidth,
  setOpenFilter,
  setisFilterBtnShow,
  setOpenSearchPanel,
  setGlobalLoading,
  setAuthChecking,
  alertBox,
} = appSlice.actions;

export default appSlice.reducer;