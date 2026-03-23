import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Dimensions,
} from "react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { orderBy, where } from "firebase/firestore";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import {
  Receipt,
  Search,
  Calendar,
  CreditCard,
  Banknote,
  QrCode,
  Smartphone,
  TrendingUp,
  X,
  User,
  MapPin,
  Clock,
  Info,
  Download,
  Eye,
  ChevronRight,
  Filter,
} from "lucide-react-native";
import { ScreenHeader } from "../components/layout/ScreenHeader";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const NAVY = "#011739";
const SLATE_BLUE = "#5271A3";

const PAYMENT_METHODS = {
  cash: { icon: Banknote, label: "Cash", color: "#16A34A", bg: "#DCFCE7" },
  card: { icon: CreditCard, label: "Card", color: "#2563EB", bg: "#DBEAFE" },
  upi: { icon: QrCode, label: "UPI", color: "#8B5CF6", bg: "#EDE9FE" },
  wallet: {
    icon: Smartphone,
    label: "Digital Wallet",
    color: "#EA580C",
    bg: "#FFEDD5",
  },
};

const DATE_RANGES = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
];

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
  const stats = useMemo(() => {
    const total = filteredInvoices.reduce(
      (sum, inv) => sum + (inv.total || 0),
      0,
    );
    const cashCount = filteredInvoices.filter(
      (inv) => inv.paymentMethod === "cash",
    ).length;
    return {
      count: filteredInvoices.length,
      revenue: total,
      avg: filteredInvoices.length > 0 ? total / filteredInvoices.length : 0,
      cash: cashCount,
    };
  }, [filteredInvoices]);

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
            body { font-family: 'Helvetica', sans-serif; padding: 20px; color: #333; }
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
                <X size={24} color="#64748B" />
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
                      <Text style={{ fontSize: 10, color: "#94A3B8" }}>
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
                    <Text style={[styles.billValue, { color: "#EF4444" }]}>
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
                          "#64748B",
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
                <Download size={18} color="#fff" />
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
        <ActivityIndicator
          style={{ marginTop: 40 }}
          color={NAVY}
          size="large"
        />
      ) : (
        <FlatList
          data={groupedData}
          keyExtractor={(item) => item.date}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Receipt size={60} color="#CBD5E1" />
              <Text style={styles.emptyText}>No Invoices Found</Text>
            </View>
          }
          renderItem={({ item: group }) => (
            <View style={styles.dateGroup}>
              <View style={styles.groupHeader}>
                <View style={styles.groupTitleRow}>
                  <View style={styles.groupIconBox}>
                    <Calendar size={18} color="#011739" />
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
                            <Receipt size={10} color="#3B82F6" />
                            <Text style={styles.infoTextSmall}>
                              {invoice.orderNumber}
                            </Text>
                          </View>
                          <View style={styles.infoRowSmall}>
                            <MapPin size={10} color="#F59E0B" />
                            <Text style={styles.infoTextSmall}>
                              {invoice.tableNumber === "takeaway"
                                ? "TA"
                                : `T${invoice.tableNumber}`}
                            </Text>
                          </View>
                          {invoice.customerName && (
                            <View style={styles.infoRowSmall}>
                              <User size={10} color="#8B5CF6" />
                              <Text style={styles.infoTextSmall}>
                                {invoice.customerName}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.cardFooter}>
                          <View style={styles.timeBox}>
                            <Clock size={10} color="#94A3B8" />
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
  safeArea: { flex: 1, backgroundColor: "#fff" },
  statsSection: { height: 130, paddingVertical: 10 },
  statsScroll: { paddingHorizontal: 16, gap: 12, alignItems: "center" },
  statCard: {
    width: 160,
    height: 100,
    borderRadius: 20,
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
    fontSize: 10,
    color: "rgba(255,255,255,0.7)",
    fontWeight: "800",
  },
  statValLight: {
    fontSize: 20,
    fontWeight: "900",
    color: "#fff",
    marginTop: 4,
  },
  statSubLight: { fontSize: 10, color: "rgba(255,255,255,0.6)", marginTop: 2 },
  statIconBox: { position: "absolute", bottom: 10, right: 10, opacity: 0.15 },

  filterSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 12,
    borderRadius: 10,
    height: 40,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 13, marginLeft: 8, color: NAVY },
  filterBar: { marginBottom: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 15,
    backgroundColor: "#F8FAFC",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  filterChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  filterChipText: { color: "#64748B", fontSize: 12, fontWeight: "700" },
  filterChipTextActive: { color: "#fff" },

  list: { paddingBottom: 120 },
  dateGroup: { marginBottom: 20 },
  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "rgba(82, 113, 163, 0.05)",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(82, 113, 163, 0.1)",
  },
  groupTitleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  groupIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  groupDate: { fontSize: 14, fontWeight: "900", color: NAVY },
  groupSub: { fontSize: 11, color: SLATE_BLUE, fontWeight: "600" },
  groupTotal: { fontSize: 18, fontWeight: "900", color: NAVY },
  groupTotalLabel: { fontSize: 10, color: SLATE_BLUE, fontWeight: "700" },

  horizontalGroupScroll: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 14,
  },
  cardHorizontal: {
    width: 160,
    backgroundColor: "#fff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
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
    backgroundColor: "#16A34A",
  },
  invoiceNumSmall: { fontSize: 12, fontWeight: "800", color: "#1E293B" },
  amountSmall: {
    fontSize: 22,
    fontWeight: "900",
    color: "#16A34A",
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
  infoTextSmall: { fontSize: 11, color: "#64748B", fontWeight: "600" },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F8FAFC",
  },
  timeBox: { flexDirection: "row", alignItems: "center", gap: 4 },
  timeText: { fontSize: 10, color: "#94A3B8", fontWeight: "700" },
  printMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },

  empty: { alignItems: "center", paddingTop: 80 },
  emptyText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#94A3B8",
    marginTop: 16,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(1, 23, 57, 0.7)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    height: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalTitle: { fontSize: 20, fontWeight: "900", color: NAVY },
  modalSubtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "600",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  modalScroll: { padding: 24, paddingBottom: 40 },
  receiptHeader: { alignItems: "center", marginBottom: 20 },
  restaurantName: {
    fontSize: 24,
    fontWeight: "900",
    color: NAVY,
    marginBottom: 6,
  },
  restaurantInfo: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 2,
  },
  divider: { height: 1, backgroundColor: "#F1F5F9", marginVertical: 20 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  detailItem: { flex: 1 },
  detailLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  detailValue: { fontSize: 15, fontWeight: "700", color: "#1E293B" },
  itemTable: { marginTop: 10 },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F8FAFC",
    alignItems: "center",
  },
  tableCellText: { fontSize: 14, fontWeight: "700", color: "#334155" },
  billingSection: { marginTop: 10, gap: 10 },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  billLabel: { fontSize: 14, color: "#64748B", fontWeight: "600" },
  billValue: { fontSize: 14, fontWeight: "700", color: "#1E293B" },
  grandTotalRow: {
    marginTop: 10,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: "#F1F5F9",
  },
  grandTotalLabel: { fontSize: 18, fontWeight: "900", color: NAVY },
  grandTotalValue: { fontSize: 24, fontWeight: "900", color: "#16A34A" },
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
  modalPrintBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
