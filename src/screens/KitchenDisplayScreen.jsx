import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
} from "react-native";
import { useFirestoreCollection, updateDocument } from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { ChefHat, Clock, Utensils, Eye, X } from "lucide-react-native";
import { orderBy } from "firebase/firestore";
import { Modal } from "react-native";

import { Theme, Colors } from "../theme";

const { width } = Dimensions.get("window");

export const KitchenDisplayScreen = () => {
  const [currentTime, setCurrentTime] = useState(Date.now());
  const { data: allOrders = [], loading } = useFirestoreCollection("orders", [
    orderBy("createdAt", "desc"),
  ]);
  const [activeSubFilter, setActiveSubFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Update timer every minute
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  const getPriorityScore = (order) => {
    const created = new Date(order.createdAt).getTime();
    const elapsed = (currentTime - created) / 1000 / 60; // minutes
    let score = elapsed;
    if (order.status === "submitted") score += 20;
    if (order.status === "ready") score += 50;
    return score;
  };

  const kitchenOrders = allOrders
    .filter((order) => {
      const isActive = ["submitted", "preparing", "ready"].includes(
        order.status,
      );
      if (!isActive) return false;

      const matchesStatus =
        activeSubFilter === "all" || order.status === activeSubFilter;
      const matchesSearch =
        searchQuery === "" ||
        order.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.tableNumber?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesStatus && matchesSearch;
    })
    .sort((a, b) => getPriorityScore(b) - getPriorityScore(a));

  const statusCounts = {
    total: allOrders.filter((o) =>
      ["submitted", "preparing", "ready"].includes(o.status),
    ).length,
    submitted: allOrders.filter((o) => o.status === "submitted").length,
    preparing: allOrders.filter((o) => o.status === "preparing").length,
    ready: allOrders.filter((o) => o.status === "ready").length,
  };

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
        return {
          label: "New",
          color: Colors.status.orders.submitted.text,
          bg: Colors.status.orders.submitted.bg,
          btn: "Start",
        };
      case "preparing":
        return {
          label: "Preparing",
          color: Colors.status.orders.preparing.text,
          bg: Colors.status.orders.preparing.bg,
          btn: "Ready",
        };
      case "ready":
        return {
          label: "Ready",
          color: Colors.status.orders.ready.text,
          bg: Colors.status.orders.ready.bg,
          btn: "Serve",
        };
      default:
        return {
          label: status,
          color: Colors.text.secondary,
          bg: Colors.surfaceAlt,
          btn: "Done",
        };
    }
  };

  return (
    <View style={styles.safeArea}>
      <ScreenHeader
        variant="secondary"
        title="Kitchen Display"
        subtitle={`${statusCounts.total} active orders`}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.orderGrid}>
          {kitchenOrders.reverse().map((order) => {
            const config = getStatusConfig(order.status);
            const elapsed = Math.floor(
              (currentTime - new Date(order.createdAt).getTime()) / 60000,
            );
            const isUrgent = elapsed > 25;

            return (
              <View
                key={order.id}
                style={[styles.ticket, isUrgent && styles.ticketUrgent]}
              >
                <View style={styles.ticketHeader}>
                  <View style={styles.timerRow}>
                    <Clock size={12} color={Colors.text.secondary} />
                    <Text
                      style={[
                        styles.receiptTime,
                        isUrgent && {
                          color: Colors.error,
                          fontWeight: Theme.typography.fontWeights.black,
                        },
                      ]}
                    >
                      {formatElapsedTime(order.createdAt)}
                    </Text>
                  </View>
                  <View style={styles.tableRef}>
                    <Text style={styles.ticketLabel}>DESTINATION</Text>
                    <Text style={styles.ticketVal}>
                      {order.tableNumber === "takeaway"
                        ? "TAKE-AWAY"
                        : `TBL-${order.tableNumber}`}
                    </Text>
                  </View>
                </View>

                <View style={styles.ticketBody}>
                  {order.items.map((item, idx) => (
                    <View key={idx} style={styles.receiptItem}>
                      <Text style={styles.receiptQty}>{item.quantity}x</Text>
                      <Text style={styles.receiptName}>{item.name}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.ticketFooter}>
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => setSelectedOrder(order)}
                  >
                    <Eye size={14} color={Colors.text.primary} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.punchBtn, { backgroundColor: config.color }]}
                    activeOpacity={0.8}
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
                    <Text style={styles.punchBtnText}>
                      {config.btn.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
        {kitchenOrders.length === 0 && (
          <View style={styles.empty}>
            <Utensils size={64} color={Colors.text.muted} />
            <Text style={styles.emptyText}>Kitchen is Clear!</Text>
            <Text style={styles.emptySubtext}>Waiting for new orders...</Text>
          </View>
        )}
      </ScrollView>

      {/* Order Details Modal */}
      <Modal
        visible={!!selectedOrder}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setSelectedOrder(null)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <View style={styles.modalIconBox}>
                  <ChefHat size={20} color={Colors.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Order Details</Text>
                  <Text style={styles.modalSubtitle}>
                    #{selectedOrder?.orderNumber} •{" "}
                    {selectedOrder?.tableNumber === "takeaway"
                      ? "Takeaway"
                      : `Table ${selectedOrder?.tableNumber}`}
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setSelectedOrder(null)}>
                <X size={24} color={Colors.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.modalSection}>
                <Text style={styles.secTitle}>Order Items</Text>
                {selectedOrder?.items.map((item, idx) => (
                  <View key={idx} style={styles.modalItem}>
                    <View style={styles.modalQtyBox}>
                      <Text style={styles.modalQty}>{item.quantity}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalItemName}>{item.name}</Text>
                      <Text style={styles.modalItemPrice}>
                        ₹{item.price?.toFixed(2)} each
                      </Text>
                    </View>
                    <Text style={styles.modalItemTotal}>
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.modalDivider} />

              <View style={styles.modalInfoRow}>
                <View>
                  <Text style={styles.infoLabel}>Order Time</Text>
                  <Text style={styles.infoVal}>
                    {selectedOrder &&
                      new Date(selectedOrder.createdAt).toLocaleTimeString()}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.infoLabel}>Elapsed</Text>
                  <Text style={[styles.infoVal, { color: Colors.warning }]}>
                    {selectedOrder &&
                      formatElapsedTime(selectedOrder.createdAt)}
                  </Text>
                </View>
              </View>

              {selectedOrder?.customerName && (
                <View style={[styles.modalInfoRow, { marginTop: 12 }]}>
                  <View>
                    <Text style={styles.infoLabel}>Customer</Text>
                    <Text style={styles.infoVal}>
                      {selectedOrder.customerName}
                    </Text>
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Amount</Text>
                <Text style={styles.totalVal}>
                  ₹{selectedOrder?.total?.toFixed(2)}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setSelectedOrder(null)}
              >
                <Text style={styles.closeBtnText}>CLOSE</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  dashboardContainer: {
    backgroundColor: Colors.surface,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  statsScroll: { paddingHorizontal: Theme.spacing.lg, gap: 10 },
  statCard: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Theme.borderRadius.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minWidth: 110,
  },
  statVal: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.black,
  },
  statLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    marginTop: -2,
  },
  filterBar: {
    padding: 12,
    gap: 12,
  },
  searchWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: Theme.spacing.md,
    height: 48,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.primary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  subFilterScroll: { gap: 8 },
  subFilterTab: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subFilterTabActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  subFilterText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
  },
  subFilterTextActive: { color: Colors.text.white },
  content: { padding: 15, paddingBottom: 150 },
  orderGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  ticket: {
    width: (width - 42) / 2,
    backgroundColor: Colors.surface,
    padding: Theme.spacing.md,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    position: "relative",
    overflow: "hidden",
  },
  ticketUrgent: {
    borderColor: Colors.error,
    borderWidth: 1,
    backgroundColor: `${Colors.error}14`,
  },
  punchHole: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.background,
    position: "absolute",
    top: -7,
    left: "50%",
    marginLeft: -7,
    zIndex: 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stampContainer: {
    position: "absolute",
    top: 40,
    left: -10,
    right: -10,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-15deg" }],
    opacity: 0.2, // Visual noise / stamp effect
    zIndex: 0,
  },
  stampText: {
    fontSize: 42,
    fontWeight: "900",
    letterSpacing: 2,
  },
  ticketHeader: {
    marginBottom: 12,
    zIndex: 1,
  },
  ticketLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.muted,
    letterSpacing: 1,
  },
  ticketVal: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    marginTop: 2,
  },
  dividerDots: {
    borderBottomWidth: 1.5,
    borderStyle: "dashed",
    borderColor: Colors.text.muted,
    marginVertical: Theme.spacing.sm,
  },
  ticketBody: {
    paddingVertical: 2,
    zIndex: 1,
    marginBottom: "auto",
  },
  receiptItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  receiptQty: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    fontFamily: Theme.typography.fontFamilies.mono,
  },
  receiptName: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
    flex: 1,
    textTransform: "uppercase",
    fontFamily: Theme.typography.fontFamilies.mono,
    lineHeight: 16,
  },
  ticketFooter: {
    marginTop: 12,
    zIndex: 1,
    gap: 8,
    flexDirection: "row",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 6,
  },
  receiptTime: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
  punchBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.sm,
  },
  punchBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.black,
    letterSpacing: 1,
  },
  viewBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    width: 35,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.border,
  },
  viewBtnText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.secondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: `${Colors.primary}99`,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xxl,
    overflow: "hidden",
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Theme.spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  modalTitleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  modalIconBox: {
    width: 40,
    height: 40,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  modalSubtitle: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  modalBody: { padding: 20 },
  modalSection: { gap: 12 },
  secTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: Colors.primary,
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 4,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 8,
  },
  modalQtyBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.status.tables.occupied.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  modalQty: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.secondary,
  },
  modalItemName: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  modalItemPrice: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  modalItemTotal: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  modalDivider: {
    height: 1.5,
    backgroundColor: Colors.divider,
    marginVertical: Theme.spacing.xl,
  },
  modalInfoRow: { flexDirection: "row", justifyContent: "space-between" },
  infoLabel: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  infoVal: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
    marginTop: 2,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.background,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  totalLabel: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
  },
  totalVal: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.success,
  },
  closeBtn: {
    height: 50,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.black,
    letterSpacing: 1,
  },
  urgentStamp: {
    position: "absolute",
    bottom: 60,
    right: -10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: Colors.error,
    transform: [{ rotate: "-25deg" }],
    zIndex: 10,
  },
  urgentStampText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.black,
    letterSpacing: 2,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 100,
  },
  emptyText: {
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
    marginTop: Theme.spacing.xl,
  },
  emptySubtext: {
    fontSize: Theme.typography.fontSizes.base,
    color: Colors.text.muted,
    marginTop: Theme.spacing.sm,
  },
});
