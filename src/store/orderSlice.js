import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  currentOrder: {
    items: [],
    tableNumber: "",
    subtotal: 0,
    tax: 0,
    total: 0,
  },
  orders: [],
  selectedOrder: null,
  isLoading: false,
};

const orderSlice = createSlice({
  name: "order",
  initialState,
  reducers: {
    addItemToOrder: (
      state,
      action
    ) => {
      const { itemId, name, price } = action.payload;
      const existingItem = state.currentOrder.items.find(
        (item) => item.itemId === itemId
      );

      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        state.currentOrder.items.push({
          itemId,
          name,
          quantity: 1,
          price,
        });
      }

      // Recalculate totals
      const subtotal = state.currentOrder.items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const tax = subtotal * 0.08; // 8% tax
      state.currentOrder.subtotal = subtotal;
      state.currentOrder.tax = tax;
      state.currentOrder.total = subtotal + tax;
    },
    updateItemQuantity: (
      state,
      action
    ) => {
      const { itemId, quantity } = action.payload;
      const item = state.currentOrder.items.find(
        (item) => item.itemId === itemId
      );

      if (item) {
        if (quantity <= 0) {
          state.currentOrder.items = state.currentOrder.items.filter(
            (item) => item.itemId !== itemId
          );
        } else {
          item.quantity = quantity;
        }

        // Recalculate totals
        const subtotal = state.currentOrder.items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );
        const tax = subtotal * 0.08; // 8% tax
        state.currentOrder.subtotal = subtotal;
        state.currentOrder.tax = tax;
        state.currentOrder.total = subtotal + tax;
      }
    },
    setTableNumber: (state, action) => {
      state.currentOrder.tableNumber = action.payload;
    },
    clearCurrentOrder: (state) => {
      state.currentOrder = {
        items: [],
        tableNumber: "",
        subtotal: 0,
        tax: 0,
        total: 0,
      };
    },
    updateOrder: (state, action) => {
      state.currentOrder = {
        ...state.currentOrder,
        ...action.payload,
      };
    },
    setOrders: (state, action) => {
      state.orders = action.payload.map((order) => ({
        ...order,
        createdAt:
          typeof order.createdAt === "object" && order.createdAt.toISOString
            ? order.createdAt.toISOString()
            : order.createdAt,
        updatedAt:
          typeof order.updatedAt === "object" && order.updatedAt.toISOString
            ? order.updatedAt.toISOString()
            : order.updatedAt,
      }));
    },
    setSelectedOrder: (state, action) => {
      state.selectedOrder = action.payload;
    },
    updateOrderStatus: (
      state,
      action
    ) => {
      const order = state.orders.find((o) => o.id === action.payload.orderId);
      if (order) {
        order.status = action.payload.status;
      }
    },
    setLoading: (state, action) => {
      state.isLoading = action.payload;
    },
  },
});

export const {
  addItemToOrder,
  updateItemQuantity,
  setTableNumber,
  clearCurrentOrder,
  setOrders,
  setSelectedOrder,
  updateOrderStatus,
  setLoading,
  updateOrder,
} = orderSlice.actions;

export default orderSlice.reducer;
