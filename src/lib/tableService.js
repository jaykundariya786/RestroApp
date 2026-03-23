import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export class TableService {
  // Subscribe to all tables with real-time updates
  static subscribeToTables(callback) {
    const q = query(collection(db, "tables"), orderBy("number", "asc"));

    return onSnapshot(q, (snapshot) => {
      const tables = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        lastUpdated:
          doc.data().lastUpdated instanceof Timestamp
            ? doc.data().lastUpdated.toDate().toISOString()
            : doc.data().lastUpdated,
        createdAt:
          doc.data().createdAt instanceof Timestamp
            ? doc.data().createdAt.toDate().toISOString()
            : doc.data().createdAt,
      }));

      callback(tables);
    });
  }

  // Add a new table
  static async addTable(tableData) {
    try {
      // Check if table number already exists
      const existingTableQuery = query(
        collection(db, "tables"),
        where("number", "==", tableData.number)
      );
      const existingTables = await getDocs(existingTableQuery);

      if (!existingTables.empty) {
        throw new Error("Table number already exists");
      }

      const docRef = await addDoc(collection(db, "tables"), {
        ...tableData,
        status: "available",
        lastUpdated: serverTimestamp(),
        createdAt: serverTimestamp(),
      });

      return docRef.id;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Update table details
  static async updateTable(tableId, updates) {
    try {
      // If updating table number, check for conflicts
      if (updates.number) {
        const existingTableQuery = query(
          collection(db, "tables"),
          where("number", "==", updates.number)
        );
        const existingTables = await getDocs(existingTableQuery);

        // Check if any existing table has this number (excluding current table)
        const conflictTable = existingTables.docs.find(
          (doc) => doc.id !== tableId
        );
        if (conflictTable) {
          throw new Error("Table number already exists");
        }
      }

      const tableRef = doc(db, "tables", tableId);
      await updateDoc(tableRef, {
        ...updates,
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Update table status
  static async updateTableStatus(
    tableId,
    status,
    additionalData
  ) {
    try {
      const tableRef = doc(db, "tables", tableId);
      await updateDoc(tableRef, {
        status,
        ...additionalData,
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Delete a table
  static async deleteTable(tableId) {
    try {
      await deleteDoc(doc(db, "tables", tableId));
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Get available tables
  static async getAvailableTables() {
    try {
      const q = query(
        collection(db, "tables"),
        where("status", "==", "available"),
        orderBy("number", "asc")
      );

      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        lastUpdated:
          doc.data().lastUpdated instanceof Timestamp
            ? doc.data().lastUpdated.toDate().toISOString()
            : doc.data().lastUpdated,
      }));
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Get table statistics
  static async getTableStats() {
    try {
      const snapshot = await getDocs(collection(db, "tables"));
      const tables = snapshot.docs.map((doc) => doc.data());

      const stats = {
        total: tables.length,
        available: tables.filter((t) => t.status === "available").length,
        occupied: tables.filter((t) =>
          ["occupied", "ordering", "eating", "billing"].includes(t.status)
        ).length,
        cleaning: tables.filter((t) => t.status === "cleaning").length,
        outOfService: 0, // Add if you have this status
      };

      return stats;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Assign table to order
  static async assignTableToOrder(
    tableId,
    orderId,
    waiterId
  ) {
    try {
      const tableRef = doc(db, "tables", tableId);
      await updateDoc(tableRef, {
        status: "occupied",
        currentOrderId: orderId,
        assignedTo: waiterId || null,
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Clear table (when order is completed)
  static async clearTable(tableId) {
    try {
      const tableRef = doc(db, "tables", tableId);
      await updateDoc(tableRef, {
        status: "cleaning",
        currentOrderId: null,
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Mark table as available after cleaning
  static async markTableAvailable(tableId) {
    try {
      const tableRef = doc(db, "tables", tableId);
      await updateDoc(tableRef, {
        status: "available",
        assignedTo: null,
        currentOrderId: null,
        lastUpdated: serverTimestamp(),
      });
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Bulk update tables (for initialization)
  static async initializeTables(tableCount = 20) {
    try {
      // Check if tables already exist
      const existingTables = await getDocs(collection(db, "tables"));
      if (existingTables.size > 0) {
        throw new Error("Tables already exist");
      }

      const batch = [];
      for (let i = 1; i <= tableCount; i++) {
        batch.push(
          this.addTable({
            number: i,
            size: i <= 8 ? 2 : i <= 16 ? 4 : 6,
            status: "available",
            location: i <= 10 ? "Main Hall" : "Terrace",
            notes: "",
          })
        );
      }

      await Promise.all(batch);
    } catch (error) {
      throw new Error(error.message);
    }
  }

  // Generate QR code URL for table
  static generateQRUrl(tableNumber, baseUrl) {
    const base = baseUrl || window.location.origin;
    return `${base}/customer-order?table=${tableNumber}`;
  }

  // Get table by number
  static async getTableByNumber(tableNumber) {
    try {
      const q = query(
        collection(db, "tables"),
        where("number", "==", tableNumber)
      );

      const snapshot = await getDocs(q);
      if (snapshot.empty) return null;

      const doc = snapshot.docs[0];
      return {
        id: doc.id,
        ...doc.data(),
        lastUpdated:
          doc.data().lastUpdated instanceof Timestamp
            ? doc.data().lastUpdated.toDate().toISOString()
            : doc.data().lastUpdated,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
}
