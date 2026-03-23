import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFirestoreCollection, updateDocument } from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  ChefHat,
  Clock,
  CheckCircle,
  Users,
  Utensils,
  ChevronRight,
} from "lucide-react-native";
import { orderBy } from "firebase/firestore";

const { width } = Dimensions.get("window");
const NAVY = "#011739";

export const KitchenDisplayScreen = () => {
  const [currentTime, setCurrentTime] = useState(Date.now());
  const { data: allOrders = [], loading } = useFirestoreCollection("orders", [
    orderBy("createdAt", "asc"),
  ]);

  // Update timer every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const kitchenOrders = allOrders.filter((order) =>
    ["submitted", "preparing", "ready"].includes(order.status),
  );

  const formatElapsedTime = (createdAt) => {
    const created = new Date(createdAt).getTime();
    const elapsed = Math.floor((currentTime - created) / 60000);
    if (elapsed < 60) return `${elapsed}m`;
    return `${Math.floor(elapsed / 60)}h ${elapsed % 60}m`;
  };

  const handleStatusUpdate = async (orderId, newStatus) => {
    try {
      const updateData = {
        status: newStatus,
        updatedAt: new Date().toISOString(),
      };

      if (newStatus === "preparing")
        updateData.startedPreparingAt = new Date().toISOString();
      else if (newStatus === "ready")
        updateData.readyAt = new Date().toISOString();
      else if (newStatus === "served")
        updateData.servedAt = new Date().toISOString();

      await updateDocument("orders", orderId, updateData);
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case "submitted":
        return { label: "New", color: "#3B82F6", bg: "#EFF6FF", btn: "Start" };
      case "preparing":
        return {
          label: "Preparing",
          color: "#F59E0B",
          bg: "#FFFBEB",
          btn: "Ready",
        };
      case "ready":
        return {
          label: "Ready",
          color: "#10B981",
          bg: "#ECFDF5",
          btn: "Serve",
        };
      default:
        return { label: status, color: "#64748B", bg: "#F1F5F9", btn: "Done" };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScreenHeader
        title="Kitchen Display"
        subtitle={`${kitchenOrders.length} active orders`}
        icon={ChefHat}
      />
      {loading ? (
        <ActivityIndicator
          style={{ marginTop: 40 }}
          color={NAVY}
          size="large"
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.orderGrid}>
            {kitchenOrders.map((order) => {
              const config = getStatusConfig(order.status);
              const isUrgent =
                Date.now() - new Date(order.createdAt).getTime() > 15 * 60000;

              return (
                <View
                  key={order.id}
                  style={[styles.orderCard, isUrgent && styles.urgentCard]}
                >
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.orderNum}>#{order.orderNumber}</Text>
                      <Text style={styles.tableNum}>
                        {order.tableNumber === "takeaway"
                          ? "Takeaway"
                          : `Table ${order.tableNumber}`}
                      </Text>
                    </View>
                    <View style={styles.timeBox}>
                      <Clock
                        size={12}
                        color={isUrgent ? "#EF4444" : "#64748B"}
                      />
                      <Text
                        style={[styles.timeText, isUrgent && styles.urgentText]}
                      >
                        {formatElapsedTime(order.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemsList}>
                    {order.items.map((item, idx) => (
                      <View key={idx} style={styles.itemRow}>
                        <View style={styles.qtyBox}>
                          <Text style={styles.qtyText}>{item.quantity}</Text>
                        </View>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                      </View>
                    ))}
                  </View>

                  <View style={styles.cardFooter}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: config.bg },
                      ]}
                    >
                      <Text
                        style={[styles.statusText, { color: config.color }]}
                      >
                        {config.label}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        { backgroundColor: config.color },
                      ]}
                      onPress={() => {
                        const nextStatus = {
                          submitted: "preparing",
                          preparing: "ready",
                          ready: "completed",
                        };
                        handleStatusUpdate(
                          order.id,
                          nextStatus[order.status] || "completed",
                        );
                      }}
                    >
                      <Text style={styles.actionBtnText}>{config.btn}</Text>
                      <ChevronRight size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
          {kitchenOrders.length === 0 && (
            <View style={styles.empty}>
              <Utensils size={64} color="#CBD5E1" />
              <Text style={styles.emptyText}>Kitchen is Clear!</Text>
              <Text style={styles.emptySubtext}>Waiting for new orders...</Text>
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 100 },
  orderGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  orderCard: {
    width: (width - 44) / 2,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
  },
  urgentCard: { borderColor: "#FECACA", backgroundColor: "#FFF5F5" },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  orderNum: { fontSize: 16, fontWeight: "800", color: NAVY },
  tableNum: { fontSize: 12, color: "#64748B", fontWeight: "600", marginTop: 2 },
  timeBox: { flexDirection: "row", alignItems: "center", gap: 4 },
  timeText: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  urgentText: { color: "#EF4444" },
  itemsList: { marginBottom: 16, minHeight: 60 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 8,
  },
  qtyBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontSize: 12, fontWeight: "800", color: NAVY },
  itemName: { fontSize: 13, fontWeight: "600", color: "#334155", flex: 1 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  actionBtnText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: "800",
    color: "#64748B",
    marginTop: 20,
  },
  emptySubtext: { fontSize: 14, color: "#94A3B8", marginTop: 8 },
});
