import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { useFirestoreCollection, updateDocument } from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { ListSkeleton } from "../components/ui/LayoutSkeletons";
import {
  CreditCard,
  Banknote,
  QrCode,
  CheckCircle2,
  ChevronRight,
} from "lucide-react-native";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { TableService } from "../lib/tableService";
import { Theme, Colors } from "../theme";

const PAYMENT_METHODS = [
  { id: "cash", label: "Cash", icon: Banknote, color: Colors.success },
  { id: "card", label: "Card", icon: CreditCard, color: Colors.secondary },
  { id: "upi", label: "UPI", icon: QrCode, color: Colors.accent },
];

export const BillingScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { orderId, tableNumber } = route.params || {};

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState("cash");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccessVisible, setIsSuccessVisible] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState("0");

  // Billing rates from settings
  const { data: firestoreSettings } = useFirestoreCollection("settings");
  const settingsObj =
    firestoreSettings?.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {}) || {};

  const taxRateVal = parseFloat(settingsObj.taxRate) / 100 || 0.05;
  const serviceChargeRate =
    parseFloat(settingsObj.defaultServiceCharge) / 100 || 0.05;
  const discountRate = parseFloat(settingsObj.defaultDiscount) / 100 || 0;

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) return;
      try {
        const orderRef = doc(db, "orders", orderId);
        const snap = await getDoc(orderRef);
        if (snap.exists()) {
          setOrder({ id: snap.id, ...snap.data() });
        }
      } catch (e) {
        console.error("Error fetching order:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  useEffect(() => {
    if (settingsObj.defaultDiscount) {
      setEditingDiscount(settingsObj.defaultDiscount);
    }
  }, [settingsObj.defaultDiscount]);

  const handleCompletePayment = async () => {
    setIsProcessing(true);
    try {
      const subTotalVal = order.subtotal || 0;
      const discVal = subTotalVal * discountRate;
      const afterDisc = subTotalVal - discVal;
      const scVal = afterDisc * serviceChargeRate;
      const taxVal = (afterDisc + scVal) * taxRateVal;
      const totalVal = afterDisc + scVal + taxVal;

      await updateDocument("orders", orderId, {
        status: "completed",
        paymentStatus: "paid",
        paymentMethod: selectedMethod,
        completedAt: new Date().toISOString(),
        discount: discVal,
        serviceCharge: scVal,
        tax: taxVal,
        total: totalVal,
        restaurantName: settingsObj.restaurantName || "Restaurant",
        restaurantAddress: settingsObj.address || "",
        restaurantPhone: settingsObj.phone || "",
        gstNumber: settingsObj.gstNumber || "",
      });

      // Clear the table (set to cleaning)
      if (order.tableNumber && order.tableNumber !== "takeaway") {
        try {
          const table = await TableService.getTableByNumber(
            parseInt(order.tableNumber),
          );
          if (table) {
            await TableService.clearTable(table.id);
          }
        } catch (tableError) {
          console.error("Error clearing table:", tableError);
        }
      }

      setIsSuccessVisible(true);
    } catch (e) {
      console.error("Payment error:", e);
      Alert.alert("Error", "Failed to complete payment");
    } finally {
      setIsProcessing(false);
    }
  };

  const currentDiscountRate = parseFloat(editingDiscount) / 100 || 0;
  const currentSubtotal = order?.subtotal || 0;
  const currentDiscount = currentSubtotal * currentDiscountRate;
  const currentAfterDiscount = currentSubtotal - currentDiscount;
  const currentServiceCharge = currentAfterDiscount * serviceChargeRate;
  const currentTax = (currentAfterDiscount + currentServiceCharge) * taxRateVal;
  const currentTotal = currentAfterDiscount + currentServiceCharge + currentTax;

  const availableMethods = PAYMENT_METHODS.filter((m) => {
    if (m.id === "cash") return settingsObj.acceptCash !== "false";
    if (m.id === "card") return settingsObj.acceptCard !== "false";
    if (m.id === "upi") return settingsObj.acceptUPI !== "false";
    return true;
  });

  useEffect(() => {
    if (
      availableMethods.length > 0 &&
      !availableMethods.find((m) => m.id === selectedMethod)
    ) {
      setSelectedMethod(availableMethods[0].id);
    }
  }, [availableMethods]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        variant="secondary"
        title="Billing"
        subtitle={`Table ${tableNumber || 0} | Order ${order?.orderNumber || 0}`}
        showBackButton={true}
        showBack={() => navigation.goBack()}
      />
      {loading ? (
        <ListSkeleton count={4} />
      ) : !order ? (
        <View style={styles.center}>
          <Text>Order not found</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            <Text style={styles.subtitle}>
              Table {tableNumber} | Order {order.orderNumber}
            </Text>

            <View style={styles.itemsList}>
              {order.items?.map((item, idx) => (
                <View key={idx} style={styles.itemRow}>
                  <Text style={styles.itemQty}>{item.quantity}x</Text>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemPrice}>
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.divider} />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal</Text>
              <Text style={styles.totalValue}>
                ₹{currentSubtotal.toFixed(2)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Text style={styles.totalLabel}>Discount</Text>
                <View style={styles.discountInputWrapper}>
                  <TextInput
                    value={editingDiscount}
                    onChangeText={setEditingDiscount}
                    keyboardType="numeric"
                    style={styles.discountInput}
                    maxLength={3}
                  />
                  <Text style={styles.percentText}>%</Text>
                </View>
              </View>
              <Text style={[styles.totalValue, { color: Colors.error }]}>
                -₹{currentDiscount.toFixed(2)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Service Charge (5%)</Text>
              <Text style={styles.totalValue}>
                ₹{currentServiceCharge.toFixed(2)}
              </Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax (5%)</Text>
              <Text style={styles.totalValue}>₹{currentTax.toFixed(2)}</Text>
            </View>
            <View style={[styles.totalRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>
              <Text style={styles.grandTotalValue}>
                ₹{currentTotal.toFixed(2)}
              </Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            <View style={styles.methodGrid}>
              {availableMethods.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.methodBtn,
                    selectedMethod === m.id && {
                      borderColor: m.color,
                      backgroundColor: m.color + "08",
                    },
                  ]}
                  onPress={() => setSelectedMethod(m.id)}
                >
                  <View
                    style={[
                      styles.methodIcon,
                      { backgroundColor: m.color + "15" },
                    ]}
                  >
                    <m.icon size={24} color={m.color} />
                  </View>
                  <Text
                    style={[
                      styles.methodLabel,
                      selectedMethod === m.id && { color: m.color },
                    ]}
                  >
                    {m.label}
                  </Text>
                  {selectedMethod === m.id && (
                    <View
                      style={[styles.checkBadge, { backgroundColor: m.color }]}
                    >
                      <CheckCircle2 size={12} color={Colors.text.white} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <TouchableOpacity
            style={styles.payBtn}
            onPress={handleCompletePayment}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color={Colors.text.white} />
            ) : (
              <>
                <Text style={styles.payBtnText}>Complete Payment</Text>
                <ChevronRight size={20} color={Colors.text.white} />
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* Success Modal */}
      <Modal visible={isSuccessVisible} transparent animationType="fade">
        <View style={styles.successOverlay}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <CheckCircle2 size={50} color={Colors.success} />
            </View>
            <Text style={styles.successTitle}>Payment Successful!</Text>
            <Text style={styles.successText}>
              Order #{order?.orderNumber} has been finalized.
            </Text>

            <View style={styles.successSummary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Amount Paid</Text>
                <Text style={styles.summaryValue}>
                  ₹{currentTotal?.toFixed(2)}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Payment Method</Text>
                <Text
                  style={[styles.summaryValue, { textTransform: "uppercase" }]}
                >
                  {selectedMethod}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.doneBtn}
              onPress={() => {
                setIsSuccessVisible(false);
                navigation.goBack();
              }}
            >
              <Text style={styles.doneBtnText}>Back to Tables</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xl,
    padding: 24,
    ...Theme.shadows.sm,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  sectionTitle: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  subtitle: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 4,
    marginBottom: 20,
  },
  itemsList: { gap: 12 },
  itemRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  itemQty: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.primary,
    width: 25,
  },
  itemName: {
    flex: 1,
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.primary,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  itemPrice: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  divider: { height: 1, backgroundColor: Colors.divider, marginVertical: 20 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  totalLabel: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
  },
  totalValue: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.primary,
  },
  discountInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Theme.borderRadius.sm,
    paddingHorizontal: 8,
    height: 32,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  discountInput: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.error,
    padding: 0,
    width: 24,
    textAlign: "center",
  },
  percentText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.muted,
  },
  grandTotalRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  grandTotalLabel: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  grandTotalValue: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.success,
  },
  methodGrid: { flexDirection: "row", gap: 12, marginTop: 16 },
  methodBtn: {
    flex: 1,
    padding: 16,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.divider,
    alignItems: "center",
    gap: 8,
    position: "relative",
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  methodLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.secondary,
  },
  checkBadge: {
    position: "absolute",
    top: -8,
    right: -8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  payBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Theme.borderRadius.xl,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    ...Theme.shadows.md,
  },
  payBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },

  // Success Modal
  successOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)", // Standard dark overlay
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  successCard: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xxl,
    padding: 32,
    width: "100%",
    alignItems: "center",
    gap: 16,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${Colors.success}1A`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  successText: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    textAlign: "center",
    marginBottom: 12,
  },
  successSummary: {
    width: "100%",
    backgroundColor: Colors.background,
    borderRadius: Theme.borderRadius.xl,
    padding: 20,
    gap: 12,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryLabel: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  summaryValue: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  doneBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: Theme.borderRadius.lg,
    width: "100%",
    alignItems: "center",
    marginTop: 8,
  },
  doneBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
});
