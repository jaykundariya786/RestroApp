import {
  addDocument,
  updateDocument,
  deleteDocument,
} from "../hooks/useFirestore";

export class NotificationService {
  static async createLowStockNotification(item) {
    const notification = {
      type: "low_stock",
      title: "Low Stock Alert",
      message: `${item.name} is running low (${item.currentStock} ${item.unit} remaining)`,
      itemId: item.id,
      itemName: item.name,
      imageUrl: item.imageUrl || "",
      priority: item.currentStock <= item.minimumStock / 2 ? "critical" : "high",
      read: false,
    };

    try {
      await addDocument("notifications", notification);
    } catch (error) {
      console.error("Failed to create low stock notification:", error);
    }
  }

  static async createExpiredNotification(item) {
    if (!item.expiryDate) return;

    const notification = {
      type: "expired",
      title: "Item Expired",
      message: `${item.name} has expired (expired on ${new Date(
        item.expiryDate
      ).toLocaleDateString()})`,
      itemId: item.id,
      itemName: item.name,
      imageUrl: item.imageUrl || "",
      priority: "critical",
      read: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await addDocument("notifications", notification);
    } catch (error) {
      console.error("Failed to create expired notification:", error);
    }
  }

  static async createExpiringSoonNotification(item, daysLeft) {
    if (!item.expiryDate) return;

    const notification = {
      type: "expired",
      title: "Item Expiring Soon",
      message: `${item.name} will expire in ${daysLeft} day${
        daysLeft === 1 ? "" : "s"
      } (${new Date(item.expiryDate).toLocaleDateString()})`,
      itemId: item.id,
      itemName: item.name,
      imageUrl: item.imageUrl || "",
      priority: daysLeft <= 3 ? "high" : "medium",
      read: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await addDocument("notifications", notification);
    } catch (error) {
      console.error("Failed to create expiring soon notification:", error);
    }
  }

  static async createOrderNotification(order) {
    const itemsCount = order.items?.length || 0;
    const itemsList =
      order.items
        ?.slice(0, 3)
        .map((item) => item.name)
        .join(", ") || "";
    const moreItemsText =
      itemsCount > 3 ? ` and ${itemsCount - 3} more items` : "";

    const tableText =
      order.tableNumber === "takeaway" || !order.tableNumber
        ? "Takeaway order"
        : `Table ${order.tableNumber}`;

    const notification = {
      type: "new_order",
      title: "New Order Received",
      message: `${tableText} - ${itemsList}${moreItemsText} (₹${
        order.total?.toFixed(2) || "0.00"
      })`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      tableNumber: order.tableNumber,
      priority: "high",
      read: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await addDocument("notifications", notification);
    } catch (error) {
      console.error("Failed to create order notification:", error);
    }
  }

  static async markAsRead(notificationId) {
    try {
      await updateDocument("notifications", notificationId, {
        read: true,
      });
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  }

  static async markAllAsRead(notifications) {
    const unread = notifications.filter((n) => !n.read);
    try {
      await Promise.all(
        unread.map((n) =>
          updateDocument("notifications", n.id, {
            read: true,
          })
        )
      );
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  }

  static async clearAll(notifications) {
    try {
      await Promise.all(
        notifications.map((n) => deleteDocument("notifications", n.id))
      );
    } catch (error) {
      console.error("Failed to clear notifications:", error);
    }
  }

  static async deleteNotification(notificationId) {
    try {
      await deleteDocument("notifications", notificationId);
    } catch (error) {
      console.error("Failed to delete notification:", error);
    }
  }

  static async cleanupOldNotifications(notifications) {
    const fortyEightHoursAgo = Date.now() - 48 * 60 * 60 * 1000;

    const oldNotifications = notifications.filter((notification) => {
      const createdAt = notification.createdAt || Date.now();
      const notificationTime = new Date(createdAt).getTime();
      return notificationTime < fortyEightHoursAgo;
    });

    if (oldNotifications.length === 0) {
      console.log("No old notifications to clean up");
      return;
    }

    try {
      console.log(`Cleaning up ${oldNotifications.length} notifications older than 48 hours`);
      await Promise.all(
        oldNotifications.map((notification) =>
          deleteDocument("notifications", notification.id)
        )
      );
      console.log("Old notifications cleaned up successfully");
    } catch (error) {
      console.error("Failed to cleanup old notifications:", error);
    }
  }

  static checkInventoryAlerts(
    items,
    existingNotifications
  ) {
    items.forEach((item) => {
      // Check for low stock
      if (item.currentStock <= item.minimumStock) {
        const hasRecentLowStockNotification = existingNotifications.some(
          (n) =>
            n.type === "low_stock" &&
            n.itemId === item.id &&
            new Date(n.createdAt || Date.now()).getTime() > Date.now() - 24 * 60 * 60 * 1000
        );

        if (!hasRecentLowStockNotification) {
          this.createLowStockNotification(item);
        }
      }

      // Check for expiry
      if (item.expiryDate) {
        const today = new Date();
        const expiryDate = new Date(item.expiryDate);
        const daysUntilExpiry = Math.ceil(
          (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        );

        const hasRecentExpiryNotification = existingNotifications.some(
          (n) =>
            n.type === "expired" &&
            n.itemId === item.id &&
            new Date(n.createdAt || Date.now()).getTime() > Date.now() - 24 * 60 * 60 * 1000
        );

        if (!hasRecentExpiryNotification) {
          if (daysUntilExpiry < 0) {
            this.createExpiredNotification(item);
          } else if (daysUntilExpiry <= 7) {
            this.createExpiringSoonNotification(item, daysUntilExpiry);
          }
        }
      }
    });
  }
}
