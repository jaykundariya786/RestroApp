import { useState, useEffect } from "react";
import { useRoute } from "@react-navigation/native";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Alert,
} from "react-native";
import { useFirestoreCollection, updateDocument } from "../hooks/useFirestore";
import { where, orderBy } from "firebase/firestore";
import { useAuth } from "../hooks/useAuth";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { GridSkeleton } from "../components/ui/LayoutSkeletons";
import {
  Truck,
  Clock,
  ShoppingBag,
  ChefHat,
  CheckCircle,
  X,
  AlertCircle,
} from "lucide-react-native";

import { Theme, Colors } from "../theme";

const NAVY = Colors.primary;

const STATUS_CONFIG = {
  pending: {
    label: "Pending",
    bg: Colors.status.orders.pending.bg,
    text: Colors.status.orders.pending.text,
    icon: Clock,
  },
  submitted: {
    label: "Submitted",
    bg: Colors.status.orders.submitted.bg,
    text: Colors.status.orders.submitted.text,
    icon: ShoppingBag,
  },
  preparing: {
    label: "Preparing",
    bg: Colors.status.orders.preparing.bg,
    text: Colors.status.orders.preparing.text,
    icon: ChefHat,
  },
  ready: {
    label: "Ready",
    bg: Colors.status.orders.ready.bg,
    text: Colors.status.orders.ready.text,
    icon: CheckCircle,
  },
  served: {
    label: "Served",
    bg: Colors.status.orders.served.bg,
    text: Colors.status.orders.served.text,
    icon: Truck,
  },
  completed: {
    label: "Completed",
    bg: Colors.status.orders.completed.bg,
    text: Colors.status.orders.completed.text,
    icon: CheckCircle,
  },
};

const FILTERS = ["All", "Active", "Completed"];

