import { useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from "react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { orderBy } from "firebase/firestore";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  Receipt,
  Calendar,
  CreditCard,
  Banknote,
  QrCode,
  Smartphone,
  X,
  User,
  MapPin,
  Clock,
  Download,
} from "lucide-react-native";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { ListSkeleton } from "../components/ui/LayoutSkeletons";
import { Theme, Colors } from "../theme";

const NAVY = Colors.primary;
const SLATE_BLUE = Colors.secondary;

const PAYMENT_METHODS = {
  cash: {
    icon: Banknote,
    label: "Cash",
    color: Colors.success,
    bg: `${Colors.success}1A`,
  },
  card: {
    icon: CreditCard,
    label: "Card",
    color: Colors.info,
    bg: `${Colors.info}1A`,
  },
  upi: {
    icon: QrCode,
    label: "UPI",
    color: Colors.accent,
    bg: `${Colors.accent}1A`,
  },
  wallet: {
    icon: Smartphone,
    label: "Digital Wallet",
    color: Colors.warning,
    bg: `${Colors.orange}1A`,
  },
};

export const InvoicesScreen = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("all");
  const [selectedRange, setSelectedRange] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Fetch restaurant settings (like web)
  const { data: settingsData = [] } = useFirestoreCollection("settings");
  const settings = useMemo(() => {
    return settingsData.reduce((acc, s) => {
      acc[s.key] = s.value;
      return acc;
    }, {});
  }, [settingsData]);

  // Fetch all orders and filter in code (to match web's permissive indexing)
  const { data: allOrdersRaw = [], loading } = useFirestoreCollection(
    "orders",
    [orderBy("createdAt", "desc")],
  );

  // Filter for invoices based on status/payment (Match Web logic)
  const allInvoices = useMemo(() => {
    return allOrdersRaw.filter(
      (order) =>
        (order.status === "completed" || order.status === "served") &&
        order.paymentStatus === "paid",
    );
  }, [allOrdersRaw]);

  // Generate dynamic months list (Last 12)
  const availableMonths = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = date.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
      });
      months.push({ value, label });
    }
    return months;
  }, []);

  // Filtering Logic (Synced with web/invoices.tsx)
  const filteredInvoices = useMemo(() => {
    return allInvoices.filter((inv) => {
      // 1. Search (Scope: Order #, Customer, Table #, ID)
      if (searchQuery) {
        const sq = searchQuery.toLowerCase();
        const matches =
          inv.orderNumber?.toLowerCase().includes(sq) ||
          inv.customerName?.toLowerCase().includes(sq) ||
          inv.tableNumber?.toString().includes(sq) ||
          inv.id?.toLowerCase().includes(sq);
        if (!matches) return false;
      }

      // 2. Payment Method
      if (selectedMethod !== "all" && inv.paymentMethod !== selectedMethod)
        return false;

      const invDate = inv.completedAt
        ? new Date(inv.completedAt)
        : new Date(inv.createdAt);

      // 3. Month Filter (Only if selectedRange is all)
      if (selectedMonth !== "all") {
        const m = `${invDate.getFullYear()}-${String(invDate.getMonth() + 1).padStart(2, "0")}`;
        if (m !== selectedMonth) return false;
      }

      // 4. Date Range Filter
      if (selectedRange !== "all") {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (selectedRange === "today") {
          const d = new Date(invDate);
          d.setHours(0, 0, 0, 0);
          if (d.getTime() !== today.getTime()) return false;
        } else if (selectedRange === "week") {
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (invDate < weekAgo) return false;
        } else if (selectedRange === "month") {
          const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
          if (invDate < monthAgo) return false;
        }
      }

      return true;
    });
  }, [allInvoices, searchQuery, selectedMethod, selectedMonth, selectedRange]);

  // Statistics

  // Grouping by Date
  const groupedData = useMemo(() => {
    const groups = {};
    filteredInvoices.forEach((inv) => {
      const date = inv.completedAt
        ? new Date(inv.completedAt).toDateString()
        : new Date(inv.createdAt).toDateString();
      if (!groups[date]) groups[date] = { date, items: [], total: 0 };
      groups[date].items.push(inv);
      groups[date].total += inv.total || 0;
    });
    return Object.values(groups).sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );
  }, [filteredInvoices]);

  const formatCurrency = (amount) => `₹${(amount || 0).toFixed(2)}`;
  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const openInvoice = (inv) => {
    setSelectedInvoice(inv);
    setIsModalVisible(true);
  };

  const generateInvoiceHTML = (inv) => {
    const rName = settings.restaurantName || inv.restaurantName || "RESTAURANT";
    const rAddr = settings.address || inv.restaurantAddress || "Order Receipt";
    const rPhone = settings.phone || inv.restaurantPhone || "N/A";
    const gst = settings.gstNumber || inv.gstNumber || "";
    const gstR = settings.gstRate || inv.gstRate || 18;

    return `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            body { font-family: 'Helvetica', sans-serif; padding: 20px; color: ${Colors.text.primary}; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
            .restaurant-name { font-size: 20px; font-weight: bold; margin: 0; }
            .info { font-size: 12px; margin-top: 3px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 20px; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { text-align: left; border-bottom: 1px solid #000; padding: 8px 0; font-size: 10px; }
            td { padding: 8px 0; border-bottom: 1px dotted #CCC; font-size: 12px; }
            .amount-col { text-align: right; }
            .totals { margin-left: auto; width: 200px; font-size: 12px; }
            .total-row { display: flex; justify-content: space-between; padding: 4px 0; }
            .grand-total { border-top: 1px solid #000; margin-top: 10px; padding-top: 10px; font-weight: bold; font-size: 14px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="restaurant-name">${rName}</h1>
            <p class="info">${rAddr}</p>
            <p class="info">Phone: ${rPhone}</p>
            ${gst ? `<p class="info">GST: ${gst}</p>` : ""}
          </div>
          <div class="meta">
            <div>
                <b>Invoice #:</b> INV-${inv.id?.slice(-6).toUpperCase()}<br/>
                <b>Order #:</b> ${inv.orderNumber}<br/>
                <b>Table:</b> ${inv.tableNumber === "takeaway" ? "Takeaway" : `Table ${inv.tableNumber}`}
            </div>
            <div style="text-align: right">
                <b>Date:</b> ${formatDate(inv.completedAt || inv.createdAt)}<br/>
                <b>Time:</b> ${new Date(inv.completedAt || inv.createdAt).toLocaleTimeString()}<br/>
                ${inv.customerName ? `<b>Customer:</b> ${inv.customerName}` : ""}
            </div>
          </div>
          <table>
            <thead>
              <tr><th>ITEM</th><th style="text-align:center">QTY</th><th class="amount-col">TOTAL</th></tr>
            </thead>
            <tbody>
              ${(inv.items || [])
                .map(
                  (item) => `
                <tr>
                  <td>${item.name}</td>
                  <td style="text-align:center">${item.quantity}</td>
                  <td class="amount-col">₹${(item.price * item.quantity).toFixed(2)}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
          </table>
          <div class="totals">
            <div class="total-row"><span>Subtotal</span><span>${formatCurrency(inv.subtotal)}</span></div>
            ${inv.discount > 0 ? `<div class="total-row"><span>Discount</span><span>-${formatCurrency(inv.discount)}</span></div>` : ""}
            <div class="total-row"><span>Service Charge</span><span>${formatCurrency(inv.serviceCharge)}</span></div>
            <div class="total-row"><span>GST (${gstR}%)</span><span>${formatCurrency(inv.tax)}</span></div>
            <div class="total-row grand-total"><span>Total Paid</span><span>${formatCurrency(inv.total)}</span></div>
          </div>
          <div style="text-align: center; margin-top: 30px; font-size: 11px;">
            <p>Payment: ${inv.paymentMethod?.toUpperCase()}</p>
            <p>Thank you for choosing us! visit us again</p>
          </div>
        </body>
      </html>
    `;
  };

  const handlePrint = async (inv) => {
    try {
      const html = generateInvoiceHTML(inv);
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      alert("Failed to print invoice");
    }
  };

  const renderInvoiceDetail = () => {
    if (!selectedInvoice) return null;
    const inv = selectedInvoice;
    const rName = settings.restaurantName || inv.restaurantName || "RESTAURANT";
    const rAddr =
      settings.address || inv.restaurantAddress || "No Address Provided";
    const rPhone = settings.phone || inv.restaurantPhone || "N/A";
    const gst = settings.gstNumber || inv.gstNumber || "";
    const gstR = settings.gstRate || inv.gstRate || 18;

    return (
      <Modal visible={isModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Invoice Details</Text>
                <Text style={styles.modalSubtitle}>
                  Order #{inv.orderNumber}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsModalVisible(false)}
                style={styles.closeBtn}
              >
                <X size={24} color={Colors.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              <View style={styles.receiptHeader}>
                <Text style={styles.restaurantName}>{rName}</Text>
                <Text style={styles.restaurantInfo}>{rAddr}</Text>
                <Text style={styles.restaurantInfo}>Phone: {rPhone}</Text>
                {gst && <Text style={styles.restaurantInfo}>GST: {gst}</Text>}
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Invoice ID</Text>
                  <Text style={styles.detailValue}>
                    INV-{inv.id?.slice(-6).toUpperCase()}
                  </Text>
                </View>
                <View style={[styles.detailItem, { alignItems: "flex-end" }]}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(inv.completedAt || inv.createdAt)}
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Table</Text>
                  <Text style={styles.detailValue}>
                    {inv.tableNumber === "takeaway"
                      ? "Takeaway"
                      : `Table ${inv.tableNumber}`}
                  </Text>
                </View>
                {inv.customerName && (
                  <View style={[styles.detailItem, { alignItems: "flex-end" }]}>
                    <Text style={styles.detailLabel}>Customer</Text>
                    <Text style={styles.detailValue}>{inv.customerName}</Text>
                  </View>
                )}
              </View>

              <View style={styles.itemTable}>
                {inv.items?.map((item, idx) => (
                  <View key={idx} style={styles.tableRow}>
                    <View style={{ flex: 2 }}>
                      <Text style={styles.tableCellText}>{item.name}</Text>
                      <Text
                        style={{
                          fontSize: Theme.typography.fontSizes.tiny,
                          color: Colors.text.muted,
                        }}
                      >
                        ₹{item.price.toFixed(2)} x {item.quantity}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.tableCellText,
                        { flex: 1, textAlign: "right" },
                      ]}
                    >
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.divider} />

              <View style={styles.billingSection}>
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>Subtotal</Text>
                  <Text style={styles.billValue}>
                    {formatCurrency(inv.subtotal)}
                  </Text>
                </View>
                {inv.discount > 0 && (
                  <View style={styles.billRow}>
                    <Text style={styles.billLabel}>Discount</Text>
                    <Text style={[styles.billValue, { color: Colors.error }]}>
                      -{formatCurrency(inv.discount)}
                    </Text>
                  </View>
                )}
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>Service Charge</Text>
                  <Text style={styles.billValue}>
                    {formatCurrency(inv.serviceCharge)}
                  </Text>
                </View>
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>GST (${gstR}%)</Text>
                  <Text style={styles.billValue}>
                    {formatCurrency(inv.tax)}
                  </Text>
                </View>
                <View style={[styles.billRow, styles.grandTotalRow]}>
                  <Text style={styles.grandTotalLabel}>Total Paid</Text>
                  <Text style={styles.grandTotalValue}>
                    {formatCurrency(inv.total)}
                  </Text>
                </View>
              </View>

              <View style={styles.paymentBadgeContainer}>
                <View
                  style={[
                    styles.paymentBadge,
                    {
                      backgroundColor:
                        PAYMENT_METHODS[inv.paymentMethod]?.bg || "#F1F5F9",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.paymentBadgeText,
                      {
                        color:
                          PAYMENT_METHODS[inv.paymentMethod]?.color ||
                          Colors.text.secondary,
                      },
                    ]}
                  >
                    PAID VIA {inv.paymentMethod?.toUpperCase() || "CASH"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.modalPrintBtn}
                onPress={() => handlePrint(inv)}
              >
                <Download size={18} color={Colors.text.white} />
                <Text style={styles.modalPrintBtnText}>Print Invoice</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.safeArea}>
      <ScreenHeader variant="home" />

      <View style={styles.filterSection}>
        {/* Range Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedMonth === "all" && styles.filterChipActive,
            ]}
            onPress={() => setSelectedMonth("all")}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedMonth === "all" && styles.filterChipTextActive,
              ]}
            >
              All Months
            </Text>
          </TouchableOpacity>
          {availableMonths.map((m) => (
            <TouchableOpacity
              key={m.value}
              style={[
                styles.filterChip,
                selectedMonth === m.value && styles.filterChipActive,
              ]}
              onPress={() => setSelectedMonth(m.value)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedMonth === m.value && styles.filterChipTextActive,
                ]}
              >
                {m.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Payment Method Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterBar}
        >
          <TouchableOpacity
            style={[
              styles.filterChip,
              selectedMethod === "all" && styles.filterChipActive,
            ]}
            onPress={() => setSelectedMethod("all")}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedMethod === "all" && styles.filterChipTextActive,
              ]}
            >
              All Methods
            </Text>
          </TouchableOpacity>
          {Object.entries(PAYMENT_METHODS).map(([key, value]) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.filterChip,
                selectedMethod === key && styles.filterChipActive,
              ]}
              onPress={() => setSelectedMethod(key)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedMethod === key && styles.filterChipTextActive,
                ]}
              >
                {value.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ListSkeleton count={6} />
      ) : (
        <FlatList
          data={groupedData}
          keyExtractor={(item) => item.date}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Receipt size={60} color={Colors.text.muted} />
              <Text style={styles.emptyText}>No Invoices Found</Text>
            </View>
          }
          renderItem={({ item: group }) => (
            <View style={styles.dateGroup}>
              <View style={styles.groupHeader}>
                <View style={styles.groupTitleRow}>
                  <View style={styles.groupIconBox}>
                    <Calendar size={18} color={Colors.primary} />
                  </View>
                  <View>
                    <Text style={styles.groupDate}>
                      {new Date(group.date).toLocaleDateString("en-US", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </Text>
                    <Text style={styles.groupSub}>
                      {group.items.length} Invoices
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.groupTotal}>
                    ₹{group.total.toFixed(2)}
                  </Text>
                  <Text style={styles.groupTotalLabel}>Daily Total</Text>
                </View>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalGroupScroll}
              >
                {group.items.map((invoice) => {
                  const method =
                    PAYMENT_METHODS[invoice.paymentMethod] ||
                    PAYMENT_METHODS.cash;
                  return (
                    <TouchableOpacity
                      key={invoice.id}
                      style={styles.cardHorizontal}
                      onPress={() => openInvoice(invoice)}
                    >
                      <View style={styles.cardMain}>
                        <View>
                          <View style={styles.invHeaderRow}>
                            <View style={styles.statusDot} />
                            <Text style={styles.invoiceNumSmall}>
                              INV-{invoice.id?.slice(-4).toUpperCase()}
                            </Text>
                            <View
                              style={[
                                styles.methodBadge,
                                {
                                  backgroundColor: method.bg,
                                  marginLeft: "auto",
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.methodBadgeText,
                                  { color: method.color },
                                ]}
                              >
                                {method.label}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.amountSmall}>
                            ₹{(invoice.total || 0).toFixed(0)}
                          </Text>

                          <View style={styles.infoRowSmall}>
                            <Receipt size={10} color={Colors.info} />
                            <Text style={styles.infoTextSmall}>
                              {invoice.orderNumber}
                            </Text>
                          </View>
                          <View style={styles.infoRowSmall}>
                            <MapPin size={10} color={Colors.warning} />
                            <Text style={styles.infoTextSmall}>
                              {invoice.tableNumber === "takeaway"
                                ? "TA"
                                : `T${invoice.tableNumber}`}
                            </Text>
                          </View>
                          {invoice.customerName && (
                            <View style={styles.infoRowSmall}>
                              <User size={10} color={Colors.accent} />
                              <Text style={styles.infoTextSmall}>
                                {invoice.customerName}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.cardFooter}>
                          <View style={styles.timeBox}>
                            <Clock size={10} color={Colors.text.muted} />
                            <Text style={styles.timeText}>
                              {new Date(
                                invoice.completedAt || invoice.createdAt,
                              ).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </Text>
                          </View>
                          <TouchableOpacity
                            style={styles.printMiniBtn}
                            onPress={() => handlePrint(invoice)}
                          >
                            <Download size={14} color={SLATE_BLUE} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        />
      )}
      {renderInvoiceDetail()}
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.surface },
  statsSection: { height: 130, paddingVertical: 10 },
  statsScroll: { paddingHorizontal: 16, gap: 12, alignItems: "center" },
  statCard: {
    width: 160,
    height: 100,
    borderRadius: Theme.borderRadius.xl,
    padding: 16,
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
  },
  cardDecoration: {
    position: "absolute",
    top: -15,
    right: -15,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  statInfo: { zIndex: 1 },
  statLabelLight: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: "rgba(255,255,255,0.7)",
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
  statValLight: {
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.white,
    marginTop: 4,
  },
  statSubLight: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: "rgba(255,255,255,0.6)",
    marginTop: 2,
  },
  statIconBox: { position: "absolute", bottom: 10, right: 10, opacity: 0.15 },

  filterSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    borderRadius: Theme.borderRadius.md,
    height: 40,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: Theme.typography.fontSizes.sm,
    marginLeft: 8,
    color: Colors.primary,
  },
  filterBar: { marginBottom: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.xl,
    backgroundColor: Colors.background,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.text.secondary,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  filterChipTextActive: { color: Colors.text.white },

  list: { paddingBottom: 120 },
  dateGroup: { marginBottom: 20 },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: `${Colors.info}0D`,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: `${Colors.info}1A`,
  },
  groupTitleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  groupIconBox: {
    width: 40,
    height: 40,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.sm,
  },
  groupDate: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  groupSub: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  groupTotal: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  groupTotalLabel: { fontSize: 10, color: SLATE_BLUE, fontWeight: "700" },

  horizontalGroupScroll: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
  },
  cardHorizontal: {
    width: 160,
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Theme.shadows.sm,
  },
  cardMain: {
    padding: 14,
    flex: 1,
    justifyContent: "space-between",
  },
  invHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  invoiceNumSmall: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  amountSmall: {
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.success,
    marginBottom: 10,
  },
  badgeRow: { marginBottom: 8 },
  methodBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20 },
  methodBadgeText: { fontSize: 9, fontWeight: "700" },
  infoRowSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  infoTextSmall: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.background,
  },
  timeBox: { flexDirection: "row", alignItems: "center", gap: 4 },
  timeText: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  printMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: Theme.borderRadius.sm,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  empty: { alignItems: "center", paddingTop: 80 },
  emptyText: {
    fontSize: 16,
    fontWeight: "800",
    color: Colors.text.muted,
    marginTop: 16,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: `${Colors.primary}B3`,
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    height: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  modalTitle: {
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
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
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  modalScroll: { padding: 24, paddingBottom: 40 },
  receiptHeader: { alignItems: "center", marginBottom: 20 },
  restaurantName: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    marginBottom: 6,
  },
  restaurantInfo: {
    fontSize: Theme.typography.fontSizes.base,
    color: Colors.text.secondary,
    textAlign: "center",
    marginBottom: 2,
  },
  divider: { height: 1, backgroundColor: Colors.divider, marginVertical: 20 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  detailItem: { flex: 1 },
  detailLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.muted,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  detailValue: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  itemTable: { marginTop: 10 },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.background,
    alignItems: "center",
  },
  tableCellText: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  billingSection: { marginTop: 10, gap: 10 },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  billLabel: {
    fontSize: Theme.typography.fontSizes.base,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  billValue: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  grandTotalRow: {
    marginTop: 10,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: Colors.divider,
  },
  grandTotalLabel: {
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  grandTotalValue: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.success,
  },
  paymentBadgeContainer: { alignItems: "center", marginTop: 32 },
  paymentBadge: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 15,
  },
  paymentBadgeText: { fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  modalPrintBtn: {
    marginTop: 40,
    height: 55,
    backgroundColor: NAVY,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  modalPrintBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
});
