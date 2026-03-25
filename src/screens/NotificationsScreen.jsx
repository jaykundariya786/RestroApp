import { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from "react-native";
import {
  Bell,
  CheckCircle,
  ShoppingBag,
  AlertTriangle,
  Trash2,
} from "lucide-react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { NotificationService } from "../lib/notificationService";
import { orderBy } from "firebase/firestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { Theme, Colors } from "../theme";

const NAVY = Colors.primary;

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
        ? Colors.error
        : priority === "high"
          ? Colors.warning
          : Colors.info;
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
          <Trash2 size={14} color={Colors.error} />
          <Text style={[styles.actionBtnText, { color: Colors.error }]}>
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
              <Bell size={48} color={Colors.text.muted} />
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
    backgroundColor: Colors.background,
  },
  headerActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.surfaceAlt,
  },
  actionBtnText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.primary,
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  notificationItem: {
    flexDirection: "row",
    padding: 16,
    borderRadius: Theme.borderRadius.xl,
    backgroundColor: Colors.surface,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Theme.shadows.sm,
  },
  unreadItem: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  notifIconContainer: {
    width: 44,
    height: 44,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.divider,
    marginRight: 12,
  },
  unreadDot: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.surface,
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
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
    flex: 1,
    marginRight: 8,
  },
  notifTime: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  notifMessage: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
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
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyText: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  emptySub: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 8,
    textAlign: "center",
  },
});

export default NotificationsScreen;
