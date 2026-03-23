import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { LineChart } from "react-native-chart-kit";
import { Dimensions } from "react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { where, orderBy, Timestamp } from "firebase/firestore";
import { useAuth } from "../hooks/useAuth";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  IndianRupee,
  Receipt,
  CheckCircle2,
  TableProperties,
  FileBarChart,
  ClipboardList,
  Users,
  ShoppingBag,
  ChefHat,
  LayoutDashboard,
  Bell,
  Trophy,
  Package,
  Clock,
  MapPin,
  ShoppingCart,
  Timer,
  Eye,
  AlertTriangle,
  Info,
} from "lucide-react-native";

const NAVY = "#011739";

const { width } = Dimensions.get("window");

export const DashboardScreen = () => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { firebaseServiceStatus } = useFirebaseService();
  const [dateFilter, setDateFilter] = useState("today");
  const [stats, setStats] = useState({
    revenue: 0,
    activeOrdersCount: 0,
    tablesOccupied: 0,
    completedOrders: 0,
  });

  // Calculate start date based on filter
  const getStartDate = () => {
    const now = new Date();
    const start = new Date();
    switch (dateFilter) {
      case "today":
        start.setHours(0, 0, 0, 0);
        break;
      case "week":
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        break;
      case "month":
        start.setMonth(now.getMonth() - 1);
        start.setHours(0, 0, 0, 0);
        break;
      case "year":
        start.setFullYear(now.getFullYear() - 1);
        start.setHours(0, 0, 0, 0);
        break;
      case "all":
        return new Date(0); // Epoch
    }
    return start;
  };

  const startDate = getStartDate();

  // Data Fetching - use Timestamp for Firestore query
  const { data: orders = [] } = useFirestoreCollection("orders", [
    where("createdAt", ">=", Timestamp.fromDate(startDate)),
    orderBy("createdAt", "desc"),
  ]);

  const { data: activeOrders = [] } = useFirestoreCollection("orders", [
    where("status", "in", ["submitted", "preparing", "ready"]),
  ]);

  const { data: allTables = [] } = useFirestoreCollection("tables");

  // All-time orders for top selling items (unaffected by date filter)
  const { data: allOrders = [] } = useFirestoreCollection("orders", [
    orderBy("createdAt", "desc"),
  ]);

  // Stats Calculation
  useEffect(() => {
    const completedPaid = orders.filter(
      (o) => o.paymentStatus === "paid" && o.status === "completed",
    );
    const revenue = completedPaid.reduce((sum, o) => sum + (o.total || 0), 0);

    const occupiedTables = new Set(
      activeOrders
        .filter(
          (o) =>
            o.tableNumber &&
            o.tableNumber !== "takeaway" &&
            o.tableNumber !== "delivery" &&
            !isNaN(Number(o.tableNumber)),
        )
        .map((o) => o.tableNumber),
    );

    setStats({
      revenue,
      activeOrdersCount: activeOrders.length,
      tablesOccupied: occupiedTables.size,
      completedOrders: completedPaid.length,
    });
  }, [orders, activeOrders, dateFilter]);

  // Prepare chart data based on selected time period
  const chartData = useMemo(() => {
    if (!orders) return { labels: [], revenue: [], orders: [] };

    const dataMap = {};
    let periods = [];

    const now = new Date();

    if (dateFilter === "today") {
      for (let i = 0; i < 24; i += 3) {
        const d = new Date();
        d.setHours(i, 0, 0, 0);
        const label = d.toLocaleTimeString("en-IN", {
          hour: "numeric",
          hour12: true,
        });
        periods.push({ key: i, label });
        dataMap[i] = { revenue: 0, orders: 0 };
      }

      orders.forEach((order) => {
        if (order.paymentStatus !== "paid") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const hour = d.getHours();
        const bucket = Math.floor(hour / 3) * 3;
        if (dataMap[bucket] !== undefined) {
          // Fix: Check for existence, not truthiness of 0
          dataMap[bucket].revenue += order.total || 0;
          dataMap[bucket].orders += 1;
        }
      });
    } else if (dateFilter === "week") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = d.toISOString().split("T")[0];
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        periods.push({ key, label });
        dataMap[key] = { revenue: 0, orders: 0 };
      }
      orders.forEach((order) => {
        if (order.paymentStatus !== "paid") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const key = d.toISOString().split("T")[0];
        if (dataMap[key]) {
          dataMap[key].revenue += order.total || 0;
          dataMap[key].orders += 1;
        }
      });
    } else if (dateFilter === "month") {
      // One data point per day for the last 30 days (matching Restro reference)
      // Create all 30 daily periods; show label only every 5th day to avoid crowding
      for (let i = 30; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = d.toISOString().split("T")[0];
        // Show label every 5th day from the end (i is 0, 5, 10, 15, 20, 25, 30)
        const label =
          i % 5 === 0
            ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
            : "";
        periods.push({ key, label });
        dataMap[key] = { revenue: 0, orders: 0 };
      }
      orders.forEach((order) => {
        if (order.paymentStatus !== "paid") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const key = d.toISOString().split("T")[0];
        if (dataMap[key] !== undefined) {
          dataMap[key].revenue += order.total || 0;
          dataMap[key].orders += 1;
        }
      });
    } else {
      // 'year' or 'all'
      const yearMap = {};
      orders.forEach((order) => {
        if (order.paymentStatus !== "paid") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const year = d.getFullYear();
        if (!yearMap[year]) {
          yearMap[year] = { revenue: 0, orders: 0 };
        }
        yearMap[year].revenue += order.total || 0;
        yearMap[year].orders += 1;
      });

      const sortedYears = Object.keys(yearMap).sort(
        (a, b) => parseInt(a) - parseInt(b),
      );
      periods = sortedYears.map((year) => ({
        key: year,
        label: year.toString(),
      }));
      periods.forEach((p) => {
        dataMap[p.key] = yearMap[p.key];
      });
    }

    return {
      labels: periods.map((p) => p.label),
      revenue: periods.map((p) => dataMap[p.key]?.revenue || 0),
      orders: periods.map((p) => dataMap[p.key]?.orders || 0),
    };
  }, [orders, dateFilter]);

  const topSellingItems = useMemo(() => {
    const itemSales = {};
    allOrders.forEach((order) => {
      if (
        order.status === "completed" &&
        order.paymentStatus === "paid" &&
        order.items
      ) {
        order.items.forEach((item) => {
          if (itemSales[item.name]) {
            itemSales[item.name].quantity += item.quantity;
            itemSales[item.name].revenue += item.price * item.quantity;
          } else {
            itemSales[item.name] = {
              name: item.name,
              quantity: item.quantity,
              revenue: item.price * item.quantity,
            };
          }
        });
      }
    });

    return Object.values(itemSales)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5); // Top 5 items
  }, [allOrders]);

  const statCards = [
    {
      label: "Revenue",
      value: `₹${stats.revenue.toFixed(0)}`,
      Icon: IndianRupee,
      bg: "#DCFCE7",
      color: "#16A34A",
      sub: `${dateFilter.toUpperCase()} Sales`,
    },
    {
      label: "Active Orders",
      value: `${stats.activeOrdersCount}`,
      Icon: Receipt,
      bg: "#DBEAFE",
      color: "#2563EB",
      sub: "Right Now",
    },
    {
      label: "Completed",
      value: `${stats.completedOrders}`,
      Icon: CheckCircle2,
      bg: "#EDE9FE",
      color: "#7C3AED",
      sub: "Successful",
    },
    {
      label: "Tables",
      value: `${stats.tablesOccupied}/${allTables.length || 0}`,
      Icon: TableProperties,
      bg: "#FEF3C7",
      color: "#D97706",
      sub: "Occupied",
    },
  ];

  const quickLinks = [
    {
      label: "Reports",
      Icon: FileBarChart,
      screen: "Reports",
      color: "#6366F1",
    },
    {
      label: "Inventory",
      Icon: ClipboardList,
      screen: "Inventory",
      color: "#10B981",
    },
    { label: "Staff", Icon: Users, screen: "Staff", color: "#F59E0B" },
    { label: "Invoices", Icon: Receipt, screen: "Orders", color: "#EF4444" },
    { label: "Kitchen", Icon: ChefHat, screen: "Kitchen", color: "#8B5CF6" },
  ];

  const filters = ["today", "week", "month", "all"];

  const insets = useSafeAreaInsets();

  return (
    <View style={styles.safeArea}>
      <ScreenHeader home variant="home" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Service Period Alert Banner */}
        {firebaseServiceStatus.status !== "active" && (
          <TouchableOpacity
            style={[
              styles.alertBanner,
              {
                backgroundColor:
                  firebaseServiceStatus.status === "expired"
                    ? "#FEF2F2"
                    : "#FFFBEB",
                borderColor:
                  firebaseServiceStatus.status === "expired"
                    ? "#FECACA"
                    : "#FDE68A",
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Settings")}
          >
            <View style={styles.alertBannerContent}>
              {firebaseServiceStatus.status === "expired" ? (
                <AlertTriangle size={20} color="#DC2626" />
              ) : (
                <Info size={20} color="#D97706" />
              )}
              <View style={styles.alertBannerTextContainer}>
                <Text
                  style={[
                    styles.alertBannerTitle,
                    {
                      color:
                        firebaseServiceStatus.status === "expired"
                          ? "#991B1B"
                          : "#92400E",
                    },
                  ]}
                >
                  {firebaseServiceStatus.status === "expired"
                    ? "Service Expired"
                    : "Service Disabled"}
                </Text>
                <Text
                  style={[
                    styles.alertBannerSub,
                    {
                      color:
                        firebaseServiceStatus.status === "expired"
                          ? "#B91C1C"
                          : "#B45309",
                    },
                  ]}
                >
                  {firebaseServiceStatus.status === "expired"
                    ? "Data syncing is paused. Tap to view details."
                    : "Data layout is disabled. Tap to view details."}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* Date Filter Tabs */}
        <View style={styles.filterContainer}>
          {filters.map((f) => (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterTab,
                dateFilter === f && styles.filterTabActive,
              ]}
              onPress={() => setDateFilter(f)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  dateFilter === f && styles.filterTabTextActive,
                ]}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {statCards.map((s) => (
            <View
              key={s.label}
              style={[styles.statCard, { backgroundColor: s.bg }]}
            >
              <View style={styles.statTop}>
                <View
                  style={[
                    styles.statIconBox,
                    { backgroundColor: s.color + "20" },
                  ]}
                >
                  <s.Icon size={18} color={s.color} />
                </View>
                <Text style={styles.statSub}>{s.sub}</Text>
              </View>
              <Text style={[styles.statValue, { color: s.color }]}>
                {s.value}
              </Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Revenue Chart */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>Revenue Trend</Text>
          <View style={styles.chartCard}>
            <LineChart
              data={{
                labels: chartData.labels,
                datasets: [
                  {
                    data:
                      chartData.revenue.length > 0 ? chartData.revenue : [0],
                    color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`, // NAVY
                    strokeWidth: 3,
                  },
                ],
              }}
              width={width - 48} // padding
              height={180}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: "4",
                  strokeWidth: "2",
                  stroke: "#fff",
                },
                propsForBackgroundLines: {
                  strokeDasharray: "", // solid background lines
                  stroke: "#F1F5F9",
                },
              }}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          </View>
        </View>

        {/* Orders Trend Chart */}
        <View style={[styles.chartSection, { marginTop: 12 }]}>
          <Text style={styles.sectionTitle}>Orders Trend</Text>
          <View
            style={[
              styles.chartCard,
              { borderColor: "#E2E8F0", backgroundColor: "#F8FAFC" },
            ]}
          >
            <LineChart
              data={{
                labels: chartData.labels,
                datasets: [
                  {
                    data: chartData.orders.length > 0 ? chartData.orders : [0],
                    color: (opacity = 1) => `rgba(22, 163, 74, ${opacity})`, // GREEN
                    strokeWidth: 3,
                  },
                ],
              }}
              width={width - 48}
              height={180}
              chartConfig={{
                backgroundColor: "#F8FAFC",
                backgroundGradientFrom: "#F8FAFC",
                backgroundGradientTo: "#F8FAFC",
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(22, 163, 74, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: "4",
                  strokeWidth: "2",
                  stroke: "#fff",
                },
                propsForBackgroundLines: {
                  strokeDasharray: "",
                  stroke: "#E2E8F0",
                },
              }}
              bezier
              style={{
                marginVertical: 8,
                borderRadius: 16,
              }}
            />
          </View>
        </View>

        {/* Active Orders Section */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Clock size={18} color="#EA580C" />
            <Text style={styles.sectionTitle}>Active Orders</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{activeOrders.length}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("Orders")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activeOrdersList}
        >
          {activeOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <ShoppingBag size={24} color="#94A3B8" />
              <Text style={styles.emptyText}>No active orders</Text>
            </View>
          ) : (
            activeOrders.map((order) => (
              <TouchableOpacity
                key={order.id}
                style={styles.orderCard}
                activeOpacity={0.7}
                onPress={() => navigation.navigate("Tables")}
              >
                <View style={styles.orderCardTop}>
                  <Text style={styles.orderNum}>
                    #{order.orderNumber || order.id.slice(-4)}
                  </Text>
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          order.status === "ready"
                            ? "#3B82F6"
                            : order.status === "preparing"
                              ? "#F59E0B"
                              : "#EF4444",
                      },
                    ]}
                  />
                </View>

                <View style={styles.orderInfoRow}>
                  <MapPin size={12} color="#64748B" />
                  <Text style={styles.orderTable} numberOfLines={1}>
                    {order.tableNumber
                      ? `Table ${order.tableNumber}`
                      : "Takeaway"}
                  </Text>
                </View>

                <View style={styles.orderInfoRow}>
                  <ShoppingCart size={12} color="#64748B" />
                  <Text style={styles.orderItems}>
                    {order.items?.length || 0} items
                  </Text>
                </View>

                <View style={styles.orderInfoRow}>
                  <Timer size={12} color="#64748B" />
                  <Text style={styles.orderTime}>
                    {order.createdAt?.toDate
                      ? order.createdAt.toDate().toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : new Date(order.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        order.status === "ready"
                          ? "#DBEAFE"
                          : order.status === "preparing"
                            ? "#FEF3C7"
                            : "#FEE2E2",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      {
                        color:
                          order.status === "ready"
                            ? "#1E40AF"
                            : order.status === "preparing"
                              ? "#92400E"
                              : "#991B1B",
                      },
                    ]}
                  >
                    {(order.status || "pending").toUpperCase()}
                  </Text>
                </View>

                <View style={styles.orderCardFooter}>
                  <Text style={styles.orderTotal}>
                    ₹{(order.total || 0).toFixed(0)}
                  </Text>
                  <TouchableOpacity
                    style={styles.viewBtn}
                    onPress={() => navigation.navigate("Tables")}
                  >
                    <Eye size={14} color="#fff" />
                    <Text style={styles.viewBtnText}>View</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>

        {/* Top Selling Products */}
        <View style={[styles.sectionHeader, { marginTop: 24 }]}>
          <View style={styles.sectionTitleRow}>
            <Trophy size={18} color="#F59E0B" />
            <Text style={styles.sectionTitle}>Top Products</Text>
          </View>
        </View>

        <View style={styles.topItemsCard}>
          {topSellingItems.length === 0 ? (
            <View style={styles.emptyItems}>
              <Package size={32} color="#CBD5E1" />
              <Text style={styles.emptyText}>No sales data available</Text>
            </View>
          ) : (
            topSellingItems.map((item, index) => (
              <View
                key={item.name}
                style={[
                  styles.itemRow,
                  index === topSellingItems.length - 1 && {
                    borderBottomWidth: 0,
                  },
                ]}
              >
                <View
                  style={[
                    styles.rankBadge,
                    index === 0 && styles.rank1,
                    index === 1 && styles.rank2,
                  ]}
                >
                  <Text style={styles.rankText}>{index + 1}</Text>
                </View>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemSales}>{item.quantity} sold</Text>
                </View>
                <Text style={styles.itemRevenue}>
                  ₹{item.revenue.toFixed(0)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  content: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 120,
    backgroundColor: "#F8FAFC",
  },
  alertBanner: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  alertBannerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  alertBannerTextContainer: {
    flex: 1,
  },
  alertBannerTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 2,
  },
  alertBannerSub: {
    fontSize: 12,
    fontWeight: "500",
  },

  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#011739",
  },

  filterContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  chartSection: {
    marginBottom: 24,
  },
  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 3,
    alignItems: "center",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  filterTabActive: {
    backgroundColor: NAVY,
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },
  filterTabTextActive: {
    color: "#fff",
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },
  statCard: {
    width: "48%",
    borderRadius: 12,
    padding: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  statTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statSub: {
    fontSize: 8,
    fontWeight: "800",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statValue: { fontSize: 24, fontWeight: "800" },
  statLabel: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "600",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  countBadge: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#475569",
  },
  seeAll: {
    fontSize: 14,
    fontWeight: "700",
    color: NAVY,
  },

  activeOrdersList: {
    paddingRight: 16,
    gap: 12,
  },
  orderCard: {
    width: 200,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  orderCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  orderNum: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  orderInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  orderTable: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  orderItems: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  orderTime: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  statusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 8,
    marginBottom: 12,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  orderCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    paddingTop: 10,
  },
  orderTotal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#16A34A",
  },
  viewBtn: {
    backgroundColor: "#011739",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  viewBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  emptyCard: {
    width: 250,
    height: 120,
    backgroundColor: "#F8FAFC",
    borderRadius: 20,
    borderStyle: "dashed",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "600",
  },

  topItemsCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  emptyItems: {
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rank1: { backgroundColor: "#FEF3C7" },
  rank2: { backgroundColor: "#F1F5F9" },
  rankText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#475569",
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  itemSales: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "500",
  },
  itemRevenue: {
    fontSize: 15,
    fontWeight: "800",
    color: NAVY,
  },

  // Quick Links
  quickSection: {
    marginTop: 24,
    marginBottom: 20,
  },
  quickScroll: {
    paddingRight: 20,
    gap: 15,
    paddingTop: 12,
  },
  quickItem: {
    alignItems: "center",
    width: 65,
  },
  quickCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    marginBottom: 8,
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    textAlign: "center",
  },
});
