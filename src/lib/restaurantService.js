import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";
import { NotificationService } from "./notificationService";

export class RestaurantService {
  // Order Management
  static async createOrder(order) {
    const orderData = {
      ...order,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, "orders"), orderData);
    
    // Create notification for new order
    try {
      await NotificationService.createOrderNotification({
        id: docRef.id,
        ...orderData
      });
    } catch (e) {
      console.error("Notification creation failed:", e);
    }

    return docRef.id;
  }

  static async updateOrderStatus(orderId, status, updatedBy) {
    const orderRef = doc(db, "orders", orderId);
    await updateDoc(orderRef, {
      status,
      updatedAt: serverTimestamp(),
      ...(updatedBy && { updatedBy }),
    });
  }

  static async updateOrderItems(orderId, items) {
    const orderRef = doc(db, "orders", orderId);
    const subtotal = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const tax = subtotal * 0.08; // 8% tax rate
    const total = subtotal + tax;

    await updateDoc(orderRef, {
      items,
      subtotal,
      tax,
      total,
      updatedAt: serverTimestamp(),
    });
  }

  static subscribeToOrders(callback, filters) {
    let q = query(collection(db, "orders"), orderBy("createdAt", "desc"));

    if (filters?.status) {
      q = query(q, where("status", "==", filters.status));
    }

    if (filters?.tableNumber) {
      q = query(q, where("tableNumber", "==", filters.tableNumber));
    }

    return onSnapshot(q, (snapshot) => {
      const orders = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt:
          doc.data().createdAt instanceof Timestamp
            ? doc.data().createdAt.toDate().toISOString()
            : doc.data().createdAt,
        updatedAt:
          doc.data().updatedAt instanceof Timestamp
            ? doc.data().updatedAt.toDate().toISOString()
            : doc.data().updatedAt,
      }));

      callback(orders);
    });
  }

  // Menu Management
  static async addMenuItem(item) {
    const menuData = {
      ...item,
      createdAt: serverTimestamp(),
      available: true,
    };

    const docRef = await addDoc(collection(db, "menuItems"), menuData);
    return docRef.id;
  }

  static async updateMenuItem(itemId, updates) {
    const itemRef = doc(db, "menuItems", itemId);
    await updateDoc(itemRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  }

  static async deleteMenuItem(itemId) {
    await deleteDoc(doc(db, "menuItems", itemId));
  }

  static subscribeToMenuItems(callback) {
    const q = query(
      collection(db, "menuItems"),
      orderBy("category"),
      orderBy("name")
    );

    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        createdAt:
          doc.data().createdAt instanceof Timestamp
            ? doc.data().createdAt.toDate().toISOString()
            : doc.data().createdAt,
      }));

      callback(items);
    });
  }

  // Billing & Invoice Management
  static async createInvoice(invoice) {
    const invoiceData = {
      ...invoice,
      generatedAt: serverTimestamp(),
      invoiceNumber: `INV-${Date.now()}`,
    };

    const docRef = await addDoc(collection(db, "invoices"), invoiceData);

    // Update order payment status
    if (invoice.orderId) {
      await this.updateOrderStatus(invoice.orderId, "completed");
      const orderRef = doc(db, "orders", invoice.orderId);
      await updateDoc(orderRef, {
        paymentStatus: "paid",
        paidAt: serverTimestamp(),
      });
    }

    return docRef.id;
  }

  static subscribeToInvoices(callback, dateRange) {
    let q = query(collection(db, "invoices"), orderBy("generatedAt", "desc"));

    if (dateRange) {
      q = query(
        q,
        where("generatedAt", ">=", Timestamp.fromDate(dateRange.start)),
        where("generatedAt", "<=", Timestamp.fromDate(dateRange.end))
      );
    }

    return onSnapshot(q, (snapshot) => {
      const invoices = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
        generatedAt:
          doc.data().generatedAt instanceof Timestamp
            ? doc.data().generatedAt.toDate().toISOString()
            : doc.data().generatedAt,
      }));

      callback(invoices);
    });
  }

  // Table Management
  static async getAvailableTables() {
    const ordersQuery = query(
      collection(db, "orders"),
      where("status", "in", ["pending", "preparing", "ready", "served"])
    );

    const snapshot = await getDocs(ordersQuery);
    const occupiedTables = new Set(
      snapshot.docs.map((doc) => doc.data().tableNumber)
    );

    // Generate table numbers 1-20, filter out occupied ones
    const allTables = Array.from({ length: 20 }, (_, i) => (i + 1).toString());
    return allTables.filter((table) => !occupiedTables.has(table));
  }

  static async getTableStatus() {
    const ordersQuery = query(
      collection(db, "orders"),
      where("status", "in", ["pending", "preparing", "ready", "served"])
    );

    const snapshot = await getDocs(ordersQuery);
    const tableOrders = new Map();

    snapshot.docs.forEach((doc) => {
      const order = doc.data();
      tableOrders.set(order.tableNumber, {
        orderId: doc.id,
        status: order.status,
      });
    });

    // Generate table status for tables 1-20
    return Array.from({ length: 20 }, (_, i) => {
      const tableNumber = (i + 1).toString();
      const orderInfo = tableOrders.get(tableNumber);

      if (orderInfo) {
        return {
          tableNumber,
          status: orderInfo.status === "served" ? "needs_cleaning" : "occupied",
          orderId: orderInfo.orderId,
        };
      }

      return { tableNumber, status: "available" };
    });
  }

  // Settings Management
  static async updateSettings(settings) {
    const settingsRef = doc(db, "settings", "restaurant");
    await updateDoc(settingsRef, {
      ...settings,
      updatedAt: serverTimestamp(),
    });
  }

  static subscribeToSettings(callback) {
    const settingsRef = doc(db, "settings", "restaurant");

    return onSnapshot(settingsRef, (doc) => {
      if (doc.exists()) {
        callback(doc.data());
      } else {
        // Create default settings if they don't exist
        const defaultSettings = {
          taxRate: 0.08,
          serviceCharge: 0,
          restaurantName: "Restaurant POS",
          address: "",
          currency: "INR",
          createdAt: serverTimestamp(),
        };
        updateDoc(settingsRef, defaultSettings);
        callback(defaultSettings);
      }
    });
  }

  // Analytics & Reports
  static async getDailySales(date) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const invoicesQuery = query(
      collection(db, "invoices"),
      where("generatedAt", ">=", Timestamp.fromDate(startOfDay)),
      where("generatedAt", "<=", Timestamp.fromDate(endOfDay))
    );

    const snapshot = await getDocs(invoicesQuery);
    const invoices = snapshot.docs.map((doc) => doc.data());

    const totalSales = invoices.reduce(
      (sum, invoice) => sum + invoice.total,
      0
    );
    const totalOrders = invoices.length;

    // Calculate top items
    const itemCounts = {};
    invoices.forEach((invoice) => {
      invoice.items?.forEach((item) => {
        itemCounts[item.name] = (itemCounts[item.name] || 0) + item.quantity;
      });
    });

    const topItems = Object.entries(itemCounts)
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return { totalSales, totalOrders, topItems };
  }
}
