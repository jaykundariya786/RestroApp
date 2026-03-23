import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
} from "react-native";
import {
  Bell,
  CheckCircle,
  ShoppingBag,
  AlertTriangle,
  Trash2,
  Clock,
} from "lucide-react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { NotificationService } from "../lib/notificationService";
import { orderBy } from "firebase/firestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";

const NAVY = "#011739";

const NotificationsScreen = () => {
  const { data: notifications = [], loading } = useFirestoreCollection(
    "notifications",
    [orderBy("createdAt", "desc")],
  );

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    // Cleanup old notifications (48h rule) when screen is visited
    if (notifications.length > 0) {
      NotificationService.cleanupOldNotifications(notifications);
    }
  }, [notifications.length]);

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString();
  };

  const getIcon = (type, priority) => {
    const color =
      priority === "critical"
        ? "#EF4444"
        : priority === "high"
          ? "#F97316"
          : "#3B82F6";
    switch (type) {
      case "new_order":
        return <ShoppingBag size={18} color={color} />;
      case "low_stock":
        return <AlertTriangle size={18} color={color} />;
      default:
        return <Bell size={18} color={color} />;
    }
  };

  const renderNotification = ({ item }) => (
    <TouchableOpacity
      style={[styles.notificationItem, !item.read && styles.unreadItem]}
      onPress={() => NotificationService.markAsRead(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.notifIconContainer}>
        {getIcon(item.type, item.priority)}
        {!item.read && <View style={styles.unreadDot} />}
      </View>
      <View style={styles.notifContent}>
        <View style={styles.notifHeader}>
          <Text style={styles.notifTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.notifTime}>{formatTime(item.createdAt)}</Text>
        </View>
        <Text style={styles.notifMessage} numberOfLines={2}>
          {item.message}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Notifications"
        subtitle={`${unreadCount} unread messages`}
        variant="secondary"
        showBack={true}
      />

      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => NotificationService.markAllAsRead(notifications)}
        >
          <CheckCircle size={14} color={NAVY} />
          <Text style={styles.actionBtnText}>Read All</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => NotificationService.clearAll(notifications)}
        >
          <Trash2 size={14} color="#EF4444" />
          <Text style={[styles.actionBtnText, { color: "#EF4444" }]}>
            Clear All
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        renderItem={renderNotification}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIconContainer}>
              <Bell size={48} color="#CBD5E1" />
            </View>
            <Text style={styles.emptyText}>All caught up!</Text>
            <Text style={styles.emptySub}>
              No new notifications to show at the moment
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  headerActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: NAVY,
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  notificationItem: {
    flexDirection: "row",
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#fff",
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  unreadItem: {
    backgroundColor: "#fff",
    borderColor: "#E2E8F0",
    borderLeftWidth: 4,
    borderLeftColor: NAVY,
  },
  notifIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    marginRight: 12,
  },
  unreadDot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: NAVY,
    borderWidth: 2,
    borderColor: "#fff",
  },
  notifContent: {
    flex: 1,
  },
  notifHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
    flex: 1,
    marginRight: 8,
  },
  notifTime: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
  },
  notifMessage: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  emptySub: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 8,
    textAlign: "center",
  },
});

export default NotificationsScreen;
