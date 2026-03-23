import { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  FileBarChart,
  TrendingUp,
  ShoppingBag,
  PieChart as PieIcon,
  Activity,
  IndianRupee,
  Clock,
  Package,
  TrendingDown,
  CreditCard,
} from "lucide-react-native";
import { LineChart } from "react-native-chart-kit";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const NAVY = "#011739";
const SLATE_BLUE = "#5271A3";

const CATEGORY_MAPPING = {
  Pizza: ["pizza", "margherita", "pepperoni", "hawaiian", "supreme"],
  Appetizers: [
    "wings",
    "nachos",
    "mozzarella",
    "sticks",
    "appetizer",
    "starter",
  ],
  "Main Courses": [
    "chicken",
    "burger",
    "steak",
    "salmon",
    "beef",
    "pork",
    "lamb",
    "main",
    "fish",
    "chips",
  ],
  Desserts: [
    "cheesecake",
    "cake",
    "ice cream",
    "dessert",
    "chocolate",
    "brownie",
    "cookie",
    "pudding",
    "pie",
  ],
  Beverages: [
    "coca",
    "coffee",
    "juice",
    "drink",
    "tea",
    "soda",
    "cola",
    "water",
    "lemonade",
    "smoothie",
    "shake",
    "beer",
    "wine",
  ],
};

const categorizeItem = (itemName) => {
  const name = itemName.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_MAPPING)) {
    if (keywords.some((keyword) => name.includes(keyword))) return category;
  }
  return "Other";
};

const getItemTag = (qty) => {
  if (qty > 30)
    return { label: "Best seller", color: "#8B5CF6", bg: "#F5F3FF" };
  if (qty > 15) return { label: "Popular", color: "#10B981", bg: "#ECFDF5" };
  if (qty > 5) return { label: "Moderate", color: "#3B82F6", bg: "#EFF6FF" };
  if (qty > 0) return { label: "Low demand", color: "#F59E0B", bg: "#FFFBEB" };
  return { label: "No sales", color: "#6B7280", bg: "#F3F4F6" };
};

const PERIODS = [
  { id: "today", label: "Today" },
  { id: "7days", label: "7 Days" },
  { id: "30days", label: "30 Days" },
  { id: "90days", label: "90 Days" },
];

