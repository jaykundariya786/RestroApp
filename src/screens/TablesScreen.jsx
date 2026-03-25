import { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  TextInput,
} from "react-native";
import {
  useFirestoreCollection,
  updateDocument,
  addDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import { orderBy, where } from "firebase/firestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  CheckCircle2,
  User,
  CreditCard,
  ShoppingCart,
  Utensils,
  Plus,
  Trash2,
  ShoppingBag,
  Truck,
  MapPin,
  Settings,
  QrCode,
  PlusCircle,
  X,
} from "lucide-react-native";
import { ListSkeleton } from "../components/ui/LayoutSkeletons";
import { useNavigation } from "@react-navigation/native";
import { Theme, Colors } from "../theme";
import QRCode from "react-native-qrcode-svg";

// Base URL of the Restro web order page (update this when deployed)
const RESTRO_BASE_URL = "http://localhost:3000";

const STATUS_CONFIG = {
  available: {
    label: "Available",
    color: Colors.status.tables.available.text,
    bg: Colors.status.tables.available.bg,
    icon: CheckCircle2,
  },
  occupied: {
    label: "Occupied",
    color: Colors.status.tables.occupied.text,
    bg: Colors.status.tables.occupied.bg,
    icon: User,
  },
  ordering: {
    label: "Ordering",
    color: Colors.status.tables.ordering.text,
    bg: Colors.status.tables.ordering.bg,
    icon: ShoppingCart,
  },
  eating: {
    label: "Eating",
    color: Colors.status.tables.eating.text,
    bg: Colors.status.tables.eating.bg,
    icon: Utensils,
  },
  billing: {
    label: "Billing",
    color: Colors.status.tables.billing.text,
    bg: Colors.status.tables.billing.bg,
    icon: CreditCard,
  },
};

