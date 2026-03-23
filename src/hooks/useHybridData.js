import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFirestoreCollection } from "./useFirestore";
import { apiRequest } from "../lib/queryClient";
import { firebaseDocumentService } from "../lib/firebaseDocumentService";

export function useHybridData({
  collectionName,
  apiEndpoint,
  queryConstraints = [],
  fallbackToPostgres = true,
}) {
  const [dataSource, setDataSource] = useState("loading");
  const [finalData, setFinalData] = useState([]);
  const [finalLoading, setFinalLoading] = useState(true);
  const [finalError, setFinalError] = useState(null);

  // Check Firebase service status
  const serviceConfig = firebaseDocumentService.getConfig();
  const controlledCollections = [
    "orders",
    "menuItems",
    "users",
    "invoices",
    "categories",
  ];
  const isFirebaseControlled = controlledCollections.includes(collectionName);
  const canUseFirebase = serviceConfig.enabled && isFirebaseControlled;

  // Firebase data hook
  const {
    data: firebaseData,
    loading: firebaseLoading,
    error: firebaseError,
  } = useFirestoreCollection(collectionName, queryConstraints);

  // PostgreSQL data hook
  const {
    data: postgresData,
    isLoading: postgresLoading,
    error: postgresError,
  } = useQuery({
    queryKey: [apiEndpoint, collectionName],
    queryFn: async () => {
      const response = await apiRequest(apiEndpoint);
      return response;
    },
    enabled: !canUseFirebase || (canUseFirebase && !!firebaseError),
    refetchOnWindowFocus: false,
    staleTime: 30000, // 30 seconds
  });

  useEffect(() => {
    // Determine data source and final data
    if (canUseFirebase) {
      if (firebaseLoading) {
        setDataSource("loading");
        setFinalLoading(true);
        setFinalError(null);
      } else if (firebaseError && fallbackToPostgres) {
        // Firebase failed, try PostgreSQL
        setDataSource("postgres");
        setFinalData(postgresData || []);
        setFinalLoading(postgresLoading);
        setFinalError(
          postgresError
            ? `Error: ${firebaseError}. PostgreSQL error: ${postgresError}`
            : null
        );
      } else {
        // Use Firebase data
        setDataSource("firebase");
        setFinalData(firebaseData || []);
        setFinalLoading(firebaseLoading);
        setFinalError(firebaseError);
      }
    } else {
      // Firebase not available, use PostgreSQL
      setDataSource("postgres");
      setFinalData(postgresData || []);
      setFinalLoading(postgresLoading);
      setFinalError(postgresError);
    }
  }, [
    canUseFirebase,
    firebaseData,
    firebaseLoading,
    firebaseError,
    postgresData,
    postgresLoading,
    postgresError,
    fallbackToPostgres,
  ]);

  return {
    data: finalData,
    loading: finalLoading,
    error: finalError,
    dataSource,
    isFirebaseAvailable: canUseFirebase,
  };
}

// Specialized hook for menu items
export function useMenuItems() {
  return useHybridData({
    collectionName: "menuItems",
    apiEndpoint: "/api/menu-items",
    fallbackToPostgres: true,
  });
}

// Specialized hook for orders
export function useOrders(queryConstraints = []) {
  return useHybridData({
    collectionName: "orders",
    apiEndpoint: "/api/orders",
    queryConstraints,
    fallbackToPostgres: true,
  });
}

// Specialized hook for categories
export function useCategories() {
  return useHybridData({
    collectionName: "categories",
    apiEndpoint: "/api/categories",
    fallbackToPostgres: true,
  });
}
