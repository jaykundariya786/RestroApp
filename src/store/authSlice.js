import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  user: null,
  isLoading: true,
  error: null,
  isInitialized: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      state.isLoading = false;
      state.error = null;
      state.isInitialized = true;
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
      if (action.payload === false) {
        state.isInitialized = true;
      }
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.isLoading = false;
      state.isInitialized = true;
    },
    resetAuth: (state) => {
      state.user = null;
      state.isLoading = true;
      state.error = null;
      state.isInitialized = false;
    },
  },
});

export const { setUser, setLoading, setError, resetAuth } = authSlice.actions;
export default authSlice.reducer;
