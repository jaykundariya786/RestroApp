import React, { createContext, useContext, useState, useEffect } from "react";
import { useFirestoreCollection } from "../hooks/useFirestore";

const FirebaseServiceContext = createContext(undefined);

export function FirebaseServiceProvider({
  children,
}) {
  const { data: firestoreSettings } = useFirestoreCollection("settings");
  const [firebaseServiceStatus, setFirebaseServiceStatus] =
    useState({
      enabled: false,
      autoSync: false,
      syncInterval: "30",
      endDate: "",
      collectionsCount: 6,
      isExpired: false,
      status: "disabled",
    });

  // Update Firebase service status from Firestore settings
  useEffect(() => {
    if (firestoreSettings && firestoreSettings.length > 0) {
      // Convert Firestore settings array to object
      const settingsObj = firestoreSettings.reduce(
        (acc, setting) => {
          acc[setting.key] = setting.value;
          return acc;
        },
        {}
      );

      const isEnabled = settingsObj.firebaseDocEnabled === "true";
      const endDate = settingsObj.firebaseDocEndDate || "";

      // Compare dates properly - end date should be compared to end of day
      const isExpired = endDate && new Date(endDate + "T23:59:59") < new Date();

      let status = "disabled";
      if (isEnabled && !isExpired) {
        status = "active";
      } else if (isEnabled && isExpired) {
        status = "expired";
      } else if (!isEnabled) {
        status = "disabled";
      }

      console.log("Firebase Service Context Status:", {
        isEnabled,
        isExpired,
        status,
        endDate,
        currentDate: new Date().toISOString(),
      });

      setFirebaseServiceStatus({
        enabled: isEnabled && !isExpired,
        autoSync: settingsObj.firebaseDocAutoSync === "true",
        syncInterval: settingsObj.firebaseDocSyncInterval || "30",
        endDate: endDate,
        collectionsCount: 6, // orders, menuItems, users, invoices, categories, settings
        isExpired: isExpired || false,
        status: status,
      });
    }
  }, [firestoreSettings]);

  // Determine if data loading is allowed
  const isDataLoadingAllowed = firebaseServiceStatus.status === "active";

  return (
    <FirebaseServiceContext.Provider
      value={{ firebaseServiceStatus, isDataLoadingAllowed }}
    >
      {children}
    </FirebaseServiceContext.Provider>
  );
}

export function useFirebaseService() {
  const context = useContext(FirebaseServiceContext);
  if (context === undefined) {
    throw new Error(
      "useFirebaseService must be used within a FirebaseServiceProvider"
    );
  }
  return context;
}
