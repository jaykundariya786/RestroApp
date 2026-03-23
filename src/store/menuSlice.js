import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  selectedCategory: "",
  loading: false,
  error: null,
  categories: [],
};

const menuSlice = createSlice({
  name: "menu",
  initialState,
  reducers: {
    setMenuItems: (state, action) => {
      state.items = action.payload.map((item) => ({
        ...item,
        createdAt:
          typeof item.createdAt === "object" && item.createdAt.toISOString
            ? item.createdAt.toISOString()
            : item.createdAt,
      }));
    },
    setSelectedCategory: (state, action) => {
      state.selectedCategory = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
  },
});

export const { setMenuItems, setSelectedCategory, setLoading, setError } =
  menuSlice.actions;

export default menuSlice.reducer;
