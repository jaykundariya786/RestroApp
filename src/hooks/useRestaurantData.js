import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { RestaurantService } from "../lib/restaurantService";
import { setOrders } from "../store/orderSlice";
import { useQuery } from "@tanstack/react-query";

export function useRestaurantData() {
  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      // Fetch categories from your data source
      return [];
    },
  });

  const { data: orders } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      // Fetch orders from your data source
      return [];
    },
  });

  const { data: menuItems } = useQuery({
    queryKey: ["menuItems"],
    queryFn: async () => {
      // Fetch menu items from your data source
      return [];
    },
  });

  return {
    categories: categories || [],
    orders: orders || [],
    menuItems: menuItems || [],
  };
}

export function useOrdersByStatus(status) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!status) return;

    const unsubscribe = RestaurantService.subscribeToOrders(
      (orders) => {
        const serializedOrders = orders.map((order) => ({
          ...order,
          createdAt:
            typeof order.createdAt === "string"
              ? order.createdAt
              : new Date().toISOString(),
          updatedAt:
            typeof order.updatedAt === "string"
              ? order.updatedAt
              : new Date().toISOString(),
        }));
        dispatch(setOrders(serializedOrders));
      },
      { status }
    );

    return unsubscribe;
  }, [dispatch, status]);
}

export function useTableOrders(tableNumber) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!tableNumber) return;

    const unsubscribe = RestaurantService.subscribeToOrders(
      (orders) => {
        const serializedOrders = orders.map((order) => ({
          ...order,
          createdAt:
            typeof order.createdAt === "string"
              ? order.createdAt
              : new Date().toISOString(),
          updatedAt:
            typeof order.updatedAt === "string"
              ? order.updatedAt
              : new Date().toISOString(),
        }));
        dispatch(setOrders(serializedOrders));
      },
      { tableNumber }
    );

    return unsubscribe;
  }, [dispatch, tableNumber]);
}
