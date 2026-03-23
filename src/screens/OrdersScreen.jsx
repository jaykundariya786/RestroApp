import React, { useState, useEffect } from "react";
import { useRoute } from "@react-navigation/native";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFirestoreCollection, updateDocument } from "../hooks/useFirestore";
import { useAuth } from "../hooks/useAuth";
import { where, orderBy } from "firebase/firestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  ShoppingBag,
  Clock,
  ChefHat,
  CheckCircle,
  Truck,
  IndianRupee,
} from "lucide-react-native";

const NAVY = "#011739";

const STATUS_CONFIG = {
  pending: { label: "Pending", bg: "#FEF3C7", text: "#92400E", icon: Clock },
  submitted: {
    label: "Submitted",
    bg: "#DBEAFE",
    text: "#1D4ED8",
    icon: ShoppingBag,
  },
  preparing: {
    label: "Preparing",
    bg: "#FFF7ED",
    text: "#C2410C",
    icon: ChefHat,
  },
  ready: { label: "Ready", bg: "#DCFCE7", text: "#166534", icon: CheckCircle },
  served: { label: "Served", bg: "#EDE9FE", text: "#6D28D9", icon: Truck },
  completed: {
    label: "Completed",
    bg: "#F1F5F9",
    text: "#475569",
    icon: CheckCircle,
  },
};

const FILTERS = ["All", "Active", "Completed"];

export const OrdersScreen = () => {
  const { user } = useAuth();
  const route = useRoute();
  const initialFilter = route.params?.filter || "All";
  const [activeFilter, setActiveFilter] = useState(initialFilter);

  useEffect(() => {
    if (route.params?.filter) {
      setActiveFilter(route.params.filter);
    }
  }, [route.params?.filter]);

  const baseQuery = [orderBy("createdAt", "desc")];
  const { data: orders = [], loading } = useFirestoreCollection(
    "orders",
    baseQuery,
  );

  const filteredOrders = orders.filter((o) => {
    if (activeFilter === "Active") return !["completed"].includes(o.status);
    if (activeFilter === "Completed") return o.status === "completed";
    return true;
  });

  const handleStatusUpdate = async (orderId, newStatus) => {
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
    else if (newStatus === "completed") {
      updateData.completedAt = new Date().toISOString();
      updateData.paymentStatus = "paid";
    }
    await updateDocument("orders", orderId, updateData);
  };

  const getNextAction = (status) => {
    switch (status) {
      case "submitted":
        return {
          label: "Start Preparing",
          next: "preparing",
          color: "#2563EB",
        };
      case "preparing":
        return { label: "Mark Ready", next: "ready", color: "#16A34A" };
      case "ready":
        return { label: "Mark Served", next: "served", color: "#7C3AED" };
      case "served":
        return { label: "Invoice", next: "completed", color: "#64748B" };
      default:
        return null;
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: "#FDF2F8" }]}>
      <ScreenHeader
        variant="secondary"
        title="Orders"
        subtitle="Manage orders"
      />
      <View style={{ flex: 1, backgroundColor: "#F8FAFC" }}>
        {/* Filters */}
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterChip,
                activeFilter === f && styles.filterChipActive,
              ]}
              onPress={() => setActiveFilter(f)}
            >
              <Text
                style={[
                  styles.filterText,
                  activeFilter === f && styles.filterTextActive,
                ]}
              >
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator
            style={{ marginTop: 40 }}
            color={NAVY}
            size="large"
          />
        ) : (
          <FlatList
            data={filteredOrders}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <ShoppingBag size={48} color="#CBD5E1" />
                <Text style={styles.emptyText}>No orders found</Text>
              </View>
            }
            renderItem={({ item }) => {
              const sc = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
              const StatusIcon = sc.icon;
              const action = getNextAction(item.status);
              return (
                <View style={styles.card}>
                  {/* Order header */}
                  <View style={styles.cardHeader}>
                    <View>
                      <Text style={styles.orderNum}>
                        {item.orderNumber || `#${item.id.slice(-5)}`}
                      </Text>
                      <Text style={styles.tableNum}>
                        {item.tableNumber
                          ? `Table ${item.tableNumber}`
                          : "Takeaway"}
                      </Text>
                    </View>
                    <View style={styles.cardRight}>
                      <View
                        style={[styles.statusBadge, { backgroundColor: sc.bg }]}
                      >
                        <StatusIcon size={12} color={sc.text} />
                        <Text style={[styles.statusText, { color: sc.text }]}>
                          {sc.label}
                        </Text>
                      </View>
                      <View style={styles.priceRow}>
                        <IndianRupee size={13} color="#16A34A" />
                        <Text style={styles.totalText}>
                          {(item.total || 0).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Order items */}
                  <View style={styles.itemsList}>
                    {(item.items || []).slice(0, 3).map((oi, i) => (
                      <View key={i} style={styles.orderItemRow}>
                        <Text style={styles.qtyBadge}>{oi.quantity}x</Text>
                        <Text style={styles.itemName} numberOfLines={1}>
                          {oi.name}
                        </Text>
                        <Text style={styles.itemPrice}>
                          ₹{(oi.price * oi.quantity).toFixed(0)}
                        </Text>
                      </View>
                    ))}
                    {(item.items || []).length > 3 && (
                      <Text style={styles.moreText}>
                        +{(item.items || []).length - 3} more items
                      </Text>
                    )}
                  </View>

                  {/* Action button */}
                  {action && (
                    <TouchableOpacity
                      style={[
                        styles.actionBtn,
                        { backgroundColor: action.color },
                      ]}
                      onPress={() => handleStatusUpdate(item.id, action.next)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.actionText}>{action.label}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  header: {
    backgroundColor: NAVY,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 20, fontWeight: "800", color: "#fff" },
  headerSub: { fontSize: 12, color: "rgba(255,255,255,0.65)", marginTop: 2 },
  headerBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  headerBadgeText: { fontSize: 12, fontWeight: "700", color: "#fff" },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  filterChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  filterText: { fontSize: 13, fontWeight: "600", color: "#64748B" },
  filterTextActive: { color: "#fff" },
  list: { paddingHorizontal: 16, paddingBottom: 120 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  orderNum: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  tableNum: { fontSize: 12, color: "#64748B", marginTop: 3 },
  cardRight: { alignItems: "flex-end", gap: 6 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: { fontSize: 11, fontWeight: "700" },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  totalText: { fontSize: 15, fontWeight: "800", color: "#16A34A" },
  itemsList: {
    backgroundColor: "#F8FAFC",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
    gap: 6,
  },
  orderItemRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBadge: {
    fontSize: 11,
    fontWeight: "700",
    color: "#fff",
    backgroundColor: NAVY,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 26,
    textAlign: "center",
  },
  itemName: { flex: 1, fontSize: 13, fontWeight: "500", color: "#374151" },
  itemPrice: { fontSize: 12, fontWeight: "700", color: "#374151" },
  moreText: {
    fontSize: 11,
    color: "#94A3B8",
    fontStyle: "italic",
    marginTop: 2,
  },
  actionBtn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  actionText: { fontSize: 14, fontWeight: "700", color: "#fff" },
  empty: { alignItems: "center", paddingTop: 80 },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#94A3B8",
    marginTop: 16,
  },
});
