import React, { useState, useMemo, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
  Alert,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useRoute,
  useNavigation,
  useFocusEffect,
} from "@react-navigation/native";
import {
  useFirestoreCollection,
  updateDocument,
  addDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  Search,
  UtensilsCrossed,
  IndianRupee,
  Plus,
  Minus,
  Edit3,
  Trash2,
  Package,
  ChefHat,
  Coffee,
  X,
  LayoutDashboard,
  CircleDot,
  Check,
  Filter,
} from "lucide-react-native";
import { NotificationService } from "../lib/notificationService";
import { useAuth } from "../hooks/useAuth";
import { where, orderBy } from "firebase/firestore";

const NAVY = "#011739";
const PRIMARY = "#5271A3";
const BG_COLOR = "#F8FAFC";

export const MenuScreen = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const tableContext = route.params?.tableContext;

  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [isOrdering, setIsOrdering] = useState(false);

  // CRUD State
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    available: true,
    imageUrl: "",
  });

  const { data: menuItems = [], loading } = useFirestoreCollection("menuItems");
  const { data: firestoreCategories = [] } = useFirestoreCollection(
    "categories",
    [orderBy("displayOrder", "asc")],
  );

  const { data: allOrders = [] } = useFirestoreCollection(
    "orders",
    tableContext?.existingOrderId
      ? [
          where("status", "in", [
            "pending",
            "submitted",
            "preparing",
            "ready",
            "served",
          ]),
        ]
      : [],
  );

  const categories = useMemo(() => {
    const cats = firestoreCategories.map((c) => c.name);
    return ["All", ...cats];
  }, [firestoreCategories]);

  const stats = useMemo(() => {
    return {
      total: menuItems.length,
      available: menuItems.filter((i) => i.available).length,
      outOfStock: menuItems.filter((i) => !i.available).length,
      categoriesCount: categories.length - 1,
    };
  }, [menuItems, categories]);

  const filteredItems = menuItems.filter(
    (item) =>
      (activeCategory === "All" || item.category === activeCategory) &&
      (item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase())),
  );

  const [isCartLoaded, setIsCartLoaded] = useState(false);

  // Reset cart state when screen is focused to ensure fresh data for new/re-entered tables
  useFocusEffect(
    React.useCallback(() => {
      setCart([]);
      setIsCartLoaded(false);
    }, [tableContext?.existingOrderId]),
  );

  // Sync cart with existing order once loaded
  useEffect(() => {
    if (
      tableContext?.existingOrderId &&
      allOrders.length > 0 &&
      !isCartLoaded
    ) {
      const order = allOrders.find(
        (o) => o.id === tableContext.existingOrderId,
      );
      if (order && order.items) {
        const loadedCart = order.items.map((item) => ({
          id: item.itemId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
        }));
        setCart(loadedCart);
        setIsCartLoaded(true);
      }
    }
  }, [allOrders, tableContext?.existingOrderId, isCartLoaded]);

  const toggleAvailability = async (item) => {
    try {
      await updateDocument("menuItems", item.id, {
        available: !item.available,
      });
    } catch (e) {
      Alert.alert("Error", "Failed to update availability");
    }
  };

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === itemId);
      if (existing && existing.quantity > 1) {
        return prev.map((i) =>
          i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i,
        );
      }
      return prev.filter((i) => i.id !== itemId);
    });
  };

  const handlePlaceOrder = async () => {
    if (!cart.length) return;
    setIsOrdering(true);
    try {
      const newItems = cart.map((i) => ({
        itemId: i.id,
        name: i.name,
        quantity: i.quantity,
        price: i.price,
      }));
      if (tableContext?.existingOrderId) {
        // For existing orders, we REPLACE the items with the current cart state
        // This allows adding more OR removing items added by mistake
        const finalTotal = cart.reduce(
          (sum, i) => sum + i.price * i.quantity,
          0,
        );
        await updateDocument("orders", tableContext.existingOrderId, {
          items: newItems,
          total: finalTotal,
          subtotal: finalTotal,
          updatedAt: new Date().toISOString(),
        });

        // Trigger notification for order update
        try {
          await NotificationService.createOrderNotification({
            id: tableContext.existingOrderId,
            items: newItems,
            total: finalTotal,
            tableNumber: tableContext?.number?.toString() || "takeaway",
          });
        } catch (e) {
          console.error("Failed to trigger update notification:", e);
        }
      } else {
        const isTakeaway = !!tableContext?.isTakeaway;
        const tkaNum = tableContext?.takeawayNumber;
        const orderData = {
          tableNumber: isTakeaway
            ? "takeaway"
            : tableContext?.number?.toString() || "takeaway",
          items: newItems,
          status: "submitted",
          subtotal: cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
          total: cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
          staffId: user?.uid || "unknown",
          orderNumber: isTakeaway && tkaNum
            ? `TKA-${tkaNum}`
            : `ORD-${Date.now().toString().slice(-6)}`,
          customerName: tableContext?.customerName || "",
          customerPhone: tableContext?.customerPhone || "",
          takeawayNumber: tkaNum || null,
          isTakeaway,
          paymentStatus: "pending",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        const orderId = await addDocument("orders", orderData);

        // Trigger notification for new order
        try {
          await NotificationService.createOrderNotification({
            ...orderData,
            id: orderId,
          });
        } catch (e) {
          console.error("Failed to trigger new order notification:", e);
        }
      }
      setCart([]);
      navigation.navigate("Tables");
    } catch (e) {
      Alert.alert("Error", "Failed to place order");
    } finally {
      setIsOrdering(false);
    }
  };

  const handleSaveItem = async () => {
    if (!formData.name || !formData.price || !formData.category) {
      Alert.alert("Error", "Please fill required fields");
      return;
    }
    setIsSaving(true);
    try {
      const data = { ...formData, price: parseFloat(formData.price) };
      if (editingItem) await updateDocument("menuItems", editingItem.id, data);
      else await addDocument("menuItems", data);
      closeModal();
    } catch (e) {
      Alert.alert("Error", "Failed to save item");
    } finally {
      setIsSaving(false);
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
              await deleteDocument("menuItems", item.id);
            } catch (e) {
              Alert.alert("Error", "Failed to delete item");
            }
          },
        },
      ],
    );
  };

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      name: "",
      description: "",
      price: "",
      category: categories[1] || "",
      available: true,
      imageUrl: "",
    });
    setIsModalVisible(true);
  };
  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      category: item.category,
      available: item.available,
      imageUrl: item.imageUrl || "",
    });
    setIsModalVisible(true);
  };
  const closeModal = () => {
    setIsModalVisible(false);
    setEditingItem(null);
  };

  const renderItem = ({ item }) => {
    const cartItem = cart.find((c) => c.id === item.id);
    return (
      <View style={[styles.listItem, !item.available && styles.itemDisabled]}>
        <View style={styles.listImageWrap}>
          <Image
            source={{
              uri:
                item.imageUrl ||
                "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
            }}
            style={styles.listImage}
          />
          {!item.available && (
            <View style={styles.unavailableOverlay}>
              <Text style={styles.unavailableText}>OUT</Text>
            </View>
          )}
        </View>

        <View style={styles.listContent}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.priceTag}>
              <IndianRupee size={12} color="#16A34A" strokeWidth={3} />
              <Text style={styles.priceText}>{item.price?.toFixed(2)}</Text>
            </View>
          </View>

          <Text style={styles.itemDescription} numberOfLines={1}>
            {item.description}
          </Text>

          <View style={styles.itemMeta}>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{item.category}</Text>
            </View>

            {!tableContext ? (
              <View style={styles.adminActions}>
                <View
                  style={[
                    styles.statusToggle,
                    {
                      backgroundColor: !item.available ? "#DC2626" : "#16A34A",
                    },
                  ]}
                />
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => openEditModal(item)}
                >
                  <Edit3 size={14} color={NAVY} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.iconBtn, { backgroundColor: "#FEE2E2" }]}
                  onPress={() => handleDeleteItem(item)}
                >
                  <Trash2 size={14} color="#DC2626" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.orderActions}>
                {item.available ? (
                  cartItem ? (
                    <View style={styles.qtyControl}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => removeFromCart(item.id)}
                      >
                        <Minus size={14} color={NAVY} />
                      </TouchableOpacity>
                      <Text style={styles.qtyVal}>{cartItem.quantity}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => addToCart(item)}
                      >
                        <Plus size={14} color={NAVY} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.addToCartBtn}
                      onPress={() => addToCart(item)}
                    >
                      <Plus size={14} color="#fff" />
                      <Text style={styles.addToCartText}>Add</Text>
                    </TouchableOpacity>
                  )
                ) : (
                  <Text style={styles.soldOutText}>Sold Out</Text>
                )}
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader variant="home" />

      {/* Header with Search and Categories */}
      <View style={styles.headerContainer}>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Search size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search menu favorites..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          {!tableContext && (
            <TouchableOpacity style={styles.mainAddBtn} onPress={openAddModal}>
              <Plus size={22} color="#fff" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryCard,
                activeCategory === cat && styles.categoryCardActive,
              ]}
              onPress={() => setActiveCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryText,
                  activeCategory === cat && styles.categoryTextActive,
                ]}
              >
                {cat}
              </Text>
              {activeCategory === cat && <View style={styles.activeDot} />}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Modern Sticky Cart Indicator */}
      {tableContext && cart.length > 0 && (
        <View style={styles.stickyCartBar}>
          <View style={styles.stickyCartInfo}>
            <View style={styles.cartIndicator}>
              <Text style={styles.cartIndicatorText}>
                {cart.reduce((s, i) => s + i.quantity, 0)}
              </Text>
            </View>
            <View>
              <Text style={styles.stickyCartLabel}>Current Order</Text>
              <Text style={styles.stickyCartTotal}>
                ₹{cart.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2)}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.stickyPlaceOrderBtn}
            disabled={isOrdering}
            onPress={handlePlaceOrder}
          >
            {isOrdering ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.stickyPlaceOrderText}>Place Order</Text>
                <Check size={18} color="#fff" strokeWidth={3} />
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.mainListContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            {loading ? (
              <ActivityIndicator color={NAVY} size="large" />
            ) : (
              <>
                <View style={styles.emptyIconWrap}>
                  <UtensilsCrossed size={48} color="#CBD5E1" />
                </View>
                <Text style={styles.emptyTitle}>No Delicacies Found</Text>
                <Text style={styles.emptySub}>
                  Try broadening your search or change category
                </Text>
              </>
            )}
          </View>
        }
        renderItem={renderItem}
      />

      {/* Cart Bar Moved to Top */}

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalBox}>
            <View style={styles.modalTop}>
              <Text style={styles.modalHeadline}>
                {editingItem ? "Refine Item" : "Create New Item"}
              </Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={closeModal}
              >
                <X size={20} color={NAVY} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.formBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.formRow}>
                <View style={[styles.formField, { flex: 2 / 3 }]}>
                  <Text style={styles.fieldLabel}>Item Name *</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="e.g. Garlic Naan"
                    value={formData.name}
                    onChangeText={(t) => setFormData({ ...formData, name: t })}
                  />
                </View>
                <View style={[styles.formField, { flex: 1 / 3 }]}>
                  <Text style={styles.fieldLabel}>Price (₹) *</Text>
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    value={formData.price}
                    onChangeText={(t) => setFormData({ ...formData, price: t })}
                  />
                </View>
              </View>
              <View style={[styles.formField, { flex: 1.5 }]}>
                <Text style={styles.fieldLabel}>Category *</Text>
                <View style={styles.miniCatPicker}>
                  {categories
                    .filter((c) => c !== "All")
                    .map((cat) => (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.miniChip,
                          formData.category === cat && styles.miniChipActive,
                        ]}
                        onPress={() =>
                          setFormData({ ...formData, category: cat })
                        }
                      >
                        <CircleDot
                          size={14}
                          color={formData.category === cat ? "#fff" : "#64748B"}
                        />
                        <Text
                          style={[
                            styles.miniChipText,
                            formData.category === cat &&
                              styles.miniChipTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                      </TouchableOpacity>
                    ))}
                </View>
              </View>

              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Description</Text>
                <TextInput
                  style={[styles.fieldInput, styles.fieldArea]}
                  placeholder="What makes this dish special?"
                  multiline
                  numberOfLines={3}
                  value={formData.description}
                  onChangeText={(t) =>
                    setFormData({ ...formData, description: t })
                  }
                />
              </View>

              <View style={styles.formField}>
                <Text style={styles.fieldLabel}>Image URL</Text>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="Paste link to image here..."
                  value={formData.imageUrl}
                  onChangeText={(t) =>
                    setFormData({ ...formData, imageUrl: t })
                  }
                />
              </View>

              <View style={styles.availSelector}>
                <Text style={styles.fieldLabel}>In Stock?</Text>
                <TouchableOpacity
                  style={[
                    styles.switchTrack,
                    formData.available && styles.switchTrackOn,
                  ]}
                  onPress={() =>
                    setFormData({ ...formData, available: !formData.available })
                  }
                >
                  <View style={styles.switchThumb} />
                </TouchableOpacity>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={closeModal}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={handleSaveItem}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.primaryBtnText}>Confirm Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const SummaryCard = ({ label, val, icon, color }) => (
  <View style={[styles.sumCard, { backgroundColor: color }]}>
    <View style={styles.sumIconWrap}>{icon}</View>
    <View>
      <Text style={styles.sumValText}>{val}</Text>
      <Text style={styles.sumLblText}>{label}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG_COLOR },
  headerContainer: {
    backgroundColor: "#fff",
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 14, color: NAVY, fontWeight: "500" },
  mainAddBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryScroll: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  categoryCard: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    position: "relative",
  },
  categoryCardActive: {
    backgroundColor: NAVY,
    borderColor: NAVY,
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  categoryText: { fontSize: 14, fontWeight: "700", color: "#64748B" },
  categoryTextActive: { color: "#fff" },
  activeDot: {
    position: "absolute",
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#fff",
  },

  mainListContent: { padding: 16, paddingBottom: 120 },
  summaryContainer: { marginBottom: 20 },
  summaryScroll: { gap: 12, paddingRight: 16 },
  sumCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 20,
    minWidth: 150,
    gap: 12,
  },
  sumIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  sumValText: { fontSize: 22, fontWeight: "800", color: "#fff" },
  sumLblText: {
    fontSize: 11,
    color: "rgba(255,255,255,0.85)",
    fontWeight: "600",
  },

  listItem: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 24,
    marginBottom: 16,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  itemDisabled: { opacity: 0.65 },
  listImageWrap: {
    width: 100,
    height: 100,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#F1F5F9",
  },
  listImage: { width: "100%", height: "100%" },
  unavailableOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  unavailableText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1,
  },
  listContent: { flex: 1, marginLeft: 16, justifyContent: "space-between" },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  itemName: {
    fontSize: 17,
    fontWeight: "800",
    color: NAVY,
    flex: 1,
    marginRight: 8,
  },
  priceTag: { flexDirection: "row", alignItems: "center", gap: 2 },
  priceText: { fontSize: 17, fontWeight: "800", color: "#16A34A" },
  itemDescription: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "400",
    marginTop: 2,
  },
  itemMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  categoryBadge: {
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
  },
  adminActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  statusToggle: { padding: 10, borderRadius: 10 },
  statusToggleText: { fontSize: 11, fontWeight: "800" },

  orderActions: { alignItems: "flex-end" },
  qtyControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 12,
    padding: 2,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  qtyVal: {
    fontSize: 15,
    fontWeight: "800",
    color: NAVY,
    marginHorizontal: 12,
  },
  addToCartBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: NAVY,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 6,
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  addToCartText: { color: "#fff", fontSize: 14, fontWeight: "800" },
  soldOutText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#DC2626",
    fontStyle: "italic",
  },

  emptyState: { alignItems: "center", marginTop: 80 },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 30,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: { fontSize: 20, fontWeight: "800", color: NAVY },
  emptySub: {
    fontSize: 14,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 8,
    paddingHorizontal: 40,
  },

  // Sticky Cart Bar (Top)
  stickyCartBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
    zIndex: 10,
  },
  stickyCartInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cartIndicator: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
  },
  cartIndicatorText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
  },
  stickyCartLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
  },
  stickyCartTotal: {
    fontSize: 18,
    fontWeight: "900",
    color: NAVY,
  },
  stickyPlaceOrderBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#16A34A",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    gap: 8,
    shadowColor: "#16A34A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  stickyPlaceOrderText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  modalBox: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    overflow: "hidden",
    maxHeight: "90%",
    paddingBottom: Platform.OS === "ios" ? 40 : 20,
  },
  modalTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalHeadline: { fontSize: 22, fontWeight: "900", color: NAVY },
  modalCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  formBody: { padding: 24 },
  formField: { marginBottom: 20 },
  formRow: { flexDirection: "row", gap: 16 },
  fieldLabel: {
    fontSize: 13,
    fontWeight: "800",
    color: "#64748B",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  fieldInput: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: NAVY,
    fontWeight: "600",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  fieldArea: { height: 90, textAlignVertical: "top" },
  miniCatPicker: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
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
  switchTrack: {
    width: 54,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E2E8F0",
    padding: 3,
    alignItems: "flex-start",
  },
  switchTrackOn: { backgroundColor: "#16A34A", alignItems: "flex-end" },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  modalActions: {
    flexDirection: "row",
    padding: 24,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    backgroundColor: "#F1F5F9",
  },
  secondaryBtnText: { fontSize: 16, fontWeight: "800", color: "#64748B" },
  primaryBtn: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: "center",
    backgroundColor: NAVY,
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  primaryBtnText: { fontSize: 16, fontWeight: "800", color: "#fff" },
});
