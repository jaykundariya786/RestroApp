import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../hooks/useAuth";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { IMAGES } from "../assets";
import {
  useFirestoreCollection,
  updateDocument,
  addDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import {
  User,
  Mail,
  Shield,
  Store,
  Bell,
  HelpCircle,
  ChevronRight,
  LogOut,
  Settings,
  Lock,
  CreditCard,
  Building2,
  Info,
  ChevronLeft,
  MapPin,
  Phone,
  Clock,
  Plus,
  Trash2,
  Edit2,
  X,
  QrCode,
  Banknote,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

const NAVY = "#011739";

const PaymentToggle = ({ label, icon: Icon, value, onValueChange }) => (
  <View style={modalStyles.paymentRow}>
    <View style={modalStyles.paymentLabelGroup}>
      <Icon size={18} color={NAVY} />
      <Text style={modalStyles.paymentLabel}>{label}</Text>
    </View>
    <Switch value={value} onValueChange={onValueChange} />
  </View>
);

const SettingRow = ({ icon: Icon, label, value, onPress, danger }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
    <View
      style={[
        styles.rowIcon,
        { backgroundColor: danger ? "#FEE2E2" : "#EEF2FF" },
      ]}
    >
      <Icon size={18} color={danger ? "#DC2626" : NAVY} />
    </View>
    <View style={styles.rowContent}>
      <Text style={[styles.rowLabel, danger && { color: "#DC2626" }]}>
        {label}
      </Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
    </View>
    <ChevronRight size={16} color={danger ? "#DC2626" : "#CBD5E1"} />
  </TouchableOpacity>
);

export const SettingsScreen = () => {
  const { user, signOut } = useAuth();
  const navigation = useNavigation();
  const { firebaseServiceStatus } = useFirebaseService();
  // Settings from Firestore
  const { data: firestoreSettings = [], loading: settingsLoading } =
    useFirestoreCollection("settings");
  const { data: tableLocations = [], loading: locationsLoading } =
    useFirestoreCollection("table_locations");
  const { data: categories = [], loading: categoriesLoading } =
    useFirestoreCollection("categories");

  // Modal State
  const [activeModal, setActiveModal] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form States
  const [profileData, setProfileData] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });
  const [billingData, setBillingData] = useState({
    taxRate: "",
    serviceCharge: "",
    gstNumber: "",
    defaultDiscount: "",
    enableGST: true,
    acceptCash: true,
    acceptCard: true,
    acceptUPI: true,
  });
  const [opsData, setOpsData] = useState({
    openingTime: "09:00",
    closingTime: "22:00",
  });
  const [locationName, setLocationName] = useState("");
  const [editingLoc, setEditingLoc] = useState(null);

  // Category Form State
  const [catData, setCatData] = useState({
    name: "",
    description: "",
    order: "1",
  });
  const [editingCat, setEditingCat] = useState(null);

  // Hydrate settings
  useEffect(() => {
    if (firestoreSettings.length > 0) {
      const s = firestoreSettings.reduce((acc, curr) => {
        acc[curr.key] = curr.value;
        return acc;
      }, {});

      setProfileData({
        name: s.restaurantName || "",
        phone: s.phone || "",
        email: s.email || "",
        address: s.address || "",
      });

      setBillingData({
        taxRate: s.taxRate || "",
        serviceCharge: s.defaultServiceCharge || "",
        gstNumber: s.gstNumber || "",
        defaultDiscount: s.defaultDiscount || "",
        enableGST: s.enableGST !== "false",
        acceptCash: s.acceptCash !== "false",
        acceptCard: s.acceptCard !== "false",
        acceptUPI: s.acceptUPI !== "false",
      });

      setOpsData({
        openingTime: s.openingHours || "09:00",
        closingTime: s.closingHours || "22:00",
      });
    }
  }, [firestoreSettings]);

  const saveSetting = async (key, value) => {
    const existing = firestoreSettings.find((s) => s.key === key);
    const valStr = value?.toString() || "";

    if (existing) {
      await updateDocument("settings", existing.id, {
        value: valStr,
        updatedAt: new Date().toISOString(),
      });
    } else {
      await addDocument("settings", {
        key,
        value: valStr,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await saveSetting("restaurantName", profileData.name);
      await saveSetting("phone", profileData.phone);
      await saveSetting("email", profileData.email);
      await saveSetting("address", profileData.address);
      setActiveModal(null);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveBilling = async () => {
    setIsSaving(true);
    try {
      await saveSetting("taxRate", billingData.taxRate);
      await saveSetting("defaultServiceCharge", billingData.serviceCharge);
      await saveSetting("gstNumber", billingData.gstNumber);
      await saveSetting("defaultDiscount", billingData.defaultDiscount);
      await saveSetting("enableGST", billingData.enableGST);
      await saveSetting("acceptCash", billingData.acceptCash);
      await saveSetting("acceptCard", billingData.acceptCard);
      await saveSetting("acceptUPI", billingData.acceptUPI);
      setActiveModal(null);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveOps = async () => {
    setIsSaving(true);
    try {
      await saveSetting("openingHours", opsData.openingTime);
      await saveSetting("closingHours", opsData.closingTime);
      setActiveModal(null);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleLocationSubmit = async () => {
    if (!locationName.trim()) return;
    setIsSaving(true);
    try {
      if (editingLoc) {
        await updateDocument("table_locations", editingLoc.id, {
          name: locationName.trim(),
          updatedAt: new Date(),
        });
      } else {
        await addDocument("table_locations", {
          name: locationName.trim(),
          active: true,
          createdAt: new Date(),
        });
      }
      setLocationName("");
      setEditingLoc(null);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCategorySubmit = async () => {
    if (!catData.name.trim()) return;
    setIsSaving(true);
    try {
      const payload = {
        name: catData.name.trim(),
        description: catData.description.trim(),
        displayOrder: parseInt(catData.order) || 1,
        active: true,
        updatedAt: new Date(),
      };

      if (editingCat) {
        await updateDocument("categories", editingCat.id, payload);
      } else {
        await addDocument("categories", { ...payload, createdAt: new Date() });
      }
      setCatData({ name: "", description: "", order: "1" });
      setEditingCat(null);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: signOut },
    ]);
  };

  const renderModalContent = () => {
    switch (activeModal) {
      case "profile":
        return (
          <View style={modalStyles.container}>
            <Text style={modalStyles.title}>Restaurant Profile</Text>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Name</Text>
              <TextInput
                value={profileData.name}
                onChangeText={(t) =>
                  setProfileData({ ...profileData, name: t })
                }
                style={modalStyles.input}
                placeholder="e.g. Olive Cafe"
              />
            </View>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Phone</Text>
              <TextInput
                value={profileData.phone}
                onChangeText={(t) =>
                  setProfileData({ ...profileData, phone: t })
                }
                style={modalStyles.input}
                keyboardType="phone-pad"
              />
            </View>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Email</Text>
              <TextInput
                value={profileData.email}
                onChangeText={(t) =>
                  setProfileData({ ...profileData, email: t })
                }
                style={modalStyles.input}
                keyboardType="email-address"
              />
            </View>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Address</Text>
              <TextInput
                value={profileData.address}
                onChangeText={(t) =>
                  setProfileData({ ...profileData, address: t })
                }
                style={[modalStyles.input, { height: 80 }]}
                multiline
              />
            </View>
            <TouchableOpacity
              style={modalStyles.saveBtn}
              onPress={handleSaveProfile}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={modalStyles.saveBtnText}>Save Profile</Text>
              )}
            </TouchableOpacity>
          </View>
        );
      case "billing":
        return (
          <ScrollView style={modalStyles.container}>
            <Text style={modalStyles.title}>Tax & Billing</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={[modalStyles.field, { flex: 1 }]}>
                <Text style={modalStyles.label}>GST/Tax (%)</Text>
                <TextInput
                  value={billingData.taxRate}
                  onChangeText={(t) =>
                    setBillingData({ ...billingData, taxRate: t })
                  }
                  style={modalStyles.input}
                  keyboardType="numeric"
                />
              </View>
              <View style={[modalStyles.field, { flex: 1 }]}>
                <Text style={modalStyles.label}>Discount (%)</Text>
                <TextInput
                  value={billingData.defaultDiscount}
                  onChangeText={(t) =>
                    setBillingData({ ...billingData, defaultDiscount: t })
                  }
                  style={modalStyles.input}
                  keyboardType="numeric"
                  placeholder="0"
                />
              </View>
            </View>

            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Service Charge (%)</Text>
              <TextInput
                value={billingData.serviceCharge}
                onChangeText={(t) =>
                  setBillingData({ ...billingData, serviceCharge: t })
                }
                style={modalStyles.input}
                keyboardType="numeric"
              />
            </View>

            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>GST Number</Text>
              <TextInput
                value={billingData.gstNumber}
                onChangeText={(t) =>
                  setBillingData({ ...billingData, gstNumber: t })
                }
                style={modalStyles.input}
                autoCapitalize="characters"
              />
            </View>

            <View
              style={[
                modalStyles.field,
                {
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  backgroundColor: "#F8FAFC",
                  padding: 12,
                  borderRadius: 12,
                },
              ]}
            >
              <Text style={[modalStyles.label, { marginBottom: 0 }]}>
                Enable Tax Calculations
              </Text>
              <Switch
                value={billingData.enableGST}
                onValueChange={(v) =>
                  setBillingData({ ...billingData, enableGST: v })
                }
              />
            </View>

            <TouchableOpacity
              style={modalStyles.saveBtn}
              onPress={handleSaveBilling}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={modalStyles.saveBtnText}>Save Billing Config</Text>
              )}
            </TouchableOpacity>
            <View style={{ height: 40 }} />
          </ScrollView>
        );
      case "ops":
        return (
          <View style={modalStyles.container}>
            <Text style={modalStyles.title}>Business Hours</Text>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Opening Time</Text>
              <TextInput
                value={opsData.openingTime}
                onChangeText={(t) => setOpsData({ ...opsData, openingTime: t })}
                style={modalStyles.input}
                placeholder="09:00"
              />
            </View>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Closing Time</Text>
              <TextInput
                value={opsData.closingTime}
                onChangeText={(t) => setOpsData({ ...opsData, closingTime: t })}
                style={modalStyles.input}
                placeholder="22:00"
              />
            </View>
            <TouchableOpacity
              style={modalStyles.saveBtn}
              onPress={handleSaveOps}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={modalStyles.saveBtnText}>Save Hours</Text>
              )}
            </TouchableOpacity>
          </View>
        );
      case "categories":
        return (
          <View style={modalStyles.container}>
            <Text style={modalStyles.title}>Menu Categories</Text>
            <View style={modalStyles.field}>
              <Text style={modalStyles.label}>Category Name</Text>
              <TextInput
                value={catData.name}
                onChangeText={(t) => setCatData({ ...catData, name: t })}
                style={modalStyles.input}
                placeholder="e.g. Beverages"
              />
            </View>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={[modalStyles.field, { flex: 1 }]}>
                <Text style={modalStyles.label}>Display Order</Text>
                <TextInput
                  value={catData.order}
                  onChangeText={(t) => setCatData({ ...catData, order: t })}
                  style={modalStyles.input}
                  keyboardType="numeric"
                />
              </View>
            </View>
            <TouchableOpacity
              style={modalStyles.saveBtn}
              onPress={handleCategorySubmit}
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={modalStyles.saveBtnText}>
                  {editingCat ? "Update" : "Add"} Category
                </Text>
              )}
            </TouchableOpacity>

            <ScrollView style={{ maxHeight: 250, marginTop: 20 }}>
              {categories.map((cat) => (
                <View key={cat.id} style={modalStyles.listItem}>
                  <View>
                    <Text style={modalStyles.listText}>{cat.name}</Text>
                    <Text style={{ fontSize: 10, color: "#94A3B8" }}>
                      Order: {cat.displayOrder}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingCat(cat);
                        setCatData({
                          name: cat.name,
                          description: cat.description || "",
                          order: cat.displayOrder.toString(),
                        });
                      }}
                    >
                      <Edit2 size={16} color={NAVY} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => deleteDocument("categories", cat.id)}
                    >
                      <Trash2 size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        );
      case "locations":
        return (
          <View style={modalStyles.container}>
            <Text style={modalStyles.title}>Manage Areas</Text>
            <View style={[modalStyles.field, { flexDirection: "row", gap: 8 }]}>
              <TextInput
                value={locationName}
                onChangeText={setLocationName}
                style={[modalStyles.input, { flex: 1 }]}
                placeholder="Area Name (e.g. Rooftop)"
              />
              <TouchableOpacity
                style={[
                  modalStyles.saveBtn,
                  { width: 44, marginTop: 0, padding: 0 },
                ]}
                onPress={handleLocationSubmit}
              >
                <Plus size={20} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {tableLocations.map((loc) => (
                <View key={loc.id} style={modalStyles.listItem}>
                  <Text style={modalStyles.listText}>{loc.name}</Text>
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingLoc(loc);
                        setLocationName(loc.name);
                      }}
                    >
                      <Edit2 size={16} color={NAVY} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => deleteDocument("table_locations", loc.id)}
                    >
                      <Trash2 size={16} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={styles.safeArea}>
      <ScreenHeader
        variant="secondary"
        title="Settings"
        subtitle="Full system configuration"
        onBackPress={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Center */}
        <View style={styles.profileSection}>
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              <Image source={IMAGES.UserAvatar} style={styles.avatarImage} />
              <TouchableOpacity style={styles.editAvatar}>
                <Text style={styles.editAvatarText}>EDIT</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {user?.name || "Admin User"}
              </Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
              <View style={styles.roleContainer}>
                <Shield size={12} color={NAVY} />
                <Text style={styles.roleText}>
                  {user?.role || "administrator"}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Account Settings */}
        <Text style={styles.sectionHeader}>Personal Account</Text>
        <View style={styles.cardGroup}>
          <SettingRow
            icon={User}
            label="Profile Information"
            value={user?.name}
          />
          <View style={styles.divider} />
          <SettingRow icon={Lock} label="Security & Password" />
          <View style={styles.divider} />
          <SettingRow icon={Bell} label="Push Notifications" value="Enabled" />
        </View>

        {/* Business Settings */}
        <Text style={styles.sectionHeader}>Business & POS</Text>
        <View style={styles.cardGroup}>
          <TouchableOpacity
            style={styles.businessCard}
            onPress={() => setActiveModal("profile")}
          >
            <View style={styles.businessLogoBox}>
              <Image
                source={IMAGES.Logo}
                style={styles.businessNameLogo}
                resizeMode="contain"
              />
            </View>
            <View style={styles.businessInfo}>
              <Text style={styles.businessTitle}>Restaurant Profile</Text>
              <Text style={styles.businessSub}>
                {profileData.name || "Manage your brand"}
              </Text>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </TouchableOpacity>
          <View style={styles.divider} />
          <SettingRow
            icon={Building2}
            label="Areas & Locations"
            value={`${tableLocations.length} Areas`}
            onPress={() => setActiveModal("locations")}
          />
          <View style={styles.divider} />
          <SettingRow
            icon={CreditCard}
            label="Tax & Billing"
            value={
              billingData.taxRate
                ? `${billingData.taxRate}% GST`
                : "Configure Tax"
            }
            onPress={() => setActiveModal("billing")}
          />
        </View>

        {/* Menu & Ops */}
        <Text style={styles.sectionHeader}>Operations</Text>
        <View style={styles.cardGroup}>
          <SettingRow
            icon={Clock}
            label="Business Hours"
            value={`${opsData.openingTime} - ${opsData.closingTime}`}
            onPress={() => setActiveModal("ops")}
          />
          <View style={styles.divider} />
          <SettingRow
            icon={Store}
            label="Menu Categories"
            value={`${categories.length} Categories`}
            onPress={() => setActiveModal("categories")}
          />
        </View>

        {/* General Settings */}
        <Text style={styles.sectionHeader}>General</Text>
        <View style={styles.cardGroup}>
          <SettingRow icon={HelpCircle} label="Help & Support" />
          <View style={styles.divider} />
          <SettingRow icon={Info} label="Legal & Privacy Policy" />
          <View style={styles.divider} />
          <SettingRow
            icon={LogOut}
            label="Log Out"
            onPress={handleSignOut}
            danger
          />
        </View>

        {/* System & Service Status */}
        <Text style={styles.sectionHeader}>System Status</Text>
        <View style={styles.cardGroup}>
          <View style={styles.serviceBanner}>
            <View style={styles.serviceBannerHeader}>
              <View style={styles.serviceIconContainer}>
                {firebaseServiceStatus.status === "active" ? (
                  <CheckCircle2 size={24} color="#10B981" />
                ) : firebaseServiceStatus.status === "expired" ? (
                  <AlertTriangle size={24} color="#EF4444" />
                ) : (
                  <Info size={24} color="#F59E0B" />
                )}
              </View>
              <View style={styles.serviceBannerInfo}>
                <Text style={styles.serviceBannerTitle}>
                  Service Subscription
                </Text>
                <Text style={styles.serviceBannerSub}>
                  {firebaseServiceStatus.status === "active"
                    ? "Your service is currently active and fully operational"
                    : firebaseServiceStatus.status === "expired"
                      ? "Your service plan has expired. Data syncing is paused."
                      : "Your service plan is currently disabled."}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge2,
                  {
                    backgroundColor:
                      firebaseServiceStatus.status === "active"
                        ? "#DCFCE7"
                        : firebaseServiceStatus.status === "expired"
                          ? "#FEE2E2"
                          : "#FEF3C7",
                    borderColor:
                      firebaseServiceStatus.status === "active"
                        ? "#BBF7D0"
                        : firebaseServiceStatus.status === "expired"
                          ? "#FECACA"
                          : "#FDE68A",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText2,
                    {
                      color:
                        firebaseServiceStatus.status === "active"
                          ? "#16A34A"
                          : firebaseServiceStatus.status === "expired"
                            ? "#DC2626"
                            : "#D97706",
                    },
                  ]}
                >
                  {firebaseServiceStatus.status.toUpperCase()}
                </Text>
              </View>
            </View>

            {firebaseServiceStatus.endDate && (
              <View style={styles.serviceBannerFooter}>
                <Text style={styles.serviceDateLabel}>Valid Until:</Text>
                <Text style={styles.serviceDateValue}>
                  {new Date(firebaseServiceStatus.endDate).toLocaleDateString(
                    "en-IN",
                    {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    },
                  )}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Branding Footer */}
        <View style={styles.footer}>
          <Image
            source={IMAGES.Logo}
            style={styles.footerLogo}
            resizeMode="contain"
          />
          <Text style={styles.footerTitle}>Swadiest</Text>
          <Text style={styles.versionText}>
            VERSION 1.0.0 • POWERED BY Swadiest
          </Text>
        </View>
      </ScrollView>

      {/* Modern Bottom Sheet Modal */}
      <Modal
        visible={!!activeModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={modalStyles.overlay}>
          <View style={modalStyles.sheet}>
            <View style={modalStyles.handle} />
            <TouchableOpacity
              style={modalStyles.closeBtn}
              onPress={() => setActiveModal(null)}
            >
              <X size={20} color={NAVY} />
            </TouchableOpacity>
            {renderModalContent()}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 20, paddingBottom: 60 },
  profileSection: {
    marginBottom: 32,
  },
  profileCard: {
    padding: 24,
    backgroundColor: "#fff",
    borderRadius: 32,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  avatarContainer: {
    position: "relative",
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F1F5F9",
  },
  editAvatar: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: "#fff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  editAvatarText: {
    fontSize: 9,
    fontWeight: "900",
    color: NAVY,
  },
  profileInfo: {
    marginLeft: 20,
    flex: 1,
  },
  profileName: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.5,
  },
  profileEmail: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "500",
  },
  roleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    backgroundColor: "#F1F5F9",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  roleText: {
    fontSize: 12,
    fontWeight: "700",
    color: NAVY,
    textTransform: "uppercase",
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "900",
    color: "#94A3B8",
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  cardGroup: {
    backgroundColor: "#fff",
    borderRadius: 24,
    marginBottom: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F1F5F9",
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 16,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 15, fontWeight: "700", color: "#1E293B" },
  rowValue: { fontSize: 13, color: "#94A3B8", fontWeight: "600" },
  divider: { height: 1.5, backgroundColor: "#F8FAFC", marginLeft: 80 },
  businessCard: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  businessLogoBox: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
  businessNameLogo: {
    width: 50,
    height: 30,
  },
  businessInfo: { flex: 1 },
  businessTitle: { fontSize: 16, fontWeight: "800", color: "#0F172A" },
  businessSub: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "500",
  },
  footer: {
    alignItems: "center",
    marginTop: 20,
    paddingBottom: 20,
  },
  footerLogo: {
    width: 60,
    height: 60,
    marginBottom: 8,
  },
  footerTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: NAVY,
    letterSpacing: 4,
    marginBottom: 12,
  },
  versionText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#CBD5E1",
    letterSpacing: 1,
  },
  serviceBanner: {
    padding: 20,
    backgroundColor: "#fff",
  },
  serviceBannerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  serviceIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  serviceBannerInfo: {
    flex: 1,
  },
  serviceBannerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 2,
  },
  serviceBannerSub: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
    lineHeight: 18,
  },
  statusBadge2: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeText2: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  serviceBannerFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  serviceDateLabel: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "600",
  },
  serviceDateValue: {
    fontSize: 13,
    fontWeight: "800",
    color: NAVY,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(1, 23, 57, 0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    paddingTop: 12,
    minHeight: "50%",
  },
  handle: {
    width: 40,
    height: 5,
    backgroundColor: "#E2E8F0",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 20,
  },
  closeBtn: {
    position: "absolute",
    right: 20,
    top: 20,
    zIndex: 10,
  },
  container: {
    marginTop: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: NAVY,
    marginBottom: 24,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  saveBtn: {
    backgroundColor: NAVY,
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 10,
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
  listItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  listText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1E293B",
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  paymentLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  paymentLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
});
