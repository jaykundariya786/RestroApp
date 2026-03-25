import { useState, useEffect } from "react";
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
import { useAuth } from "../hooks/useAuth";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import { IMAGES } from "../assets";
import { Theme, Colors } from "../theme";
import {
  useFirestoreCollection,
  updateDocument,
  addDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import {
  Shield,
  Store,
  HelpCircle,
  ChevronRight,
  LogOut,
  CreditCard,
  Building2,
  Info,
  Clock,
  Plus,
  Trash2,
  Edit2,
  X,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";

const NAVY = Colors.primary;

const SettingRow = ({ icon: Icon, label, value, onPress, danger }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
    <View
      style={[
        styles.rowIcon,
        {
          backgroundColor: danger
            ? `${Colors.error}1A`
            : `${Colors.info}1A`,
        },
      ]}
    >
      <Icon size={18} color={danger ? Colors.error : Colors.primary} />
    </View>
    <View style={styles.rowContent}>
      <Text style={[styles.rowLabel, danger && { color: Colors.error }]}>
        {label}
      </Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
    </View>
    <ChevronRight size={16} color={danger ? Colors.error : Colors.text.muted} />
  </TouchableOpacity>
);

export const SettingsScreen = () => {
  const { user, signOut } = useAuth();
  const navigation = useNavigation();
  const { firebaseServiceStatus } = useFirebaseService();

  const isAdmin =
    user?.role === "admin" ||
    user?.role === "owner" ||
    user?.role === "administrator";

  const isManager = isAdmin || user?.role === "manager";
  // Settings from Firestore
  const { data: firestoreSettings = [] } = useFirestoreCollection("settings");
  const { data: tableLocations = [] } =
    useFirestoreCollection("table_locations");
  const { data: categories = [] } = useFirestoreCollection("categories");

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
                <ActivityIndicator color={Colors.text.white} />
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
                  backgroundColor: Colors.background,
                  padding: 12,
                  borderRadius: Theme.borderRadius.md,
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
                <ActivityIndicator color={Colors.text.white} />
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
                <ActivityIndicator color={Colors.text.white} />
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
                <ActivityIndicator color={Colors.text.white} />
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
                    <Text style={{ fontSize: 10, color: Colors.text.muted }}>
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
                      <Trash2 size={16} color={Colors.error} />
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
                <Plus size={20} color={Colors.text.white} />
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
                      <Trash2 size={16} color={Colors.error} />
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
        <Text style={styles.sectionHeader}>Personal Account</Text>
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

        {/* Business Settings */}
        {isAdmin && (
          <>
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
                <ChevronRight size={18} color={Colors.text.muted} />
              </TouchableOpacity>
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
          </>
        )}

        {/* Menu & Ops */}
        {(isAdmin || isManager) && (
          <>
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
              <View style={styles.divider} />
              <SettingRow
                icon={Building2}
                label="Areas & Locations"
                value={`${tableLocations.length} Areas`}
                onPress={() => setActiveModal("locations")}
              />
            </View>
          </>
        )}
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
        {isAdmin && (
          <>
            <Text style={styles.sectionHeader}>System Status</Text>
            <View style={styles.cardGroup}>
              <View style={styles.serviceBanner}>
                <View style={styles.serviceBannerHeader}>
                  <View style={styles.serviceIconContainer}>
                    {firebaseServiceStatus.status === "active" ? (
                      <CheckCircle2 size={24} color={Colors.success} />
                    ) : firebaseServiceStatus.status === "expired" ? (
                      <AlertTriangle size={24} color={Colors.error} />
                    ) : (
                      <Info size={24} color={Colors.warning} />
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
                            ? Colors.status.orders.ready.bg
                            : firebaseServiceStatus.status === "expired"
                              ? Colors.status.tables.billing.bg
                              : Colors.status.orders.pending.bg,
                        borderColor:
                          firebaseServiceStatus.status === "active"
                            ? `${Colors.success}40`
                            : firebaseServiceStatus.status === "expired"
                              ? `${Colors.error}40`
                              : `${Colors.warning}40`,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText2,
                        {
                          color:
                            firebaseServiceStatus.status === "active"
                              ? Colors.success
                              : firebaseServiceStatus.status === "expired"
                                ? Colors.error
                                : Colors.warning,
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
                      {new Date(
                        firebaseServiceStatus.endDate,
                      ).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </>
        )}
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
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 60 },
  profileSection: {
    marginBottom: 24,
  },
  profileCard: {
    padding: 24,
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xxl,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  avatarContainer: {
    position: "relative",
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceAlt,
  },
  editAvatar: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Theme.shadows.xs,
  },
  editAvatarText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  profileInfo: {
    marginLeft: 20,
    flex: 1,
  },
  profileName: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  profileEmail: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  roleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    backgroundColor: Colors.surfaceAlt,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.md,
    gap: 6,
  },
  roleText: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.primary,
    textTransform: "uppercase",
  },
  sectionHeader: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.muted,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 1.5,
  },
  cardGroup: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xl,
    marginBottom: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Theme.shadows.xs,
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
    borderRadius: Theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: { flex: 1 },
  rowLabel: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.primary,
  },
  rowValue: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  divider: { height: 1.5, backgroundColor: Colors.divider, marginLeft: 80 },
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
  businessTitle: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
  },
  businessSub: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.medium,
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
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    letterSpacing: 4,
    marginBottom: 12,
  },
  versionText: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.muted,
    letterSpacing: 1,
  },
  serviceBanner: {
    padding: 20,
    backgroundColor: Colors.surface,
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
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  serviceBannerInfo: {
    flex: 1,
  },
  serviceBannerTitle: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
    marginBottom: 2,
  },
  serviceBannerSub: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.secondary,
    fontWeight: Theme.typography.fontWeights.medium,
    lineHeight: 18,
  },
  statusBadge2: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.borderRadius.md,
    borderWidth: 1,
  },
  statusBadgeText2: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    letterSpacing: 0.5,
  },
  serviceBannerFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  serviceDateLabel: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.muted,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  serviceDateValue: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(1, 23, 57, 0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    padding: 24,
    paddingTop: 12,
    minHeight: "50%",
  },
  handle: {
    width: 40,
    height: 5,
    backgroundColor: Colors.border,
    borderRadius: Theme.borderRadius.xs,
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
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    marginBottom: 24,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  input: {
    backgroundColor: Colors.background,
    borderRadius: Theme.borderRadius.lg,
    padding: 14,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.semibold,
    color: Colors.text.primary,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    padding: 16,
    borderRadius: Theme.borderRadius.xl,
    alignItems: "center",
    marginTop: 10,
    ...Theme.shadows.md,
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
