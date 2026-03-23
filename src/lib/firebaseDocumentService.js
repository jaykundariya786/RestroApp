import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  getDocs,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export class FirebaseDocumentService {
  constructor(config) {
    this.config = config;
    this.syncIntervalId = null;
    if (config.enabled && config.autoSync) {
      this.startAutoSync();
    }
  }

  updateConfig(newConfig) {
    console.log("Updating Service config:", newConfig);
    this.config = newConfig;

    // Check if end date has already passed
    if (newConfig.enabled && newConfig.endDate) {
      const endDate = new Date(newConfig.endDate);
      const now = new Date();
      if (now > endDate) {
        console.log("End date has already passed, disabling service");
        this.disableService();
        return;
      }
    }

    if (newConfig.enabled && newConfig.autoSync) {
      console.log("Starting auto-sync...");
      this.startAutoSync();
    } else {
      console.log("Stopping auto-sync...");
      this.stopAutoSync();
    }

    console.log("Service is now:", newConfig.enabled ? "ENABLED" : "DISABLED");
  }

  disableService() {
    console.log("Disabling Service due to end date reached");
    this.config.enabled = false;
    this.stopAutoSync();

    // Emit an event or call a callback to update the UI
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("firebaseServiceDisabled", {
          detail: { reason: "End date reached" },
        })
      );
    }
  }

  checkEndDate() {
    if (this.config.endDate) {
      const endDate = new Date(this.config.endDate);
      const now = new Date();
      if (now > endDate) {
        console.log("End date has passed, service operation blocked");
        this.disableService();
        return false;
      }
    }
    return true;
  }

  isEnabled() {
    return this.config.enabled;
  }

  getConfig() {
    return { ...this.config };
  }

  async createDocument(
    collectionName,
    data
  ) {
    if (!this.config.enabled || !this.checkEndDate()) {
      console.log("Service is disabled");
      return null;
    }

    try {
      const docRef = await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        serviceEnabled: true,
      });

      console.log(`Document created in ${collectionName}:`, docRef.id);
      return docRef.id;
    } catch (error) {
      console.error(`Error creating document in ${collectionName}:`, error);
      throw error;
    }
  }

  async updateDocument(
    collectionName,
    documentId,
    data
  ) {
    if (!this.config.enabled || !this.checkEndDate()) {
      console.log("Service is disabled");
      return false;
    }

    try {
      await updateDoc(doc(db, collectionName, documentId), {
        ...data,
        updatedAt: Timestamp.now(),
        serviceEnabled: true,
      });

      console.log(`Document updated in ${collectionName}:`, documentId);
      return true;
    } catch (error) {
      console.error(`Error updating document in ${collectionName}:`, error);
      throw error;
    }
  }

  async deleteDocument(
    collectionName,
    documentId
  ) {
    if (!this.config.enabled || !this.checkEndDate()) {
      console.log("Service is disabled");
      return false;
    }

    try {
      await deleteDoc(doc(db, collectionName, documentId));
      console.log(`Document deleted from ${collectionName}:`, documentId);
      return true;
    } catch (error) {
      console.error(`Error deleting document from ${collectionName}:`, error);
      throw error;
    }
  }

  async getAllDocuments(collectionName) {
    if (!this.config.enabled || !this.checkEndDate()) {
      console.log("Service is disabled");
      return [];
    }

    try {
      const querySnapshot = await getDocs(collection(db, collectionName));
      const documents = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      console.log(
        `Retrieved ${documents.length} documents from ${collectionName}`
      );
      return documents;
    } catch (error) {
      console.error(`Error getting documents from ${collectionName}:`, error);
      throw error;
    }
  }

  async syncData() {
    if (!this.config.enabled || !this.checkEndDate()) {
      console.log("Service is disabled - skipping sync");
      return;
    }

    console.log("Starting data sync...");

    for (const collectionName of this.config.collections) {
      try {
        const documents = await this.getAllDocuments(collectionName);
        console.log(
          `Synced ${documents.length} documents from ${collectionName}`
        );
      } catch (error) {
        console.error(`Failed to sync ${collectionName}:`, error);
      }
    }

    console.log("Firebase data sync completed");
  }

  startAutoSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
    }

    this.syncIntervalId = setInterval(() => {
      // Check if end date has passed
      if (this.config.endDate) {
        const endDate = new Date(this.config.endDate);
        const now = new Date();
        if (now > endDate) {
          console.log("Auto-sync end date reached, disabling Service");
          this.disableService();
          return;
        }
      }

      this.syncData();
    }, this.config.syncInterval * 60 * 1000); // Convert minutes to milliseconds

    const endDateMsg = this.config.endDate
      ? ` (until ${this.config.endDate})`
      : "";
    console.log(
      `Auto-sync started with interval: ${this.config.syncInterval} minutes${endDateMsg}`
    );
  }

  stopAutoSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
      console.log("Auto-sync stopped");
    }
  }

  async createSystemStatusDocument() {
    const statusData = {
      systemName: "Restaurant POS System",
      status: "active",
      lastHeartbeat: Timestamp.now(),
      version: "1.0.0",
      features: {
        orderManagement: true,
        menuManagement: true,
        billingSystem: true,
        reportGeneration: true,
      },
      configuration: this.config,
    };

    return await this.createDocument("system_status", statusData);
  }

  async updateSystemHeartbeat() {
    try {
      const statusDocs = await getDocs(
        query(
          collection(db, "system_status"),
          where("systemName", "==", "Restaurant POS System")
        )
      );

      if (!statusDocs.empty) {
        const statusDoc = statusDocs.docs[0];
        return await this.updateDocument("system_status", statusDoc.id, {
          lastHeartbeat: Timestamp.now(),
          status: "active",
        });
      } else {
        // Create new status document if none exists
        const docId = await this.createSystemStatusDocument();
        return docId !== null;
      }
    } catch (error) {
      console.error("Error updating system heartbeat:", error);
      return false;
    }
  }
}

// Export a singleton instance
export const firebaseDocumentService = new FirebaseDocumentService({
  enabled: true, // Enabled for restaurant operations
  autoSync: true,
  syncInterval: 30, // 30 minutes default
  collections: [
    "orders",
    "menuItems",
    "users",
    "invoices",
    "categories",
    "settings",
    "notifications",
  ],
  endDate: undefined,
});
