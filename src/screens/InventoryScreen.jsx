import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Modal,
  Alert,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFirestoreCollection,
  addDocument,
  updateDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  Package,
  AlertTriangle,
  Search,
  Filter,
  Plus,
  TrendingUp,
  TrendingDown,
  Truck,
  IndianRupee,
  MoreVertical,
  Edit2,
  Trash2,
  Calendar,
  CheckCircle2,
  History,
  ChevronRight,
  ArrowUpRight,
  ArrowDownLeft,
  CircleDot,
} from "lucide-react-native";
import { NotificationService } from "../lib/notificationService";
import moment from "moment";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const NAVY = "#011739";

const UNITS = ["All", "kg", "pcs", "ltr", "pkt", "btl", "box"];

export const InventoryScreen = () => {
  const { data: items = [], loading } =
    useFirestoreCollection("inventoryItems");
  const { data: notifications = [] } = useFirestoreCollection("notifications");
  const { data: stockTransactions = [] } =
    useFirestoreCollection("stockTransactions");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("All");

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [stockItem, setStockItem] = useState(null);

  useEffect(() => {
    if (!loading && items.length > 0) {
      NotificationService.checkInventoryAlerts(items, notifications);
    }
  }, [loading, items]);

  const metrics = useMemo(() => {
    const totalItems = items.length;
    const lowStock = items.filter(
      (i) => i.currentStock <= i.minimumStock,
    ).length;
    const totalValue = items.reduce(
      (sum, i) => sum + i.currentStock * (i.unitCost || 0),
      0,
    );
    const suppliers = new Set(items.map((i) => i.supplier).filter(Boolean))
      .size;

    return { totalItems, lowStock, totalValue, suppliers };
  }, [items]);

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return null;
    const today = moment();
    const expiry = moment(expiryDate);
    const daysUntilExpiry = expiry.diff(today, "days");

    if (daysUntilExpiry < 0) {
      return { status: "Expired", color: "#E11D48", bg: "#FFF1F2" };
    } else if (daysUntilExpiry <= 7) {
      return { status: "Soon", color: "#F59E0B", bg: "#FEF3C7" };
    } else if (daysUntilExpiry <= 30) {
      return { status: "Month", color: "#2563EB", bg: "#DBEAFE" };
    }
    return { status: "Fresh", color: "#10B981", bg: "#F0FDF4" };
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesSearch =
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.supplier &&
            item.supplier.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesUnit =
          selectedUnit === "All" || item.unit === selectedUnit;
        return matchesSearch && matchesUnit;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [items, searchQuery, selectedUnit]);

  const handleSaveItem = async (itemData) => {
    try {
      if (editingItem) {
        await updateDocument("inventoryItems", editingItem.id, {
          ...itemData,
          updatedAt: new Date().toISOString(),
        });
        Alert.alert("Success", "Item updated successfully");
      } else {
        await addDocument("inventoryItems", {
          ...itemData,
          currentStock: parseFloat(itemData.currentStock) || 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        Alert.alert("Success", "Item added successfully");
      }
      setShowAddModal(false);
      setEditingItem(null);
    } catch (error) {
      console.error("Error saving item:", error);
      Alert.alert("Error", "Failed to save item");
    }
  };

  const handleDeleteItem = (item) => {
    Alert.alert(
      "Delete Item",
      `Are you sure you want to delete ${item.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDocument("inventoryItems", item.id);
              Alert.alert("Deleted", "Item removed from inventory");
            } catch (error) {
              Alert.alert("Error", "Failed to delete item");
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.safeArea}>
      <ScreenHeader
        variant="secondary"
        title="Inventory Hub"
        subtitle="Stock Control & Value Analysis"
      />

      {loading ? (
        <ActivityIndicator
          style={{ marginTop: 40 }}
          color={NAVY}
          size="large"
        />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          numColumns={2}
          showsVerticalScrollIndicator={false}
          columnWrapperStyle={styles.rowWrapper}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              {/* Metrics Grid */}
              <View style={styles.statsGrid}>
                {/* Total Value Card - Full Width Premium */}
                <View
                  style={[
                    styles.statCard,
                    {
                      backgroundColor: NAVY,
                      width: "100%",
                      borderColor: "rgba(255,255,255,0.1)",
                    },
                  ]}
                >
                  <View style={styles.statTop}>
                    <View
                      style={[
                        styles.statIconBox,
                        { backgroundColor: "rgba(255,255,255,0.15)" },
                      ]}
                    >
                      <IndianRupee size={18} color="#fff" />
                    </View>
                    <View style={styles.growthBadge}>
                      <TrendingUp size={10} color="#10B981" />
                      <Text
                        style={[
                          styles.growthText,
                          { color: "#10B981", fontSize: 10 },
                        ]}
                      >
                        Healthy
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.statValue, { color: "#fff", fontSize: 24 }]}
                  >
                    ₹{metrics.totalValue.toLocaleString()}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      { color: "rgba(255,255,255,0.6)" },
                    ]}
                  >
                    TOTAL INVENTORY VALUE
                  </Text>
                </View>

                {/* Total Items Card */}
                <View style={[styles.statCard, { backgroundColor: "#DBEAFE" }]}>
                  <View style={styles.statTop}>
                    <View
                      style={[
                        styles.statIconBox,
                        { backgroundColor: "#2563EB20" },
                      ]}
                    >
                      <Package size={18} color="#2563EB" />
                    </View>
                    <Text style={styles.statSub}>Units</Text>
                  </View>
                  <Text
                    style={[
                      styles.statValue,
                      { fontSize: 24, color: "#2563EB" },
                    ]}
                  >
                    {metrics.totalItems}
                  </Text>
                  <Text style={styles.statLabel}>TOTAL ITEMS</Text>
                </View>

                {/* Low Stock Card */}
                <View style={[styles.statCard, { backgroundColor: "#FEE2E2" }]}>
                  <View style={styles.statTop}>
                    <View
                      style={[
                        styles.statIconBox,
                        { backgroundColor: "#EF444420" },
                      ]}
                    >
                      <AlertTriangle size={18} color="#EF4444" />
                    </View>
                    <Text style={styles.statSub}>Critical</Text>
                  </View>
                  <Text
                    style={[
                      styles.statValue,
                      { fontSize: 24, color: "#EF4444" },
                    ]}
                  >
                    {metrics.lowStock}
                  </Text>
                  <Text style={styles.statLabel}>LOW STOCK</Text>
                </View>
              </View>

              {/* Search & Filter */}
              <View style={styles.searchSection}>
                <View style={styles.searchBar}>
                  <Search size={18} color="#94A3B8" />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search by name or supplier..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.unitScroll}
                >
                  {UNITS.map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={[
                        styles.unitChip,
                        selectedUnit === unit && styles.unitChipActive,
                      ]}
                      onPress={() => setSelectedUnit(unit)}
                    >
                      <Text
                        style={[
                          styles.unitText,
                          selectedUnit === unit && styles.unitTextActive,
                        ]}
                      >
                        {unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <View style={styles.listHeader}>
                <Text style={styles.listTitle}>Inventory Items</Text>
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => setShowAddModal(true)}
                >
                  <Plus size={16} color="#fff" />
                  <Text style={styles.addButtonText}>Add New</Text>
                </TouchableOpacity>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Package size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>No items found</Text>
              <Text style={styles.emptySubtext}>
                Try adjusting your search or filters
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isLow = item.currentStock <= item.minimumStock;
            const statusColor = isLow ? "#E11D48" : "#10B981";
            const statusBg = isLow ? "#FFF1F2" : "#F0FDF4";
            const expiry = getExpiryStatus(item.expiryDate);

            return (
              <TouchableOpacity
                style={styles.gridCard}
                onPress={() => {
                  setEditingItem(item);
                  setShowAddModal(true);
                }}
              >
                <View style={styles.cardBadges}>
                  <View
                    style={[styles.statusTag, { backgroundColor: statusBg }]}
                  >
                    <Text
                      style={[styles.statusTagText, { color: statusColor }]}
                    >
                      {isLow ? "Low" : "OK"}
                    </Text>
                  </View>
                  {expiry && (
                    <View
                      style={[styles.statusTag, { backgroundColor: expiry.bg }]}
                    >
                      <Text
                        style={[styles.statusTagText, { color: expiry.color }]}
                      >
                        {expiry.status}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardMain}>
                  <Text style={styles.gridItemName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.gridSupplier} numberOfLines={1}>
                    {item.supplier || "No Supplier"}
                  </Text>
                </View>

                <View style={styles.cardStats}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>STOCK</Text>
                    <Text
                      style={[styles.statValue, isLow && { color: "#E11D48" }]}
                    >
                      {item.currentStock} {item.unit}
                    </Text>
                  </View>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>COST</Text>
                    <Text style={styles.statValue}>₹{item.unitCost || 0}</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.gridAction}
                  onPress={() => {
                    setStockItem(item);
                    setShowStockModal(true);
                  }}
                >
                  <History size={16} color="#fff" />
                  <Text style={styles.gridActionText}>Update</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <InventoryAddModal
        visible={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
        item={editingItem}
      />

      <InventoryStockModal
        visible={showStockModal}
        onClose={() => {
          setShowStockModal(false);
          setStockItem(null);
        }}
        onUpdate={handleStockUpdate}
        item={stockItem}
      />
    </View>
  );
};

const handleStockUpdate = async (stockData) => {
  try {
    const { itemId, type, quantity, reason, currentStock } = stockData;
    const qty = parseFloat(quantity);
    const newStock = type === "IN" ? currentStock + qty : currentStock - qty;

    if (newStock < 0) {
      Alert.alert("Error", "Stock cannot be negative");
      return;
    }

    // Update item stock
    await updateDocument("inventoryItems", itemId, {
      currentStock: newStock,
      updatedAt: new Date().toISOString(),
    });

    // Add transaction record
    await addDocument("stockTransactions", {
      itemId,
      type,
      quantity: qty,
      previousStock: currentStock,
      newStock,
      reason,
      createdAt: new Date().toISOString(),
    });

    Alert.alert("Success", "Stock updated successfully");
    return true;
  } catch (error) {
    console.error("Error updating stock:", error);
    Alert.alert("Error", "Failed to update stock");
    return false;
  }
};

const InventoryAddModal = ({ visible, onClose, onSave, onDelete, item }) => {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    unit: "kg",
    unitCost: "",
    minimumStock: "",
    currentStock: "0",
    supplier: "",
    expiryDate: "",
  });

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        unit: item.unit,
        unitCost: item.unitCost?.toString() || "",
        minimumStock: item.minimumStock?.toString() || "",
        currentStock: item.currentStock?.toString() || "0",
        supplier: item.supplier || "",
        expiryDate: item.expiryDate || "",
      });
    } else {
      setFormData({
        name: "",
        unit: "kg",
        unitCost: "",
        minimumStock: "",
        currentStock: "0",
        supplier: "",
        expiryDate: "",
      });
    }
  }, [item, visible]);

  const handleSave = () => {
    if (!formData.name || !formData.unitCost || !formData.minimumStock) {
      Alert.alert("Error", "Please fill required fields");
      return;
    }
    onSave({
      ...formData,
      unitCost: parseFloat(formData.unitCost),
      minimumStock: parseFloat(formData.minimumStock),
      currentStock: parseFloat(formData.currentStock),
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {item ? "Edit Item" : "New Item"}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.modalForm}
          >
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>ITEM NAME*</Text>
              <TextInput
                style={styles.modalInput}
                value={formData.name}
                onChangeText={(t) => setFormData({ ...formData, name: t })}
                placeholder="e.g. Tomato"
              />
            </View>
            <View style={[styles.row]}>
              {!item && (
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>INITIAL STOCK</Text>
                  <TextInput
                    style={styles.modalInput}
                    keyboardType="numeric"
                    value={formData.currentStock}
                    onChangeText={(t) =>
                      setFormData({ ...formData, currentStock: t })
                    }
                    placeholder="0"
                  />
                </View>
              )}
              <View style={{ flex: 1, marginLeft: 16 }}>
                <Text style={styles.inputLabel}>COST (₹)*</Text>
                <TextInput
                  style={styles.modalInput}
                  keyboardType="numeric"
                  value={formData.unitCost}
                  onChangeText={(t) =>
                    setFormData({ ...formData, unitCost: t })
                  }
                  placeholder="0.00"
                />
              </View>
            </View>
            <View style={{ flex: 1, marginVertical: 20 }}>
              <Text style={styles.inputLabel}>UNIT*</Text>
              <View style={styles.miniCatPicker}>
                {UNITS.filter((u) => u !== "All").map((u) => (
                  <TouchableOpacity
                    key={u}
                    style={[
                      styles.miniChip,
                      formData.unit === u && styles.miniChipActive,
                    ]}
                    onPress={() => setFormData({ ...formData, unit: u })}
                  >
                    <CircleDot
                      size={14}
                      color={formData.unit === u ? "#fff" : "#64748B"}
                    />
                    <Text
                      style={[
                        styles.miniChipText,
                        formData.unit === u && styles.miniChipTextActive,
                      ]}
                    >
                      {u}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MIN STOCK ALERT*</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={formData.minimumStock}
                onChangeText={(t) =>
                  setFormData({ ...formData, minimumStock: t })
                }
                placeholder="e.g. 5"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>SUPPLIER</Text>
              <TextInput
                style={styles.modalInput}
                value={formData.supplier}
                onChangeText={(t) => setFormData({ ...formData, supplier: t })}
                placeholder="Supplier Name"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EXPIRY DATE</Text>
              <View style={styles.dateInputWrapper}>
                <TextInput
                  style={[
                    styles.modalInput,
                    {
                      flex: 1,
                      borderTopRightRadius: 0,
                      borderBottomRightRadius: 0,
                    },
                  ]}
                  value={formData.expiryDate}
                  editable={false}
                  placeholder="Select via calendar"
                />
                <TouchableOpacity
                  style={styles.calendarBtn}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Calendar size={20} color="#fff" />
                </TouchableOpacity>
              </View>

              {showDatePicker && (
                <DateTimePicker
                  value={
                    formData.expiryDate
                      ? new Date(formData.expiryDate)
                      : new Date()
                  }
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) {
                      setFormData({
                        ...formData,
                        expiryDate: moment(selectedDate).format("YYYY-MM-DD"),
                      });
                    }
                  }}
                />
              )}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSelectRow}
              >
                {[
                  { label: "7 Days", val: 7 },
                  { label: "30 Days", val: 30 },
                  { label: "90 Days", val: 90 },
                  { label: "1 Year", val: 365 },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.label}
                    style={styles.quickChip}
                    onPress={() => {
                      const date = moment()
                        .add(opt.val, "days")
                        .format("YYYY-MM-DD");
                      setFormData({ ...formData, expiryDate: date });
                    }}
                  >
                    <Text style={styles.quickChipText}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </ScrollView>
          <View style={styles.modalFooter}>
            {item && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => onDelete(item)}
              >
                <Trash2 size={20} color="#E11D48" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.saveBtn, { flex: 1 }]}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>
                {item ? "Update" : "Create"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const InventoryStockModal = ({ visible, onClose, onUpdate, item }) => {
  const [type, setType] = useState("IN");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (visible) {
      setType("IN");
      setQuantity("");
      setReason("");
    }
  }, [visible]);

  const handleSubmit = async () => {
    if (!quantity || !reason) {
      Alert.alert("Error", "Fill all fields");
      return;
    }
    const success = await onUpdate({
      itemId: item.id,
      type,
      quantity,
      reason,
      currentStock: item.currentStock,
    });
    if (success) onClose();
  };

  if (!item) return null;

  return (
    <Modal visible={visible} animationType="fade" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { height: "55%" }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Stock Adjustment</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 20 }}>
            <Text style={styles.subtleText}>
              Adjust stock for:{" "}
              <Text style={{ fontWeight: "800", color: NAVY }}>
                {item.name}
              </Text>
            </Text>

            <View style={styles.typeSelector}>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  type === "IN" && {
                    backgroundColor: "#10B981",
                    borderColor: "#10B981",
                  },
                ]}
                onPress={() => setType("IN")}
              >
                <ArrowDownLeft
                  size={16}
                  color={type === "IN" ? "#fff" : "#10B981"}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    type === "IN" && { color: "#fff" },
                  ]}
                >
                  Stock IN
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  type === "OUT" && {
                    backgroundColor: "#E11D48",
                    borderColor: "#E11D48",
                  },
                ]}
                onPress={() => setType("OUT")}
              >
                <ArrowUpRight
                  size={16}
                  color={type === "OUT" ? "#fff" : "#E11D48"}
                />
                <Text
                  style={[
                    styles.typeBtnText,
                    type === "OUT" && { color: "#fff" },
                  ]}
                >
                  Stock OUT
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>QUANTITY ({item.unit})</Text>
              <TextInput
                style={styles.modalInput}
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
                placeholder="0.00"
                autoFocus
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>REASON / NOTES</Text>
              <TextInput
                style={styles.modalInput}
                value={reason}
                onChangeText={setReason}
                placeholder="e.g. Restock, Damage, Sales"
              />
            </View>

            <TouchableOpacity style={styles.saveBtn} onPress={handleSubmit}>
              <Text style={styles.saveBtnText}>Record Adjustment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  list: { padding: 20, paddingBottom: 40 },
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
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 2,
  },

  searchSection: { marginBottom: 24 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 48,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    fontWeight: "600",
    color: NAVY,
  },
  unitScroll: { gap: 8 },
  unitChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  unitChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  unitText: { fontSize: 12, fontWeight: "700", color: "#64748B" },
  unitTextActive: { color: "#fff" },

  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  listTitle: { fontSize: 16, fontWeight: "800", color: NAVY },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: NAVY,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addButtonText: { color: "#fff", fontSize: 12, fontWeight: "700" },

  rowWrapper: { justifyContent: "space-between", marginBottom: 12 },
  gridCard: {
    width: (SCREEN_WIDTH - 52) / 2,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  statusTag: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 10,
  },
  statusTagText: { fontSize: 9, fontWeight: "900", textTransform: "uppercase" },
  cardMain: { marginBottom: 12, flex: 1 },
  gridItemName: {
    fontSize: 14,
    fontWeight: "800",
    color: NAVY,
    lineHeight: 18,
  },
  gridSupplier: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "500",
    marginTop: 4,
  },
  cardStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    marginBottom: 12,
  },
  statBox: { flex: 1 },
  statLabel: {
    fontSize: 8,
    fontWeight: "800",
    color: "#94A3B8",
    marginBottom: 2,
  },
  statValue: { fontSize: 12, fontWeight: "800", color: NAVY },
  gridAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: NAVY,
    paddingVertical: 8,
    borderRadius: 10,
  },
  gridActionText: { color: "#fff", fontSize: 11, fontWeight: "700" },

  cardBadges: { flexDirection: "row", gap: 6, marginBottom: 10 },
  dateInputWrapper: { flexDirection: "row", alignItems: "center" },
  calendarBtn: {
    backgroundColor: NAVY,
    width: 48,
    height: 48,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  quickSelectRow: { marginTop: 10 },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#F1F5F9",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  quickChipText: { fontSize: 11, fontWeight: "700", color: "#64748B" },

  miniCatPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  miniChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 6,
  },
  miniChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  miniChipText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  miniChipTextActive: { color: "#fff" },

  empty: { alignItems: "center", paddingTop: 60 },
  emptyText: { fontSize: 16, fontWeight: "800", color: NAVY, marginTop: 16 },
  emptySubtext: { fontSize: 13, color: "#94A3B8", marginTop: 4 },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(1, 23, 57, 0.4)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    margin: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: "900", color: NAVY },
  closeText: { fontSize: 14, fontWeight: "700", color: "#64748B" },
  modalForm: { flex: 1, padding: 20 },
  inputGroup: { marginBottom: 20 },
  inputLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  modalInput: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontWeight: "600",
    color: NAVY,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  modalSelector: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  smallChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#fff",
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  smallChipActive: { backgroundColor: NAVY, borderColor: NAVY },
  smallChipText: { fontSize: 11, fontWeight: "700", color: "#64748B" },
  smallChipTextActive: { color: "#fff" },
  row: { flexDirection: "row", alignItems: "center" },
  modalFooter: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  saveBtn: {
    backgroundColor: NAVY,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  deleteBtn: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#FFF1F2",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#FFE4E6",
  },
  subtleText: { fontSize: 13, color: "#64748B", marginBottom: 20 },
  typeSelector: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#fff",
  },
  typeBtnText: { fontSize: 14, fontWeight: "700", color: "#64748B" },
});