export const OrdersScreen = () => {
  const { user } = useAuth();
  const route = useRoute();
  const initialFilter = route.params?.filter || "Active";
  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  useEffect(() => {
    if (route.params?.filter) {
      setActiveFilter(route.params.filter);
    }
  }, [route.params?.filter]);

  const getOrdersQuery = () => {
    const baseQuery = [orderBy("createdAt", "desc")];
    if (!user) return baseQuery;

    switch (user.role) {
      case "waiter":
        return [...baseQuery, where("status", "in", ["pending", "submitted"])];
      case "kitchen":
        return [
          ...baseQuery,
          where("status", "in", ["submitted", "preparing", "ready"]),
        ];
      case "cashier":
        return [
          ...baseQuery,
          where("status", "in", ["ready", "served", "completed"]),
        ];
      default:
        return baseQuery;
    }
  };

  const { data: orders = [], loading } = useFirestoreCollection(
    "orders",
    getOrdersQuery(),
  );

  const orderStats = orders.reduce(
    (acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      acc["All"] = (acc["All"] || 0) + 1;
      if (!["completed", "cancelled"].includes(order.status)) {
        acc["Active"] = (acc["Active"] || 0) + 1;
      }
      if (order.status === "completed") {
        acc["Completed"] = (acc["Completed"] || 0) + 1;
      }
      return acc;
    },
    { All: 0, Active: 0, Completed: 0 },
  );

  const filteredOrders = orders.filter((o) => {
    // Status Filter
    const matchesStatus =
      activeFilter === "All" ||
      (activeFilter === "Active" &&
        !["completed", "cancelled"].includes(o.status)) ||
      (activeFilter === "Completed" && o.status === "completed") ||
      o.status === activeFilter.toLowerCase();

    // Search Filter
    const matchesSearch =
      searchQuery === "" ||
      (o.orderNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (o.tableNumber || "").toString().includes(searchQuery) ||
      (o.id || "").toLowerCase().includes(searchQuery.toLowerCase());

    return matchesStatus && matchesSearch;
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
    setIsModalVisible(false);
  };

  const handleCancelOrder = (orderId) => {
    Alert.alert("Cancel Order", "Are you sure you want to cancel this order?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, Cancel",
        style: "destructive",
        onPress: () => handleStatusUpdate(orderId, "cancelled"),
      },
    ]);
  };

  const getNextAction = (status) => {
    switch (status) {
      case "submitted":
        return {
          label: "Start Preparing",
          next: "preparing",
          color: Colors.info,
        };
      case "preparing":
        return { label: "Mark Ready", next: "ready", color: Colors.success };
      case "ready":
        return { label: "Mark Served", next: "served", color: Colors.accent };
      case "served":
        return {
          label: "Invoice",
          next: "completed",
          color: Colors.text.secondary,
        };
      default:
        return null;
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: Colors.background }]}>
      <ScreenHeader
        variant="secondary"
        title="Orders"
        subtitle="Manage orders"
      />
      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        {/* Stats Summary Bar */}
        <View style={styles.statsBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[...FILTERS].map((status) => {
              const displayLabel =
                STATUS_CONFIG[status]?.label ||
                status.charAt(0).toUpperCase() + status.slice(1);
              const count = orderStats[status] || 0;
              const config = STATUS_CONFIG[status] || {
                bg: Colors.surfaceAlt,
                text: Colors.text.secondary,
              };
              const isActive = activeFilter === status;

              return (
                <TouchableOpacity
                  key={status}
                  onPress={() => setActiveFilter(status)}
                  style={[
                    styles.statChip,
                    { backgroundColor: config.bg },
                    isActive && { borderWidth: 2, borderColor: config.text },
                  ]}
                >
                  <Text style={[styles.statLabel, { color: config.text }]}>
                    {displayLabel}
                  </Text>
                  <View
                    style={[styles.statBadge, { backgroundColor: config.text }]}
                  >
                    <Text style={styles.statCountText}>{count}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={{ flex: 1, backgroundColor: Colors.background }}>
          {/* Search Bar */}
          {loading ? (
            <GridSkeleton count={6} />
          ) : (
            <FlatList
              data={filteredOrders}
              keyExtractor={(item) => item.id}
              numColumns={2}
              columnWrapperStyle={styles.columnWrapper}
              contentContainerStyle={styles.list}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <ShoppingBag size={48} color={Colors.text.muted} />
                  <Text style={styles.emptyText}>No orders found</Text>
                </View>
              }
              renderItem={({ item }) => {
                const sc = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
                const StatusIcon = sc.icon;
                const action = getNextAction(item.status);
                return (
                  <TouchableOpacity
                    style={styles.card}
                    onPress={() => {
                      setSelectedOrder(item);
                      setIsModalVisible(true);
                    }}
                  >
                    <View style={styles.cardHeader}>
                      <View style={styles.headerInfo}>
                        <Text style={styles.orderNum}>
                          {item.orderNumber
                            ? item.orderNumber.split("-").pop()
                            : `#${item.id.slice(-4)}`}
                        </Text>
                        <Text style={styles.tableNum} numberOfLines={1}>
                          {item.tableNumber
                            ? `Table ${item.tableNumber}`
                            : "Takeaway"}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusIndicator,
                          { backgroundColor: sc.bg },
                        ]}
                      >
                        <StatusIcon size={10} color={sc.text} />
                      </View>
                    </View>

                    <View style={styles.itemsBlock}>
                      {(item.items || []).slice(0, 2).map((oi, i) => (
                        <View key={i} style={styles.miniItem}>
                          <Text style={styles.miniQty}>{oi.quantity}x</Text>
                          <Text style={styles.miniName} numberOfLines={1}>
                            {oi.name}
                          </Text>
                        </View>
                      ))}
                      {(item.items || []).length > 2 && (
                        <Text style={styles.extraItems}>
                          +{(item.items || []).length - 2} more...
                        </Text>
                      )}
                    </View>

                    <View style={styles.cardFooter}>
                      <Text style={styles.cardTotal}>
                        ₹{(item.total || 0).toFixed(0)}
                      </Text>
                      {action && (
                        <TouchableOpacity
                          style={[
                            styles.miniAction,
                            { backgroundColor: action.color },
                          ]}
                          onPress={() =>
                            handleStatusUpdate(item.id, action.next)
                          }
                        >
                          <Text style={styles.miniActionText}>
                            {action.label.split(" ")[1] || action.label}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        {/* Order Details Modal */}
        <Modal
          visible={isModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setIsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalTitle}>Order Details</Text>
                  <Text style={styles.modalSubtitle}>
                    {selectedOrder?.orderNumber || `#${selectedOrder?.id}`}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setIsModalVisible(false)}
                  style={styles.closeBtn}
                >
                  <X size={24} color={NAVY} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Order Info Cards */}
                <View style={styles.infoGrid}>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Table</Text>
                    <Text style={styles.infoValue}>
                      {selectedOrder?.tableNumber
                        ? `Table ${selectedOrder.tableNumber}`
                        : "Takeaway"}
                    </Text>
                  </View>
                  <View style={styles.infoCard}>
                    <Text style={styles.infoLabel}>Status</Text>
                    <View
                      style={[
                        styles.modalStatusBadge,
                        {
                          backgroundColor:
                            STATUS_CONFIG[selectedOrder?.status]?.bg ||
                            Colors.surfaceAlt,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalStatusText,
                          {
                            color:
                              STATUS_CONFIG[selectedOrder?.status]?.text ||
                              Colors.text.secondary,
                          },
                        ]}
                      >
                        {selectedOrder?.status?.toUpperCase()}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Items List */}
                <View style={styles.itemsSection}>
                  <View style={styles.sectionTitleRow}>
                    <ShoppingBag size={18} color={Colors.primary} />
                    <Text style={styles.sectionTitle}>Order Items</Text>
                  </View>
                  {selectedOrder?.items?.map((item, index) => (
                    <View key={index} style={styles.fullOrderItem}>
                      <View style={styles.itemInfo}>
                        <View style={styles.itemQtyCircle}>
                          <Text style={styles.itemQtyText}>
                            {item.quantity}
                          </Text>
                        </View>
                        <Text style={styles.fullItemName}>{item.name}</Text>
                      </View>
                      <Text style={styles.fullItemPrice}>
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </Text>
                    </View>
                  ))}

                  <View style={styles.totalBlock}>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Subtotal</Text>
                      <Text style={styles.totalValue}>
                        ₹{(selectedOrder?.subtotal || 0).toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Tax (5%)</Text>
                      <Text style={styles.totalValue}>
                        ₹{(selectedOrder?.tax || 0).toFixed(2)}
                      </Text>
                    </View>
                    <View style={[styles.totalRow, styles.grandTotalRow]}>
                      <Text style={styles.grandTotalLabel}>Total Amount</Text>
                      <Text style={styles.grandTotalValue}>
                        ₹{(selectedOrder?.total || 0).toFixed(2)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Status Update Grid */}
                {selectedOrder?.status !== "completed" && (
                  <View style={styles.actionSection}>
                    <Text style={styles.sectionHeaderTitle}>
                      Update Order Status
                    </Text>
                    <View style={styles.statusActionGrid}>
                      {Object.entries(STATUS_CONFIG).map(([status, config]) => {
                        const Icon = config.icon;
                        const isCurrent = selectedOrder?.status === status;
                        return (
                          <TouchableOpacity
                            key={status}
                            onPress={() =>
                              handleStatusUpdate(selectedOrder.id, status)
                            }
                            disabled={isCurrent}
                            style={[
                              styles.statusActionBtn,
                              {
                                backgroundColor: config.bg,
                                opacity: isCurrent ? 0.5 : 1,
                              },
                              isCurrent && {
                                borderWidth: 1,
                                borderColor: config.text,
                              },
                            ]}
                          >
                            <Icon size={16} color={config.text} />
                            <Text
                              style={[
                                styles.statusActionText,
                                { color: config.text },
                              ]}
                            >
                              {config.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    {selectedOrder?.status !== "completed" &&
                      selectedOrder?.status !== "cancelled" && (
                        <TouchableOpacity
                          style={styles.cancelBtn}
                          onPress={() => handleCancelOrder(selectedOrder.id)}
                        >
                          <AlertCircle size={18} color={Colors.error} />
                          <Text style={styles.cancelBtnText}>Cancel Order</Text>
                        </TouchableOpacity>
                      )}
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Theme.spacing.lg,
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
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: `${Colors.text.white}33`,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.white,
  },
  headerSub: {
    fontSize: Theme.typography.fontSizes.xs,
    color: `${Colors.text.white}A6`,
    marginTop: 2,
  },
  headerBadge: {
    backgroundColor: `${Colors.text.white}33`,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  headerBadgeText: { fontSize: 12, fontWeight: "700", color: Colors.text.white },
  filters: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: 7,
    borderRadius: Theme.borderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.secondary,
  },
  filterTextActive: { color: Colors.text.white },
  list: { paddingHorizontal: 16, paddingBottom: 120, paddingTop: 16 },
  columnWrapper: { justifyContent: "space-between", marginBottom: 16 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xl,
    padding: Theme.spacing.md,
    width: "48.2%",
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: Colors.divider,
    justifyContent: "space-between",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  headerInfo: { flex: 1 },
  orderNum: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.primary,
    letterSpacing: -0.2,
  },
  tableNum: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.bold,
    marginTop: 2,
    textTransform: "uppercase",
  },
  statusIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  itemsBlock: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Theme.borderRadius.lg,
    padding: 10,
    marginBottom: 12,
    minHeight: 56,
  },
  miniItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 5,
  },
  miniQty: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  miniName: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    flex: 1,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  extraItems: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontStyle: "italic",
    marginLeft: 14,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  cardTotal: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.success,
  },
  miniAction: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
  },
  miniActionText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.white,
    textTransform: "uppercase",
  },

  // Parity Styles
  statsBar: {
    paddingVertical: 14,
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  statChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Theme.borderRadius.lg,
    marginRight: 10,
    gap: 8,
  },
  statLabel: { fontSize: 12, fontWeight: "700" },
  statBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    minWidth: 20,
    alignItems: "center",
  },
  statCountText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.white,
  },

  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.lg,
    height: 44,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: Theme.typography.fontSizes.base,
    color: Colors.text.primary,
    fontWeight: Theme.typography.fontWeights.medium,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    height: "85%",
    padding: 24,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: Theme.typography.fontSizes.xxl,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.primary,
  },
  modalSubtitle: {
    fontSize: Theme.typography.fontSizes.base,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  closeBtn: {
    width: 40,
    height: 40,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  infoGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  infoCard: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  infoLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.bold,
    marginBottom: 6,
    textTransform: "uppercase",
  },
  infoValue: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  modalStatusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  modalStatusText: { fontSize: 11, fontWeight: "800" },

  itemsSection: {
    marginBottom: 30,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: Colors.text.primary },
  fullOrderItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  itemInfo: { flexDirection: "row", alignItems: "center", gap: 12 },
  itemQtyCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
  },
  itemQtyText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  fullItemName: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.primary,
  },
  fullItemPrice: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },

  totalBlock: {
    marginTop: 20,
    backgroundColor: Colors.background,
    padding: Theme.spacing.xl,
    borderRadius: Theme.borderRadius.xxl,
    gap: 12,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: { fontSize: 14, color: Colors.text.secondary, fontWeight: "600", flex: 1 },
  totalValue: { fontSize: 14, color: Colors.text.primary, fontWeight: "700" },
  grandTotalRow: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: "900",
    color: Colors.text.primary,
    flex: 1,
  },
  grandTotalValue: { fontSize: 18, fontWeight: "900", color: "#16A34A" },

  actionSection: {
    marginTop: 10,
    paddingBottom: 40,
  },
  sectionHeaderTitle: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
    marginBottom: 16,
  },
  statusActionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  statusActionBtn: {
    width: "31.3%",
    paddingVertical: 12,
    borderRadius: Theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  statusActionText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
  cancelBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    borderRadius: Theme.borderRadius.xl,
    backgroundColor: `${Colors.error}0D`,
    gap: 10,
    borderWidth: 1,
    borderColor: `${Colors.error}1A`,
  },
  cancelBtnText: {
    color: Colors.error,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },

  empty: { alignItems: "center", paddingTop: 80 },
  emptyText: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.muted,
    marginTop: 16,
  },
});
