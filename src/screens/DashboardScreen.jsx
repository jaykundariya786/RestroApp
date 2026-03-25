import { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { LineChart } from "react-native-chart-kit";
import { Dimensions } from "react-native";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { where, orderBy, Timestamp } from "firebase/firestore";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  IndianRupee,
  Receipt,
  CheckCircle2,
  TableProperties,
  ShoppingBag,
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

import { Theme, Colors } from "../theme";

const { width } = Dimensions.get("window");

export const DashboardScreen = () => {
  const navigation = useNavigation();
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
        if (order.status === "cancelled") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const hour = d.getHours();
        const bucket = Math.floor(hour / 3) * 3;
        if (dataMap[bucket] !== undefined) {
          if (order.paymentStatus === "paid") {
            dataMap[bucket].revenue += order.total || 0;
          }
          dataMap[bucket].orders += 1;
        }
      });
    } else if (dateFilter === "week") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = d.toLocaleDateString("en-CA");
        const label = d.toLocaleDateString("en-IN", { weekday: "short" });
        periods.push({ key, label });
        dataMap[key] = { revenue: 0, orders: 0 };
      }
      orders.forEach((order) => {
        if (order.status === "cancelled") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const key = d.toLocaleDateString("en-CA");
        if (dataMap[key]) {
          if (order.paymentStatus === "paid") {
            dataMap[key].revenue += order.total || 0;
          }
          dataMap[key].orders += 1;
        }
      });
    } else if (dateFilter === "month") {
      // One data point per day for the last 30 days (matching Restro reference)
      // Create all 30 daily periods; show label only every 5th day to avoid crowding
      for (let i = 30; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const key = d.toLocaleDateString("en-CA");
        // Show label every 5th day from the end (i is 0, 5, 10, 15, 20, 25, 30)
        const label =
          i % 5 === 0
            ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
            : "";
        periods.push({ key, label });
        dataMap[key] = { revenue: 0, orders: 0 };
      }
      orders.forEach((order) => {
        if (order.status === "cancelled") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const key = d.toLocaleDateString("en-CA");
        if (dataMap[key] !== undefined) {
          if (order.paymentStatus === "paid") {
            dataMap[key].revenue += order.total || 0;
          }
          dataMap[key].orders += 1;
        }
      });
    } else {
      // 'year' or 'all'
      const yearMap = {};
      orders.forEach((order) => {
        if (order.status === "cancelled") return;
        const d = order.createdAt?.toDate
          ? order.createdAt.toDate()
          : new Date(order.createdAt);
        const year = d.getFullYear();
        if (!yearMap[year]) {
          yearMap[year] = { revenue: 0, orders: 0 };
        }
        if (order.paymentStatus === "paid") {
          yearMap[year].revenue += order.total || 0;
        }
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
      bg: Colors.status.tables.available.bg,
      color: Colors.success,
      sub: `${dateFilter.toUpperCase()} Sales`,
    },
    {
      label: "Active Orders",
      value: `${stats.activeOrdersCount}`,
      Icon: Receipt,
      bg: Colors.status.tables.occupied.bg,
      color: Colors.info,
      sub: "Right Now",
    },
    {
      label: "Completed",
      value: `${stats.completedOrders}`,
      Icon: CheckCircle2,
      bg: Colors.status.tables.eating.bg,
      color: Colors.accent,
      sub: "Successful",
    },
    {
      label: "Tables",
      value: `${stats.tablesOccupied}/${allTables.length || 0}`,
      Icon: TableProperties,
      bg: Colors.status.tables.ordering.bg,
      color: Colors.warning,
      sub: "Occupied",
    },
  ];

  const filters = ["today", "week", "month", "all"];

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
                    ? Colors.status.tables.billing.bg
                    : Colors.status.tables.ordering.bg,
                borderColor:
                  firebaseServiceStatus.status === "expired"
                    ? `${Colors.error}33`
                    : `${Colors.warning}33`,
              },
            ]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate("Settings")}
          >
            <View style={styles.alertBannerContent}>
              {firebaseServiceStatus.status === "expired" ? (
                <AlertTriangle size={20} color={Colors.error} />
              ) : (
                <Info size={20} color={Colors.warning} />
              )}
              <View style={styles.alertBannerTextContainer}>
                <Text
                  style={[
                    styles.alertBannerTitle,
                    {
                      color:
                        firebaseServiceStatus.status === "expired"
                          ? "#991B1B"
                          : Colors.status.orders.pending.text,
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
                          : Colors.status.orders.preparing.text,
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
                    color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`, // Colors.primary
                    strokeWidth: 3,
                  },
                ],
              }}
              width={width - 48} // padding
              height={180}
              chartConfig={{
                backgroundColor: Colors.surface,
                backgroundGradientFrom: Colors.surface,
                backgroundGradientTo: Colors.surface,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`, // Colors.primary
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`, // Colors.text.secondary
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: "4",
                  strokeWidth: "2",
                  stroke: Colors.text.white,
                },
                propsForBackgroundLines: {
                  strokeDasharray: "", // solid background lines
                  stroke: Colors.divider,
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
              {
                borderColor: Colors.border,
                backgroundColor: Colors.background,
              },
            ]}
          >
            <LineChart
              data={{
                labels: chartData.labels,
                datasets: [
                  {
                    data: chartData.orders.length > 0 ? chartData.orders : [0],
                    color: (opacity = 1) => `rgba(22, 163, 74, ${opacity})`, // Colors.success
                    strokeWidth: 3,
                  },
                ],
              }}
              width={width - 48}
              height={180}
              chartConfig={{
                backgroundColor: Colors.background,
                backgroundGradientFrom: Colors.background,
                backgroundGradientTo: Colors.background,
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(22, 163, 74, ${opacity})`, // Colors.success
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`, // Colors.text.secondary
                style: {
                  borderRadius: 16,
                },
                propsForDots: {
                  r: "4",
                  strokeWidth: "2",
                  stroke: Colors.text.white,
                },
                propsForBackgroundLines: {
                  strokeDasharray: "",
                  stroke: Colors.border,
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
            <Clock size={18} color={Colors.warning} />
            <Text style={styles.sectionTitle}>Active Orders</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{activeOrders.length}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("Orders")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={activeOrders}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.activeOrdersList}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <ShoppingBag size={24} color={Colors.text.muted} />
              <Text style={styles.emptyText}>No active orders</Text>
            </View>
          }
          renderItem={({ item: order }) => (
            <TouchableOpacity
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
                          ? Colors.status.orders.ready.text
                          : order.status === "preparing"
                            ? Colors.status.orders.preparing.text
                            : Colors.error,
                    },
                  ]}
                />
              </View>

              <View style={styles.orderInfoRow}>
                <MapPin size={12} color={Colors.text.secondary} />
                <Text style={styles.orderTable} numberOfLines={1}>
                  {order.tableNumber
                    ? `Table ${order.tableNumber}`
                    : "Takeaway"}
                </Text>
              </View>

              <View style={styles.orderInfoRow}>
                <ShoppingCart size={12} color={Colors.text.secondary} />
                <Text style={styles.orderItems}>
                  {order.items?.length || 0} items
                </Text>
              </View>

              <View style={styles.orderInfoRow}>
                <Timer size={12} color={Colors.text.secondary} />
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
                        ? Colors.status.orders.submitted.bg
                        : order.status === "preparing"
                          ? Colors.status.orders.preparing.bg
                          : Colors.status.tables.billing.bg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color:
                        order.status === "ready"
                          ? Colors.status.orders.submitted.text
                          : order.status === "preparing"
                            ? Colors.status.orders.preparing.text
                            : Colors.error,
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
                <View style={styles.viewBtn}>
                  <Eye size={14} color={Colors.text.white} />
                  <Text style={styles.viewBtnText}>View</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />

        {/* Top Selling Products */}
        <View style={[styles.sectionHeader, { marginTop: 16 }]}>
          <View style={styles.sectionTitleRow}>
            <Trophy size={18} color={Colors.warning} />
            <Text style={styles.sectionTitle}>Top Products</Text>
          </View>
        </View>

        <View style={styles.topItemsCard}>
          {topSellingItems.length === 0 ? (
            <View style={styles.emptyItems}>
              <Package size={32} color={Colors.text.muted} />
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
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: {
    flexGrow: 1,
    paddingBottom: 120,
    paddingVertical: Theme.spacing.xl,
    backgroundColor: Colors.background,
  },
  alertBanner: {
    padding: Theme.spacing.lg,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    marginBottom: Theme.spacing.xl,
    ...Theme.shadows.sm,
    marginHorizontal: Theme.spacing.xl,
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
    borderRadius: Theme.borderRadius.lg,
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
    borderRadius: Theme.borderRadius.xs,
    backgroundColor: Colors.error,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },

  filterContainer: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: Theme.spacing.xs,
    marginBottom: Theme.spacing.xl,
    borderWidth: 1,
    marginHorizontal: Theme.spacing.xl,
    borderColor: Colors.border,
    ...Theme.shadows.xs,
  },
  chartSection: {
    marginBottom: 24,
    marginHorizontal: Theme.spacing.xl,
  },
  chartCard: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    padding: Theme.spacing.md,
    marginTop: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Theme.shadows.md,
    alignItems: "center",
  },
  filterTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  filterTabActive: {
    backgroundColor: Colors.primary,
  },
  filterTabText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.secondary,
  },
  filterTabTextActive: {
    color: Colors.text.white,
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
    marginHorizontal: Theme.spacing.xl,
  },
  statCard: {
    width: "48%",
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.divider,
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
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
  statLabel: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.semibold,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    marginHorizontal: Theme.spacing.xl,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  countBadge: {
    backgroundColor: Colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countBadgeText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
  },
  seeAll: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.primary,
  },
  activeOrdersList: {
    gap: 12,
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.xl,
    paddingBottom: Theme.spacing.sm,
  },
  orderCard: {
    width: 200,
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Theme.shadows.sm,
  },
  orderCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  orderNum: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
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
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  orderItems: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  orderTime: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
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
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
  },
  orderCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 10,
  },
  orderTotal: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.success,
  },
  viewBtn: {
    backgroundColor: Colors.primary,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.borderRadius.md,
  },
  viewBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  emptyCard: {
    width: 250,
    height: 120,
    backgroundColor: Colors.background,
    borderRadius: Theme.borderRadius.xxl,
    borderStyle: "dashed",
    borderWidth: 1.5,
    borderColor: Colors.text.muted,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  emptyText: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },

  topItemsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
    marginHorizontal: Theme.spacing.xl,
    ...Theme.shadows.sm,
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
    borderBottomColor: Colors.divider,
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.divider,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Theme.spacing.md,
  },
  rank1: { backgroundColor: Colors.status.tables.ordering.bg },
  rank2: { backgroundColor: Colors.divider },
  rankText: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.secondary,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  itemSales: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  itemRevenue: {
    fontSize: Theme.typography.fontSizes.md,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
  },
});