export const ReportsScreen = () => {
  const [selectedPeriod, setSelectedPeriod] = useState("7days");

  // Fetch all required data
  const { data: orders = [], loading: ordersLoading } =
    useFirestoreCollection("orders");
  const { data: invoices = [], loading: invoicesLoading } =
    useFirestoreCollection("invoices");
  const { data: inventoryItems = [] } =
    useFirestoreCollection("inventoryItems");
  const { data: stockTransactions = [] } =
    useFirestoreCollection("stockTransactions");
  const { data: categories = [] } = useFirestoreCollection("categories");
  const { data: menuItems = [] } = useFirestoreCollection("menuItems");
  const [activeReportCat, setActiveReportCat] = useState("");

  const isLoading = ordersLoading || invoicesLoading;

  // Date Range Logic
  const dateRange = useMemo(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    let from = new Date();

    switch (selectedPeriod) {
      case "today":
        from = new Date(today);
        from.setHours(0, 0, 0, 0);
        break;
      case "7days":
        from = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000);
        from.setHours(0, 0, 0, 0);
        break;
      case "30days":
        from = new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000);
        from.setHours(0, 0, 0, 0);
        break;
      case "90days":
        from = new Date(today.getTime() - 89 * 24 * 60 * 60 * 1000);
        from.setHours(0, 0, 0, 0);
        break;
    }
    return { from, to: today };
  }, [selectedPeriod]);

  // Filtering Data Client-Side
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const d = o.createdAt?.toDate
        ? o.createdAt.toDate()
        : new Date(o.createdAt);
      return d >= dateRange.from && d <= dateRange.to;
    });
  }, [orders, dateRange]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const d = inv.completedAt
        ? new Date(inv.completedAt)
        : new Date(inv.createdAt);
      return d >= dateRange.from && d <= dateRange.to;
    });
  }, [invoices, dateRange]);

  // Statistics Calculation
  const stats = useMemo(() => {
    const completed = filteredOrders.filter((o) => o.status === "completed");
    const revenue = completed.reduce((sum, o) => sum + (o.total || 0), 0);
    const avg = completed.length > 0 ? revenue / completed.length : 0;

    // Growth Calculation (v/s previous period)
    const periodLength = dateRange.to.getTime() - dateRange.from.getTime();
    const prevFrom = new Date(dateRange.from.getTime() - periodLength);
    const prevOrders = orders.filter((o) => {
      const d = o.createdAt?.toDate
        ? o.createdAt.toDate()
        : new Date(o.createdAt);
      return d >= prevFrom && d < dateRange.from && o.status === "completed";
    });
    const prevRevenue = prevOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const growth =
      prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;

    // Inventory cost logic
    const periodInTransactions = stockTransactions.filter((t) => {
      if (t.type !== "IN") return false;
      const d = t.createdAt?.toDate
        ? t.createdAt.toDate()
        : new Date(t.createdAt);
      return d >= dateRange.from && d <= dateRange.to;
    });
    const totalInventoryCost = periodInTransactions.reduce((sum, t) => {
      const item = inventoryItems.find((i) => i.id === t.itemId);
      return sum + t.quantity * (item?.unitCost || 0);
    }, 0);

    // Insights
    const topItem = (() => {
      const counts = {};
      completed.forEach((o) =>
        o.items?.forEach(
          (i) => (counts[i.name] = (counts[i.name] || 0) + i.quantity),
        ),
      );
      const top = Object.entries(counts).sort(([, a], [, b]) => b - a)[0];
      return top ? top[0] : "None";
    })();

    const peakHour = (() => {
      const hrs = {};
      filteredOrders.forEach((o) => {
        const date = o.createdAt?.toDate
          ? o.createdAt.toDate()
          : new Date(o.createdAt);
        const hr = date.getHours();
        hrs[hr] = (hrs[hr] || 0) + 1;
      });
      const peak = Object.entries(hrs).sort(([, a], [, b]) => b - a)[0];
      return peak ? `${peak[0]}:00` : "N/A";
    })();

    return {
      revenue,
      completedCount: completed.length,
      avg,
      growth,
      netProfit: revenue - totalInventoryCost,
      inventoryCost: totalInventoryCost,
      topItem,
      peakHour,
      totalOrders: filteredOrders.length,
    };
  }, [filteredOrders, orders, dateRange, stockTransactions, inventoryItems]);

  // Category wise top sellers
  // Redistribution & Detailed Category Stats
  const properlyOrganizedStats = useMemo(() => {
    const rawStats = {};

    // Initialize with ALL menu items to ensure zero-sales items are visible
    menuItems.forEach((item) => {
      const cat = item.category || "Other";
      if (!rawStats[cat]) rawStats[cat] = {};
      rawStats[cat][item.name] = {
        name: item.name,
        qty: 0,
        revenue: 0,
        price: item.price,
      };
    });

    filteredOrders.forEach((order) => {
      if (order.status !== "completed") return;
      order.items?.forEach((item) => {
        const cat = item.category || "Other";
        const baseCat = rawStats[cat] ? cat : "Other";
        if (!rawStats[baseCat]) rawStats[baseCat] = {};
        if (!rawStats[baseCat][item.name])
          rawStats[baseCat][item.name] = {
            name: item.name,
            qty: 0,
            revenue: 0,
            price: item.price,
          };
        rawStats[baseCat][item.name].qty += item.quantity;
        rawStats[baseCat][item.name].revenue += item.price * item.quantity;
      });
    });

    const organized = {};
    categories.forEach((c) => (organized[c.name] = {}));
    if (!organized["Other"]) organized["Other"] = {};

    // First pass: Direct matches
    Object.keys(rawStats).forEach((cat) => {
      if (organized[cat]) organized[cat] = rawStats[cat];
      else organized["Other"] = { ...organized["Other"], ...rawStats[cat] };
    });

    // Second pass: Redistribute "Other" using keywords
    if (organized["Other"]) {
      const others = { ...organized["Other"] };
      Object.values(others).forEach((item) => {
        const properCat = categorizeItem(item.name);
        if (properCat !== "Other" && organized[properCat]) {
          organized[properCat][item.name] = {
            ...item,
            ...(organized[properCat][item.name] || {}),
          };
          if (organized[properCat][item.name].qty === 0) {
            organized[properCat][item.name] = item;
          } else {
            organized[properCat][item.name].qty += item.qty;
            organized[properCat][item.name].revenue += item.revenue;
          }
          delete organized["Other"][item.name];
        }
      });
    }

    return Object.entries(organized)
      .map(([cat, items]) => {
        const itemList = Object.values(items).sort((a, b) => b.qty - a.qty);
        const totalRev = itemList.reduce((sum, i) => sum + i.revenue, 0);
        return {
          category: cat,
          items: itemList,
          totalRevenue: totalRev,
          topItem: itemList[0],
        };
      })
      .filter((c) => c.totalRevenue > 0 || c.category !== "Other")
      .sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [filteredOrders, categories, menuItems]);

  const reportCategories = useMemo(() => {
    return properlyOrganizedStats.map((s) => s.category);
  }, [properlyOrganizedStats]);

  useEffect(() => {
    if (
      reportCategories.length > 0 &&
      !reportCategories.includes(activeReportCat)
    ) {
      setActiveReportCat(reportCategories[0]);
    }
  }, [reportCategories, activeReportCat]);

  const displayStats = useMemo(() => {
    return properlyOrganizedStats.filter((s) => s.category === activeReportCat);
  }, [properlyOrganizedStats, activeReportCat]);

  // Payment Method Analysis
  const paymentStats = useMemo(() => {
    const methods = {};
    filteredInvoices.forEach((inv) => {
      const m = inv.paymentMethod || "Unknown";
      if (!methods[m]) methods[m] = { count: 0, amount: 0 };
      methods[m].count++;
      methods[m].amount += inv.totalAmount || inv.total || 0;
    });
    const total = Object.values(methods).reduce((s, x) => s + x.amount, 0);
    return Object.entries(methods)
      .map(([method, data]) => ({
        method,
        ...data,
        percentage: total > 0 ? (data.amount / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredInvoices]);

  const trendData = useMemo(() => {
    const days =
      selectedPeriod === "today" ? 1 : selectedPeriod === "7days" ? 7 : 30;
    const labels = [];
    const revenueData = [];
    const profitData = [];
    const costData = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toISOString().split("T")[0];
      labels.push(d.toLocaleDateString("en-US", { weekday: "narrow" }));

      const dayOrders = filteredOrders.filter(
        (o) =>
          o.status === "completed" &&
          (o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt))
            .toISOString()
            .split("T")[0] === key,
      );

      const dayRev = dayOrders.reduce((sum, o) => sum + (o.total || 0), 0);

      const dayCost = stockTransactions
        .filter(
          (t) =>
            t.type === "IN" &&
            (t.createdAt?.toDate ? t.createdAt.toDate() : new Date(t.createdAt))
              .toISOString()
              .split("T")[0] === key,
        )
        .reduce((sum, t) => {
          const item = inventoryItems.find((i) => i.id === t.itemId);
          return sum + t.quantity * (item?.unitCost || 0);
        }, 0);

      revenueData.push(dayRev);
      profitData.push(dayRev - dayCost);
      costData.push(dayCost);
    }

    const revenueChart = {
      labels,
      datasets: [
        {
          data: revenueData.length > 0 ? revenueData : [0],
          color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`,
          strokeWidth: 3,
        },
      ],
    };

    const profitChart = {
      labels,
      datasets: [
        {
          data: profitData.length > 0 ? profitData : [0],
          color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
          strokeWidth: 3,
        },
      ],
    };

    const costChart = {
      labels,
      datasets: [
        {
          data: costData.length > 0 ? costData : [0],
          color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
          strokeWidth: 3,
        },
      ],
    };

    return { revenueChart, profitChart, costChart };
  }, [
    filteredOrders,
    selectedPeriod,
    stockTransactions,
    inventoryItems,
    menuItems,
  ]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={NAVY} />
      </View>
    );
  }

  return (
    <View style={styles.safeArea}>
      <ScreenHeader
        variant="secondary"
        title="Business Analytics"
        subtitle="Track your restaurant's performance"
        showBackButton={true}
        showBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Period Selector */}
        <View style={styles.filterContainer}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.periodChip,
                selectedPeriod === p.id && styles.periodChipActive,
              ]}
              onPress={() => setSelectedPeriod(p.id)}
            >
              <Text
                style={[
                  styles.periodText,
                  selectedPeriod === p.id && styles.periodTextActive,
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {/* Total Sales Card */}
          <View
            style={[
              styles.statCard,
              { backgroundColor: "#DCFCE7", width: "100%" },
            ]}
          >
            <View style={styles.statTop}>
              <View
                style={[styles.statIconBox, { backgroundColor: "#16A34A20" }]}
              >
                <IndianRupee size={18} color="#16A34A" />
              </View>
              <View style={styles.growthBadge}>
                {stats.growth >= 0 ? (
                  <TrendingUp size={12} color="#16A34A" />
                ) : (
                  <TrendingDown size={12} color="#EF4444" />
                )}
                <Text
                  style={[
                    styles.growthText,
                    { color: stats.growth >= 0 ? "#16A34A" : "#EF4444" },
                  ]}
                >
                  {Math.abs(stats.growth).toFixed(1)}%
                </Text>
              </View>
            </View>
            <Text
              style={[styles.statValue, { color: "#16A34A", fontSize: 28 }]}
            >
              ₹{stats.revenue.toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>TOTAL SALES</Text>
          </View>

          {/* COGS Card */}
          <View style={[styles.statCard, { backgroundColor: "#FFF7ED" }]}>
            <View style={styles.statTop}>
              <View
                style={[styles.statIconBox, { backgroundColor: "#F9731620" }]}
              >
                <Package size={18} color="#F97316" />
              </View>
              <Text style={styles.statSub}>Sales Cost</Text>
            </View>
            <Text style={[styles.statValue, { color: "#F97316" }]}>
              ₹{stats.inventoryCost.toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>COST OF GOODS</Text>
          </View>

          {/* AVG Order Card */}
          <View style={[styles.statCard, { backgroundColor: "#F5F3FF" }]}>
            <View style={styles.statTop}>
              <View
                style={[styles.statIconBox, { backgroundColor: "#8B5CF620" }]}
              >
                <Activity size={18} color="#8B5CF6" />
              </View>
              <Text style={styles.statSub}>Per Order</Text>
            </View>
            <Text style={[styles.statValue, { color: "#8B5CF6" }]}>
              ₹{stats.avg.toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>AVG ORDER</Text>
          </View>
        </View>

        {/* Insights Section */}
        <View style={styles.insightsGrid}>
          <View style={styles.insightBox}>
            <View style={styles.insightIcon}>
              <Clock size={18} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.insightLabel}>PEAK HOUR</Text>
              <Text style={styles.insightValue}>{stats.peakHour}</Text>
            </View>
          </View>
        </View>
        {/* Charts */}
        <View style={styles.chartSection}>
          <View style={styles.sectionHeader}>
            <TrendingUp size={20} color={NAVY} />
            <Text style={styles.sectionTitle}>Revenue Trend</Text>
          </View>
          <View style={[styles.chartCard, { backgroundColor: "#fff" }]}>
            <LineChart
              data={trendData.revenueChart}
              width={SCREEN_WIDTH - 64}
              height={180}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                color: (opacity = 1) => `rgba(1, 23, 57, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                decimalPlaces: 0,
                propsForDots: { r: "4", strokeWidth: "2", stroke: "#fff" },
                propsForBackgroundLines: { stroke: "#F1F5F9" },
              }}
              bezier
              style={styles.chart}
            />
          </View>
        </View>

        <View style={styles.chartSection}>
          <View style={styles.sectionHeader}>
            <FileBarChart size={20} color="#10B981" />
            <Text style={styles.sectionTitle}>Profit Trend</Text>
          </View>
          <View style={[styles.chartCard, { backgroundColor: "#fff" }]}>
            <LineChart
              data={trendData.profitChart}
              width={SCREEN_WIDTH - 64}
              height={180}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                decimalPlaces: 0,
                propsForDots: { r: "4", strokeWidth: "2", stroke: "#fff" },
                propsForBackgroundLines: { stroke: "#F1F5F9" },
              }}
              bezier
              style={styles.chart}
            />
          </View>
        </View>

        <View style={styles.chartSection}>
          <View style={styles.sectionHeader}>
            <Package size={20} color="#F97316" />
            <Text style={styles.sectionTitle}>Inventory Cost Trend</Text>
          </View>
          <View style={[styles.chartCard, { backgroundColor: "#fff" }]}>
            <LineChart
              data={trendData.costChart}
              width={SCREEN_WIDTH - 64}
              height={180}
              chartConfig={{
                backgroundColor: "#fff",
                backgroundGradientFrom: "#fff",
                backgroundGradientTo: "#fff",
                color: (opacity = 1) => `rgba(249, 115, 22, ${opacity})`,
                labelColor: (opacity = 1) => `rgba(100, 116, 139, ${opacity})`,
                decimalPlaces: 0,
                propsForDots: { r: "4", strokeWidth: "2", stroke: "#fff" },
                propsForBackgroundLines: { stroke: "#F1F5F9" },
              }}
              bezier
              style={styles.chart}
            />
          </View>
        </View>

        {/* Payment Methods Breakdown */}
        <View style={styles.paymentSection}>
          <View style={styles.sectionHeader}>
            <CreditCard size={20} color={NAVY} />
            <Text style={styles.sectionTitle}>Payment Distribution</Text>
          </View>
          <View style={styles.paymentContainer}>
            {paymentStats.map((ps, idx) => (
              <View key={ps.method} style={styles.paymentCard}>
                <View style={styles.paymentContent}>
                  <View style={styles.payHeader}>
                    <Text style={styles.payName}>{ps.method}</Text>
                    <Text style={styles.payPercent}>
                      {ps.percentage.toFixed(1)}%
                    </Text>
                  </View>
                  <Text style={styles.payAmount}>
                    ₹{ps.amount.toLocaleString()}
                  </Text>
                  <Text style={styles.payCount}>{ps.count} orders</Text>
                </View>
                <View style={styles.payProgress}>
                  <View
                    style={[
                      styles.payProgressFill,
                      {
                        width: `${ps.percentage}%`,
                        backgroundColor: ["#8B5CF6", "#3B82F6", "#10B981"][
                          idx % 3
                        ],
                      },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Category Performance */}
        <View style={styles.categorySection}>
          <View style={styles.sectionHeader}>
            <PieIcon size={20} color={NAVY} />
            <Text style={styles.sectionTitle}>Top Selling by Category</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryScroll}
          >
            {reportCategories.map((cat, index) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryCard,
                  activeReportCat === cat && styles.categoryCardActive,
                ]}
                onPress={() => setActiveReportCat(cat)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    activeReportCat === cat && styles.categoryTextActive,
                  ]}
                >
                  {cat}
                </Text>
                {activeReportCat === cat && <View style={styles.activeDot} />}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {displayStats.map((stat, idx) => {
            const colors = [
              "#3B82F6",
              "#10B981",
              "#F59E0B",
              "#F87171",
              "#8B5CF6",
            ];
            const accent = colors[idx % colors.length];
            return (
              <View
                key={stat.category}
                style={[styles.catCardBox, { borderTopColor: accent }]}
              >
                <View style={styles.catHeaderLarge}>
                  <Text style={[styles.catNameLarge, { color: accent }]}>
                    {stat.category}
                  </Text>
                  <Text style={styles.catRevLarge}>
                    ₹{stat.totalRevenue.toLocaleString()}
                  </Text>
                </View>

                <View style={styles.itemTable}>
                  {stat.items.slice(0, 5).map((item, iIndex) => {
                    const tag = getItemTag(item.qty);
                    return (
                      <View key={item.name} style={styles.itemRow}>
                        <View style={styles.itemMain}>
                          <Text style={styles.itemName}>{item.name}</Text>
                          <View
                            style={[
                              styles.tagBadge,
                              { backgroundColor: tag.bg },
                            ]}
                          >
                            <Text
                              style={[styles.tagText, { color: tag.color }]}
                            >
                              {tag.label}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.itemStats}>
                          <Text style={styles.itemQty}>{item.qty} sold</Text>
                          <Text style={styles.itemSum}>
                            ₹{item.revenue.toLocaleString()}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  loading: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
  },
  container: { padding: 20, paddingBottom: 40, backgroundColor: "#F8FAFC" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  titleText: { fontSize: 24, fontWeight: "900", color: NAVY },
  subtitleText: { fontSize: 13, color: "#64748B", marginTop: 4 },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  filterContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 4,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  periodChip: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  periodChipActive: { backgroundColor: NAVY },
  periodText: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  periodTextActive: { color: "#fff" },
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
  growthBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  growthText: { fontSize: 12, fontWeight: "800" },
  growthSub: { fontSize: 10, marginLeft: 2, fontWeight: "700" },
  insightsGrid: { flexDirection: "row", gap: 12, marginBottom: 24 },
  insightBox: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  insightIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  insightLabel: { fontSize: 9, fontWeight: "800", color: "#94A3B8" },
  insightValue: { fontSize: 14, fontWeight: "800", color: NAVY },
  chartSection: { marginBottom: 32 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: NAVY },
  chartCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 15,
  },
  chart: { borderRadius: 16, alignSelf: "center" },
  chartLegend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    marginTop: 10,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: {
    fontSize: 10,
    color: "rgba(0,0,0,0.7)",
    fontWeight: "700",
  },
  paymentSection: { marginBottom: 32 },
  paymentContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  paymentCard: {
    width: (SCREEN_WIDTH - 52) / 2,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  paymentContent: { gap: 4, marginBottom: 12 },
  payHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  payName: { fontSize: 13, fontWeight: "800", color: NAVY },
  payCount: { fontSize: 11, color: "#94A3B8", fontWeight: "600" },
  payAmount: { fontSize: 18, fontWeight: "900", color: NAVY },
  payPercent: { fontSize: 11, color: "#2563EB", fontWeight: "800" },
  payProgress: {
    height: 4,
    backgroundColor: "#F1F5F9",
    borderRadius: 2,
    overflow: "hidden",
  },
  payProgressFill: { height: "100%", borderRadius: 2 },
  categorySection: { marginBottom: 32 },
  categoryScroll: { paddingBottom: 16, gap: 10 },
  categoryCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    position: "relative",
    height: 40,
  },
  categoryCardActive: {
    backgroundColor: NAVY,
    borderColor: NAVY,
  },
  categoryText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  categoryTextActive: { color: "#fff" },
  activeDot: {
    position: "absolute",
    bottom: 4,
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#fff",
  },
  catCardBox: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 20,
    marginTop: 12,
    borderTopWidth: 4,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  catHeaderLarge: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  catNameLarge: { fontSize: 18, fontWeight: "900" },
  catRevLarge: { fontSize: 18, fontWeight: "900", color: NAVY },
  itemTable: { gap: 12 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemMain: { flex: 1, gap: 4 },
  itemName: { fontSize: 14, fontWeight: "700", color: NAVY },
  tagBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: { fontSize: 9, fontWeight: "800" },
  itemStats: { alignItems: "flex-end", gap: 2 },
  itemQty: { fontSize: 12, color: "#64748B", fontWeight: "600" },
  itemSum: { fontSize: 14, fontWeight: "800", color: NAVY },
  breakdownSection: { marginBottom: 32 },
  breakdownCard: {
    backgroundColor: "#F8FAFC",
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 12,
  },
  statusLabel: { width: 75, fontSize: 12, fontWeight: "700", color: "#64748B" },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: SLATE_BLUE,
    borderRadius: 4,
  },
  statusCount: {
    width: 25,
    fontSize: 12,
    fontWeight: "800",
    color: NAVY,
    textAlign: "right",
  },
});
