import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebase";

export class OrderValidationService {
  /**
   * Check if a table has an existing active order
   */
  static async hasActiveOrder(tableNumber) {
    try {
      const ordersQuery = query(
        collection(db, "orders"),
        where("tableNumber", "==", tableNumber),
        where("status", "in", [
          "pending",
          "submitted",
          "preparing",
          "ready",
          "served",
        ])
      );

      const snapshot = await getDocs(ordersQuery);

      if (!snapshot.empty) {
        const orderDoc = snapshot.docs[0]; // Get the first active order
        return {
          id: orderDoc.id,
          ...orderDoc.data(),
          createdAt:
            orderDoc.data().createdAt?.toDate?.()?.toISOString() ||
            orderDoc.data().createdAt,
          updatedAt:
            orderDoc.data().updatedAt?.toDate?.()?.toISOString() ||
            orderDoc.data().updatedAt,
        };
      }

      return null;
    } catch (error) {
      console.error("Error checking for active orders:", error);
      return null;
    }
  }

  /**
   * Get all available tables (tables without active orders)
   */
  static async getAvailableTables(totalTables = 20) {
    try {
      const ordersQuery = query(
        collection(db, "orders"),
        where("status", "in", [
          "pending",
          "submitted",
          "preparing",
          "ready",
          "served",
        ])
      );

      const snapshot = await getDocs(ordersQuery);
      const occupiedTables = new Set();

      snapshot.docs.forEach((doc) => {
        const tableNumber = doc.data().tableNumber;
        if (tableNumber && tableNumber !== "takeaway") {
          occupiedTables.add(tableNumber);
        }
      });

      // Generate list of available tables
      const allTables = Array.from({ length: totalTables }, (_, i) =>
        (i + 1).toString()
      );
      return allTables.filter((table) => !occupiedTables.has(table));
    } catch (error) {
      console.error("Error getting available tables:", error);
      return [];
    }
  }

  /**
   * Validate if an order can be created for a table
   */
  static async canCreateOrderForTable(
    tableNumber
  ) {
    if (tableNumber === "takeaway") {
      return { canCreate: true, message: "Takeaway orders are always allowed" };
    }

    try {
      const existingOrder = await this.hasActiveOrder(tableNumber);

      if (existingOrder) {
        console.log(
          "Found existing order for table:",
          tableNumber,
          existingOrder
        );
        return {
          canCreate: false,
          message: `Table ${tableNumber} already has an active order (${existingOrder.orderNumber})`,
          existingOrder,
        };
      }

      console.log("Table is available:", tableNumber);
      return { canCreate: true, message: "Table is available for new order" };
    } catch (error) {
      console.error("Error validating table:", error);
      // Allow order creation if validation fails
      return {
        canCreate: true,
        message: "Validation failed, allowing order creation",
      };
    }
  }
}
