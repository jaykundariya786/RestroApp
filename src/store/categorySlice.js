import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  categories: [],
  loading: false,
  error: null,
};

const categorySlice = createSlice({
  name: "category",
  initialState,
  reducers: {
    setCategories: (state, action) => {
      state.categories = action.payload.map((category) => ({
        ...category,
        createdAt:
          typeof category.createdAt === "object" && category.createdAt.toISOString
            ? category.createdAt.toISOString()
            : category.createdAt,
      }));
      state.loading = false;
      state.error = null;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    addCategory: (state, action) => {
      const category = {
        ...action.payload,
        createdAt:
          typeof action.payload.createdAt === "object" && action.payload.createdAt.toISOString
            ? action.payload.createdAt.toISOString()
            : action.payload.createdAt,
      };
      state.categories.push(category);
    },
    updateCategory: (
      state,
      action
    ) => {
      const index = state.categories.findIndex(
        (cat) => cat.id === action.payload.id
      );
      if (index !== -1) {
        state.categories[index] = {
          ...state.categories[index],
          ...action.payload.updates,
        };
      }
    },
    removeCategory: (state, action) => {
      state.categories = state.categories.filter(
        (cat) => cat.id !== action.payload
      );
    },
  },
});

export const {
  setCategories,
  setLoading,
  setError,
  addCategory,
  updateCategory,
  removeCategory,
} = categorySlice.actions;

export default categorySlice.reducer;