export const TablesScreen = () => {
  const navigation = useNavigation();
  const [activeTab, setActiveTab] = useState("tables");
  const [selectedTable, setSelectedTable] = useState(null);
  const [isActionModalVisible, setIsActionModalVisible] = useState(false);
  const [isAddTableModalVisible, setIsAddTableModalVisible] = useState(false);
  const [isTakeawayModalVisible, setIsTakeawayModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Settings modal state
  const [isSettingsModalVisible, setIsSettingsModalVisible] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    number: "",
    size: "",
    location: "",
    notes: "",
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // QR modal state
  const [isQRModalVisible, setIsQRModalVisible] = useState(false);
  const [qrTable, setQrTable] = useState(null);

  // Takeaway modal state
  const [takeawayCustomerName, setTakeawayCustomerName] = useState("");
  const [takeawayPhone, setTakeawayPhone] = useState("");

  // Add Table form state
  const [addForm, setAddForm] = useState({
    number: "",
    size: "4",
    location: "Main Floor",
  });

  const { data: tables = [], loading } = useFirestoreCollection("tables", [
    orderBy("number", "asc"),
  ]);

  const { data: orders = [] } = useFirestoreCollection("orders", [
    where("status", "in", [
      "pending",
      "submitted",
      "preparing",
      "ready",
      "served",
    ]),
  ]);

  const { data: waiters = [] } = useFirestoreCollection("users", [
    where("role", "==", "waiter"),
  ]);

  const { data: locations = [] } = useFirestoreCollection("table_locations", [
    orderBy("name", "asc"),
  ]);

  // Auto-sync table status based on orders
  useEffect(() => {
    if (!tables.length || !orders) return;

    const syncStatuses = async () => {
      for (const table of tables) {
        const activeOrder = orders.find(
          (o) =>
            o.tableNumber === table.number.toString() &&
            ["pending", "submitted", "preparing", "ready", "served"].includes(
              o.status,
            ),
        );

        let expectedStatus = "available";
        if (activeOrder) {
          switch (activeOrder.status) {
            case "pending":
              expectedStatus = "ordering";
              break;
            case "submitted":
            case "preparing":
              expectedStatus = "occupied";
              break;
            case "ready":
            case "served":
              expectedStatus = "eating";
              break;
          }
        }

        if (table.status !== expectedStatus) {
          try {
            await updateDocument("tables", table.id, {
              status: expectedStatus,
              lastUpdated: new Date().toISOString(),
              currentOrderId: activeOrder?.id || null,
            });
          } catch (e) {
            console.error("Sync error for table", table.number, e);
          }
        }
      }
    };

    const timer = setTimeout(syncStatuses, 1500);
    return () => clearTimeout(timer);
  }, [tables, orders]);

  const handleTablePress = (table) => {
    setSelectedTable(table);
    setIsActionModalVisible(true);
  };

  const handleAddTable = async (tableData) => {
    try {
      await addDocument("tables", {
        ...tableData,
        status: "available",
        active: true,
        lastUpdated: new Date().toISOString(),
      });
      setIsAddTableModalVisible(false);
      Alert.alert("Success", `Table ${tableData.number} added successfully`);
    } catch (e) {
      console.error("Add table error", e);
      Alert.alert("Error", "Failed to add table");
    }
  };

  const handleOpenSettings = (table) => {
    setIsActionModalVisible(false);
    setSettingsForm({
      number: table.number?.toString() || "",
      size: table.size?.toString() || "",
      location: table.location || "",
      notes: table.notes || "",
    });
    setIsSettingsModalVisible(true);
  };

  const handleSaveSettings = async () => {
    if (!selectedTable) return;
    const num = parseInt(settingsForm.number);
    const size = parseInt(settingsForm.size);
    if (!num || num <= 0) {
      Alert.alert("Error", "Please enter a valid table number");
      return;
    }
    if (!size || size <= 0) {
      Alert.alert("Error", "Please enter a valid seat count");
      return;
    }
    setIsSavingSettings(true);
    try {
      await updateDocument("tables", selectedTable.id, {
        number: num,
        size,
        location: settingsForm.location.trim(),
        notes: settingsForm.notes.trim(),
        lastUpdated: new Date().toISOString(),
      });
      setIsSettingsModalVisible(false);
      Alert.alert("Success", `Table ${num} updated successfully`);
    } catch (e) {
      console.error("Update table error", e);
      Alert.alert("Error", "Failed to update table");
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleDeleteTable = async (table) => {
    Alert.alert(
      "Delete Table",
      `Are you sure you want to delete Table ${table.number}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDocument("tables", table.id);
              setIsSettingsModalVisible(false);
              Alert.alert("Deleted", `Table ${table.number} has been removed`);
            } catch (e) {
              console.error("Delete table error", e);
              Alert.alert("Error", "Failed to delete table");
            }
          },
        },
      ],
    );
  };

  const handleOpenQR = (table) => {
    setIsActionModalVisible(false);
    setQrTable(table);
    setIsQRModalVisible(true);
  };

  const handleCancelOrder = async (orderId, label = "Order") => {
    Alert.alert(
      "Cancel Order",
      `Are you sure you want to cancel ${label}? This cannot be undone.`,
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes, Cancel",
          style: "destructive",
          onPress: async () => {
            try {
              await updateDocument("orders", orderId, {
                status: "cancelled",
                cancelledAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              });
              setIsActionModalVisible(false);
              Alert.alert("Cancelled", "Order has been cancelled successfully");
            } catch (e) {
              console.error("Cancel order error", e);
              Alert.alert("Error", "Failed to cancel order");
            }
          },
        },
      ],
    );
  };

  const getActiveOrderForTable = (tableNumber) => {
    return orders.find(
      (o) =>
        o.tableNumber === tableNumber.toString() && o.status !== "completed",
    );
  };

  const getTakeawayOrders = () => {
    return orders.filter((o) => o.tableNumber === "takeaway");
  };

  const getNextTakeawayNumber = () => {
    const today = new Date().toDateString();
    const todaysTakeaways = getTakeawayOrders().filter(
      (o) => new Date(o.createdAt).toDateString() === today,
    );
    return todaysTakeaways.length + 1;
  };

  const getStatusCounts = () => {
    const counts = {
      available: 0,
      occupied: 0,
      takeaway: getTakeawayOrders().length,
    };
    tables.forEach((t) => {
      if (t.status === "available") counts.available++;
      else if (["occupied", "ordering", "eating", "billing"].includes(t.status))
        counts.occupied++;
    });
    return counts;
  };

  const stats = getStatusCounts();

  const groupedTables = tables.reduce((acc, table) => {
    const loc = table.location || "Main Floor";
    if (!acc[loc]) acc[loc] = [];
    acc[loc].push(table);
    return acc;
  }, {});

  return (
    <View style={styles.safeArea}>
      <ScreenHeader variant="home" />

      {/* Stat Cards */}
      <View style={styles.statsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScroll}
        >
          <View
            style={[
              styles.statCard,
              { backgroundColor: Colors.status.tables.available.bg },
            ]}
          >
            <CheckCircle2
              size={20}
              color={Colors.status.tables.available.text}
            />
            <Text style={styles.statValue}>{stats.available}</Text>
            <Text style={styles.statLabel}>Available</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: Colors.status.tables.occupied.bg },
            ]}
          >
            <User size={20} color={Colors.status.tables.occupied.text} />
            <Text style={styles.statValue}>{stats.occupied}</Text>
            <Text style={styles.statLabel}>Occupied</Text>
          </View>
          <View
            style={[
              styles.statCard,
              { backgroundColor: Colors.status.orders.submitted.bg },
            ]}
          >
            <ShoppingBag
              size={20}
              color={Colors.status.orders.submitted.text}
            />
            <Text style={styles.statValue}>{stats.takeaway}</Text>
            <Text style={styles.statLabel}>Takeaway</Text>
          </View>
        </ScrollView>
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "tables" && styles.activeTab]}
          onPress={() => setActiveTab("tables")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "tables" && styles.activeTabText,
            ]}
          >
            Dining Tables
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "takeaway" && { backgroundColor: Colors.orange },
          ]}
          onPress={() => setActiveTab("takeaway")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "takeaway" && styles.activeTabText,
            ]}
          >
            Takeaway
          </Text>
        </TouchableOpacity>
        {activeTab === "takeaway" ? (
          <TouchableOpacity
            style={[styles.addTableTabBtn, { backgroundColor: Colors.orange }]}
            onPress={() => setIsTakeawayModalVisible(true)}
          >
            <Plus size={20} color={Colors.text.white} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.addTableTabBtn}
            onPress={() => setIsAddTableModalVisible(true)}
          >
            <Plus size={20} color={Colors.text.white} />
          </TouchableOpacity>
        )}
      </View>

      <View style={{ flex: 1, backgroundColor: Colors.background }}>
        {loading ? (
          <ListSkeleton count={6} />
        ) : activeTab === "tables" ? (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {Object.entries(groupedTables).map(([location, locationTables]) => (
              <View key={location} style={styles.locationSection}>
                <View style={styles.locationHeader}>
                  <MapPin size={16} color={Colors.text.secondary} />
                  <Text style={styles.locationTitle}>{location}</Text>
                  <Text style={styles.locationCount}>
                    {locationTables.length} Tables
                  </Text>
                </View>
                <View style={styles.locationGrid}>
                  {locationTables.map((item) => {
                    const config =
                      STATUS_CONFIG[item.status] || STATUS_CONFIG.available;
                    const activeOrder = getActiveOrderForTable(item.number);
                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.smallCard,
                          !item.active && styles.cardInactive,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => handleTablePress(item)}
                      >
                        <View
                          style={[
                            styles.smallIconBox,
                            { backgroundColor: config.bg },
                          ]}
                        >
                          <config.icon size={20} color={config.color} />
                        </View>
                        <Text style={styles.smallTableName}>
                          T{item.number}
                        </Text>
                        <Text style={styles.smallTableSize}>
                          {item.size} Seats
                        </Text>
                        {activeOrder && (
                          <View style={styles.miniBadge}>
                            <Text style={styles.miniBadgeText}>
                              #{activeOrder.orderNumber?.slice(-3)}
                            </Text>
                          </View>
                        )}
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: config.color },
                          ]}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
          </ScrollView>
        ) : (
          // ── TAKEAWAY TAB ──
          <FlatList
            data={getTakeawayOrders()}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.takeawayColumnWrapper}
            contentContainerStyle={styles.takeawayList}
            renderItem={({ item }) => {
              const STATUS_COLORS = {
                submitted: {
                  bg: Colors.status.orders.submitted.bg,
                  border: Colors.status.orders.submitted.bg,
                  dot: Colors.status.orders.submitted.text,
                  text: Colors.status.orders.submitted.text,
                },
                preparing: {
                  bg: Colors.status.orders.preparing.bg,
                  border: Colors.status.orders.preparing.bg,
                  dot: Colors.status.orders.preparing.text,
                  text: Colors.status.orders.preparing.text,
                },
                pending: {
                  bg: Colors.status.orders.pending.bg,
                  border: Colors.status.orders.pending.bg,
                  dot: Colors.status.orders.pending.text,
                  text: Colors.status.orders.pending.text,
                },
                ready: {
                  bg: Colors.status.orders.ready.bg,
                  border: Colors.status.orders.ready.bg,
                  dot: Colors.status.orders.ready.text,
                  text: Colors.status.orders.ready.text,
                },
                served: {
                  bg: Colors.status.orders.served.bg,
                  border: Colors.status.orders.served.bg,
                  dot: Colors.status.orders.served.text,
                  text: Colors.status.orders.served.text,
                },
                completed: {
                  bg: Colors.status.orders.completed.bg,
                  border: Colors.status.orders.completed.bg,
                  dot: Colors.status.orders.completed.text,
                  text: Colors.status.orders.completed.text,
                },
              };
              const sc = STATUS_COLORS[item.status] || {
                text: Colors.text.secondary,
              };
              const tkaNum =
                item.takeawayNumber ||
                item.orderNumber?.replace(/^(TKA|ORD)-?/, "") ||
                "–";
              const createdTime = item.createdAt
                ? new Date(item.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
              const itemCount = item.items?.length || 0;

              return (
                <TouchableOpacity
                  style={[
                    styles.takeawayCard,
                    { backgroundColor: sc.bg, borderColor: sc.border },
                  ]}
                  activeOpacity={0.82}
                  onPress={() =>
                    navigation.navigate("Billing", {
                      orderId: item.id,
                      isTakeaway: true,
                    })
                  }
                >
                  {/* Header row */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={[styles.takeawayDot, { backgroundColor: sc.dot }]}
                    />
                    <Text style={[styles.takeawayOrderNum, { color: sc.text }]}>
                      TKA-{tkaNum}
                    </Text>
                    <View style={{ flex: 1 }} />
                    <View
                      style={[
                        styles.takeawayStatusBadge,
                        { backgroundColor: sc.border },
                      ]}
                    >
                      <Text
                        style={[styles.takeawayStatusText, { color: sc.text }]}
                      >
                        {item.status?.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  {/* Customer info */}
                  <Text style={styles.takeawayCustomerName} numberOfLines={1}>
                    {item.customerName || "Walk-in Customer"}
                  </Text>
                  {item.customerPhone ? (
                    <Text style={styles.takeawayPhone}>
                      📞 {item.customerPhone}
                    </Text>
                  ) : null}

                  {/* Meta row */}
                  <View style={styles.takeawayMeta}>
                    <Text style={styles.takeawayMetaText}>
                      🕐 {createdTime}
                    </Text>
                    <Text style={styles.takeawayMetaText}>
                      🍽 {itemCount} item{itemCount !== 1 ? "s" : ""}
                    </Text>
                    <Text style={[styles.takeawayValue, { color: sc.text }]}>
                      ₹{item.total?.toFixed(2)}
                    </Text>
                  </View>

                  {/* Cancel */}
                  <TouchableOpacity
                    style={styles.tkaDeleteBtn}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      handleCancelOrder(
                        item.id,
                        `Takeaway Order #${item.orderNumber}`,
                      );
                    }}
                  >
                    <Trash2 size={14} color={Colors.error} />
                    <Text style={styles.tkaDeleteText}>Cancel</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Truck size={48} color={Colors.text.muted} />
                <Text style={styles.emptyText}>No takeaway orders</Text>
                <Text style={styles.emptySubtext}>
                  Tap + to create a new takeaway order
                </Text>
                <TouchableOpacity
                  style={styles.addTakeawayBtn}
                  onPress={() => setIsTakeawayModalVisible(true)}
                >
                  <PlusCircle size={20} color={Colors.text.white} />
                  <Text style={styles.addTakeawayText}>New Takeaway</Text>
                </TouchableOpacity>
              </View>
            }
          />
        )}
      </View>

      {/* Takeaway Customer Info Modal */}
      <Modal
        visible={isTakeawayModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsTakeawayModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setIsTakeawayModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>New Takeaway</Text>
                <Text style={styles.modalSubtitle}>Enter customer details</Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsTakeawayModalVisible(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 14 }}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Customer Name *</Text>
                <TextInput
                  style={styles.inputField}
                  value={takeawayCustomerName}
                  onChangeText={setTakeawayCustomerName}
                  placeholder="e.g. Rahul Sharma"
                  placeholderTextColor="#94A3B8"
                  autoFocus
                />
              </View>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Phone (optional)</Text>
                <TextInput
                  style={styles.inputField}
                  value={takeawayPhone}
                  onChangeText={setTakeawayPhone}
                  placeholder="e.g. 9876543210"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { backgroundColor: Colors.orange, marginTop: 4 },
                ]}
                onPress={() => {
                  if (!takeawayCustomerName.trim()) {
                    Alert.alert("Required", "Please enter the customer name");
                    return;
                  }
                  const tkaNum = getNextTakeawayNumber();
                  setIsTakeawayModalVisible(false);
                  navigation.navigate("Menu", {
                    tableContext: {
                      id: "takeaway",
                      isTakeaway: true,
                      customerName: takeawayCustomerName.trim(),
                      customerPhone: takeawayPhone.trim(),
                      takeawayNumber: tkaNum,
                    },
                  });
                  setTakeawayCustomerName("");
                  setTakeawayPhone("");
                }}
              >
                <Text style={styles.primaryBtnText}>Start Order →</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal
        visible={isAddTableModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsAddTableModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setIsAddTableModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Table</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsAddTableModalVisible(false)}
              >
                <X size={20} color={Colors.text.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ gap: 16 }}>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Table Number *</Text>
                  <TextInput
                    style={styles.inputField}
                    value={addForm.number}
                    onChangeText={(v) =>
                      setAddForm((f) => ({ ...f, number: v }))
                    }
                    keyboardType="numeric"
                    placeholder="e.g. 12"
                    placeholderTextColor={Colors.text.muted}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Seat Capacity *</Text>
                  <TextInput
                    style={styles.inputField}
                    value={addForm.size}
                    onChangeText={(v) => setAddForm((f) => ({ ...f, size: v }))}
                    keyboardType="numeric"
                    placeholder="e.g. 4"
                    placeholderTextColor={Colors.text.muted}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Location / Section *</Text>
                  <View style={styles.locationSelector}>
                    {locations
                      .filter((loc) => loc.active !== false)
                      .map((loc) => (
                        <TouchableOpacity
                          key={loc.id}
                          style={[
                            styles.locationChip,
                            addForm.location === loc.name &&
                              styles.locationChipActive,
                          ]}
                          onPress={() =>
                            setAddForm((f) => ({ ...f, location: loc.name }))
                          }
                        >
                          <MapPin
                            size={14}
                            color={
                              addForm.location === loc.name ? Colors.text.white : Colors.text.secondary
                            }
                          />
                          <Text
                            style={[
                              styles.locationChipText,
                              addForm.location === loc.name &&
                                styles.locationChipActiveText,
                            ]}
                          >
                            {loc.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => {
                    const num = parseInt(addForm.number);
                    const size = parseInt(addForm.size);
                    if (!num || num <= 0) {
                      Alert.alert("Error", "Please enter a valid table number");
                      return;
                    }
                    if (!size || size <= 0) {
                      Alert.alert("Error", "Please enter a valid seat count");
                      return;
                    }
                    if (tables.find((t) => t.number === num)) {
                      Alert.alert("Error", `Table ${num} already exists`);
                      return;
                    }
                    handleAddTable({
                      number: num,
                      size,
                      location: addForm.location.trim() || "Main Floor",
                    });
                    setAddForm({
                      number: "",
                      size: "4",
                      location: "Main Floor",
                    });
                  }}
                >
                  <Text style={styles.primaryBtnText}>Create Table</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Table Action Modal */}
      <Modal
        visible={isActionModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsActionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setIsActionModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  Table {selectedTable?.number}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {selectedTable?.size} Seats • {selectedTable?.location}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsActionModalVisible(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalBody}>
              {/* Status Indicator */}
              <View
                style={[
                  styles.statusNotice,
                  {
                    backgroundColor:
                      STATUS_CONFIG[selectedTable?.status]?.bg || Colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusNoticeText,
                    {
                      color:
                        STATUS_CONFIG[selectedTable?.status]?.color ||
                        Colors.text.secondary,
                    },
                  ]}
                >
                  Current Status: {STATUS_CONFIG[selectedTable?.status]?.label}
                </Text>
              </View>

              <View style={styles.actionGrid}>
                {!selectedTable?.currentOrderId ? (
                  <TouchableOpacity
                    style={styles.actionItem}
                    onPress={() => {
                      setIsActionModalVisible(false);
                      navigation.navigate("Menu", {
                        tableContext: {
                          id: selectedTable.id,
                          number: selectedTable.number,
                        },
                      });
                    }}
                  >
                    <View
                      style={[
                        styles.actionIcon,
                        { backgroundColor: Colors.status.orders.submitted.bg },
                      ]}
                    >
                      <Plus size={24} color={Colors.secondary} />
                    </View>
                    <Text style={styles.actionLabel}>New Order</Text>
                  </TouchableOpacity>
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.actionItem}
                      onPress={() => {
                        setIsActionModalVisible(false);
                        navigation.navigate("Menu", {
                          tableContext: {
                            id: selectedTable.id,
                            number: selectedTable.number,
                            existingOrderId: selectedTable.currentOrderId,
                          },
                        });
                      }}
                    >
                      <View
                        style={[
                          styles.actionIcon,
                          { backgroundColor: Colors.status.orders.ready.bg },
                        ]}
                      >
                        <ShoppingCart size={24} color={Colors.success} />
                      </View>
                      <Text style={styles.actionLabel}>Add Items</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionItem}
                      onPress={() => {
                        setIsActionModalVisible(false);
                        navigation.navigate("Billing", {
                          orderId: selectedTable.currentOrderId,
                          tableNumber: selectedTable.number,
                        });
                      }}
                    >
                      <View
                        style={[
                          styles.actionIcon,
                          { backgroundColor: Colors.status.tables.billing.bg },
                        ]}
                      >
                        <CreditCard size={24} color={Colors.status.tables.billing.text} />
                      </View>
                      <Text style={styles.actionLabel}>Billing</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.actionItem}
                      onPress={() =>
                        handleCancelOrder(
                          selectedTable.currentOrderId,
                          `Table ${selectedTable.number} Order`,
                        )
                      }
                    >
                      <View
                        style={[
                          styles.actionIcon,
                          { backgroundColor: Colors.status.orders.billing.bg },
                        ]}
                      >
                        <Trash2 size={24} color={Colors.error} />
                      </View>
                      <Text style={styles.actionLabel}>Cancel</Text>
                    </TouchableOpacity>
                  </>
                )}

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => handleOpenSettings(selectedTable)}
                >
                  <View
                    style={[styles.actionIcon, { backgroundColor: "#F1F5F9" }]}
                  >
                    <Settings size={24} color={Colors.text.secondary} />
                  </View>
                  <Text style={styles.actionLabel}>Settings</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionItem}
                  onPress={() => handleOpenQR(selectedTable)}
                >
                  <View
                    style={[styles.actionIcon, { backgroundColor: "#F1F5F9" }]}
                  >
                    <QrCode size={24} color={Colors.text.secondary} />
                  </View>
                  <Text style={styles.actionLabel}>QR Code</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Table Settings Modal */}
      <Modal
        visible={isSettingsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsSettingsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setIsSettingsModalVisible(false)}
          />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Table Settings</Text>
                <Text style={styles.modalSubtitle}>
                  Edit table #{selectedTable?.number}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsSettingsModalVisible(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ gap: 16 }}>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Table Number</Text>
                  <TextInput
                    style={styles.inputField}
                    value={settingsForm.number}
                    onChangeText={(v) =>
                      setSettingsForm((f) => ({ ...f, number: v }))
                    }
                    keyboardType="numeric"
                    placeholder="e.g. 5"
                    placeholderTextColor={Colors.text.muted}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Seat Capacity</Text>
                  <TextInput
                    style={styles.inputField}
                    value={settingsForm.size}
                    onChangeText={(v) =>
                      setSettingsForm((f) => ({ ...f, size: v }))
                    }
                    keyboardType="numeric"
                    placeholder="e.g. 4"
                    placeholderTextColor={Colors.text.muted}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Location / Section *</Text>
                  <View style={styles.locationSelector}>
                    {locations
                      .filter((loc) => loc.active !== false)
                      .map((loc) => (
                        <TouchableOpacity
                          key={loc.id}
                          style={[
                            styles.locationChip,
                            settingsForm.location === loc.name &&
                              styles.locationChipActive,
                          ]}
                          onPress={() =>
                            setSettingsForm((f) => ({
                              ...f,
                              location: loc.name,
                            }))
                          }
                        >
                          <MapPin
                            size={14}
                            color={
                              settingsForm.location === loc.name
                                ? Colors.text.white
                                : Colors.text.secondary
                            }
                          />
                          <Text
                            style={[
                              styles.locationChipText,
                              settingsForm.location === loc.name &&
                                styles.locationChipActiveText,
                            ]}
                          >
                            {loc.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.label}>Notes (optional)</Text>
                  <TextInput
                    style={[
                      styles.inputField,
                      { height: 72, textAlignVertical: "top" },
                    ]}
                    value={settingsForm.notes}
                    onChangeText={(v) =>
                      setSettingsForm((f) => ({ ...f, notes: v }))
                    }
                    placeholder="Any special notes about this table..."
                    placeholderTextColor={Colors.text.muted}
                    multiline
                  />
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    isSavingSettings && { opacity: 0.7 },
                  ]}
                  onPress={handleSaveSettings}
                  disabled={isSavingSettings}
                >
                  {isSavingSettings ? (
                    <ActivityIndicator color={Colors.text.white} size="small" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Save Changes</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.dangerBtn}
                  onPress={() => handleDeleteTable(selectedTable)}
                >
                  <Trash2 size={16} color={Colors.error} />
                  <Text style={styles.dangerBtnText}>Delete Table</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* QR Code Modal */}
      <Modal
        visible={isQRModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsQRModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalDismiss}
            activeOpacity={1}
            onPress={() => setIsQRModalVisible(false)}
          />
          <View style={styles.qrModalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Table QR Code</Text>
                <Text style={styles.modalSubtitle}>
                  Table {qrTable?.number} • {qrTable?.size} Seats
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsQRModalVisible(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* QR Code centred block */}
            <View style={styles.qrCenterBlock}>
              <View style={styles.qrBox}>
                <QRCode
                  value={`${RESTRO_BASE_URL}/customer-order?table=${qrTable?.id}`}
                  size={164}
                  color={Colors.primary}
                  backgroundColor="transparent"
                  quietZone={8}
                />
              </View>
              <Text style={styles.qrTableLabel}>Table T{qrTable?.number}</Text>
              <Text style={styles.qrUrlLabel}>
                Scan to self-order from this table
              </Text>
              <View style={styles.qrUrlBox}>
                <Text style={styles.qrUrl} selectable numberOfLines={2}>
                  {RESTRO_BASE_URL}/customer-order?table={qrTable?.id}
                </Text>
              </View>
            </View>

            {/* Info strip */}
            <View style={styles.qrInfoRow}>
              <View style={styles.qrInfoItem}>
                <Text style={styles.qrInfoVal}>{qrTable?.size}</Text>
                <Text style={styles.qrInfoKey}>Seats</Text>
              </View>
              <View style={styles.qrInfoDivider} />
              <View style={styles.qrInfoItem}>
                <Text style={styles.qrInfoVal} numberOfLines={1}>
                  {qrTable?.location || "Main Floor"}
                </Text>
                <Text style={styles.qrInfoKey}>Location</Text>
              </View>
              <View style={styles.qrInfoDivider} />
              <View style={styles.qrInfoItem}>
                <Text
                  style={[
                    styles.qrInfoVal,
                    {
                      color: STATUS_CONFIG[qrTable?.status]?.color || Colors.status.tables.available.text,
                    },
                  ]}
                >
                  {STATUS_CONFIG[qrTable?.status]?.label || "Available"}
                </Text>
                <Text style={styles.qrInfoKey}>Status</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  statsContainer: {
    backgroundColor: Colors.surface,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  statsScroll: { paddingHorizontal: 16, gap: 12 },
  statCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Theme.borderRadius.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statValue: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  statLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.secondary,
  },

  tabContainer: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    padding: 16,
    gap: 12,
  },
  tab: {
    flex: 1,
    justifyContent: "center",
    borderRadius: Theme.borderRadius.md,
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
  },
  activeTab: { backgroundColor: Colors.primary },
  tabText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.secondary,
  },
  activeTabText: { color: Colors.text.white },
  addTableTabBtn: {
    width: 44,
    height: 44,
    borderRadius: Theme.borderRadius.md,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },

  scrollContent: { padding: 16, gap: 20 },
  locationSection: { gap: 12 },
  locationHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  locationTitle: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
    flex: 1,
  },
  locationCount: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  locationGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },

  smallCard: {
    width: "30.5%",
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.lg,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.divider,
    position: "relative",
    ...Theme.shadows.sm,
  },
  smallIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  smallTableName: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  smallTableSize: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: "absolute",
    top: 10,
    right: 10,
  },
  miniBadge: {
    position: "absolute",
    bottom: -6,
    backgroundColor: Colors.secondary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  miniBadgeText: { color: Colors.text.white, fontSize: 8, fontWeight: "800" },

  takeawayList: { padding: 12, gap: 12 },
  takeawayColumnWrapper: { justifyContent: "space-between", gap: 10 },
  takeawayCard: {
    flex: 1,
    maxWidth: "48.5%",
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
    marginBottom: 4,
  },
  takeawayDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  takeawayOrderNum: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    letterSpacing: 0.5,
  },
  takeawayStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  takeawayStatusText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  takeawayCustomerName: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
    marginBottom: 2,
  },
  takeawayPhone: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  takeawayMeta: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 4,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  takeawayMetaText: {
    color: Colors.text.secondary,
    fontWeight: "600",
  },
  takeawayValue: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.black,
    marginTop: 4,
  },
  tkaDeleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 10,
    alignSelf: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: `${Colors.error}14`,
  },
  tkaDeleteText: {
    fontSize: 12,
    color: Colors.error,
    fontWeight: "700",
  },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.lg,
  },
  addTakeawayBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.error,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Theme.borderRadius.lg,
    marginTop: 20,
  },
  addTakeawayText: { color: Colors.text.white, fontWeight: "700" },
  smallCancelBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: `${Colors.error}14`,
  },
  // Rest of existing styles (if needed)
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalDismiss: { flex: 1 },
  modalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    padding: 24,
    minHeight: 350,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: Theme.typography.fontSizes.xxl,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  modalSubtitle: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: {
    fontSize: Theme.typography.fontSizes.lg,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  modalBody: { gap: 20 },
  statusNotice: { padding: 12, borderRadius: 12, alignItems: "center" },
  statusNoticeText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    textTransform: "uppercase",
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginTop: 10,
  },
  actionItem: { width: "28%", alignItems: "center", gap: 8 },
  actionIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
  },
  actionLabel: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.secondary,
    textAlign: "center",
  },
  empty: { flex: 1, alignItems: "center", paddingTop: 80 },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text.muted,
    marginTop: 16,
  },
  emptySubtext: { fontSize: 13, color: Colors.text.muted, marginTop: 4 },

  // Settings modal styles
  formGroup: { gap: 6 },
  label: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  inputField: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Theme.borderRadius.lg,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.primary,
    backgroundColor: Colors.background,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
  },
  locationSelector: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  locationChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  locationChipText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.secondary,
  },
  locationChipActiveText: {
    color: Colors.text.white,
  },
  dangerBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 13,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1.5,
    borderColor: `${Colors.error}1A`,
    backgroundColor: `${Colors.error}0D`,
    marginTop: 2,
    marginBottom: 8,
  },
  dangerBtnText: {
    color: Colors.error,
    fontWeight: Theme.typography.fontWeights.bold,
    fontSize: Theme.typography.fontSizes.sm,
  },

  // QR Code modal styles
  qrModalContent: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    padding: 24,
    paddingBottom: 32,
  },
  qrCenterBlock: {
    alignItems: "center",
    marginTop: 4,
  },
  qrBox: {
    width: 196,
    height: 196,
    borderRadius: Theme.borderRadius.xxl,
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  qrTableLabel: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  qrUrlLabel: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 2,
  },
  qrUrlBox: {
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: "stretch",
    marginBottom: 20,
  },
  qrUrl: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.semibold,
    textAlign: "center",
  },
  qrInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.background,
    borderRadius: Theme.borderRadius.lg,
    paddingVertical: 16,
    paddingHorizontal: 12,
  },
  qrInfoItem: { flex: 1, alignItems: "center", gap: 4 },
  qrInfoVal: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  qrInfoKey: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  qrInfoDivider: { width: 1, height: 32, backgroundColor: Colors.border },
});
