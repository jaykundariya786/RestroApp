import React, { useState, useMemo } from "react";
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
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useFirestoreCollection,
  addDocument,
  updateDocument,
  deleteDocument,
} from "../hooks/useFirestore";
import { ScreenHeader } from "../components/layout/ScreenHeader";
import {
  Users,
  UserPlus,
  Search,
  Edit3,
  Trash2,
  Filter,
  X,
  Shield,
  UserCheck,
  UserX,
  Phone,
  Mail,
  Clock,
  ChevronRight,
  TrendingUp,
} from "lucide-react-native";
import { auth, db } from "../lib/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, updateDoc, deleteDoc } from "firebase/firestore";

const ROLE_COLORS = {
  admin: { bg: "#FEE2E2", text: "#991B1B", icon: Shield },
  cashier: { bg: "#DBEAFE", text: "#1E40AF", icon: Users },
  waiter: { bg: "#D1FAE5", text: "#065F46", icon: Users },
  kitchen: { bg: "#FFEDD5", text: "#9A3412", icon: Users },
};

export const StaffScreen = ({ navigation }) => {
  const { data: staff = [], loading } = useFirestoreCollection("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    role: "waiter",
    password: "",
    salary: "",
    startTime: "09:00",
    endTime: "18:00",
  });

  const filteredStaff = useMemo(() => {
    return staff.filter((s) => {
      const matchesSearch =
        s.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.email?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === "all" || s.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [staff, searchQuery, roleFilter]);

  const stats = useMemo(
    () => ({
      total: staff.length,
      active: staff.filter((s) => s.isActive !== false).length,
      admins: staff.filter((s) => s.role === "admin").length,
      kitchen: staff.filter((s) => s.role === "kitchen").length,
    }),
    [staff],
  );

  const handleOpenModal = (user = null) => {
    if (user) {
      setSelectedStaff(user);
      setFormData({
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        password: "",
        salary: user.salary?.toString() || "",
        startTime: user.shift?.startTime || "09:00",
        endTime: user.shift?.endTime || "18:00",
      });
    } else {
      setSelectedStaff(null);
      setFormData({
        name: "",
        email: "",
        phone: "",
        role: "waiter",
        password: "",
        salary: "",
        startTime: "09:00",
        endTime: "18:00",
      });
    }
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (
      !formData.name ||
      !formData.email ||
      (!selectedStaff && !formData.password)
    ) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    setIsSaving(true);
    try {
      if (selectedStaff) {
        // Update existing
        const updateData = {
          name: formData.name,
          phone: formData.phone,
          role: formData.role,
          salary: formData.salary ? parseFloat(formData.salary) : 0,
          shift: { startTime: formData.startTime, endTime: formData.endTime },
          updatedAt: new Date().toISOString(),
        };
        await updateDocument("users", selectedStaff.id, updateData);
      } else {
        // Create new
        const cred = await createUserWithEmailAndPassword(
          auth,
          formData.email,
          formData.password,
        );
        const newData = {
          uid: cred.user.uid,
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role,
          isActive: true,
          salary: formData.salary ? parseFloat(formData.salary) : 0,
          shift: { startTime: formData.startTime, endTime: formData.endTime },
          createdAt: new Date().toISOString(),
          joinedDate: new Date().toISOString(),
        };
        await addDocument("users", newData);
      }
      setIsModalOpen(false);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = (id, name) => {
    Alert.alert("Delete Staff", `Are you sure you want to delete ${name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDocument("users", id);
          } catch (e) {
            Alert.alert("Error", e.message);
          }
        },
      },
    ]);
  };

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      await updateDocument("users", id, { isActive: !currentStatus });
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <View style={styles.safeArea}>
      <ScreenHeader
        variant="secondary"
        title="Staff Hub"
        subtitle={`${staff.length} active team members`}
      />

      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.filterContainer}>
          <View style={styles.searchBar}>
            <Search size={18} color="#64748B" />
            <TextInput
              placeholder="Search by name or email..."
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery !== "" && (
              <TouchableOpacity onPress={() => setSearchQuery("")}>
                <X size={16} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.roleFilters}
          >
            {["all", "admin", "cashier", "waiter", "kitchen"].map((role) => (
              <TouchableOpacity
                key={role}
                onPress={() => setRoleFilter(role)}
                style={[
                  styles.roleTab,
                  roleFilter === role && styles.roleTabActive,
                ]}
              >
                <Text
                  style={[
                    styles.roleTabText,
                    roleFilter === role && styles.roleTabTextActive,
                  ]}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {loading ? (
          <ActivityIndicator
            style={{ marginTop: 40 }}
            color="#011739"
            size="large"
          />
        ) : (
          <View style={styles.list}>
            {filteredStaff.length === 0 ? (
              <View style={styles.empty}>
                <Users size={48} color="#CBD5E1" />
                <Text style={styles.emptyText}>No matches found</Text>
              </View>
            ) : (
              filteredStaff.map((item) => {
                const roleStyle = ROLE_COLORS[item.role] || ROLE_COLORS.admin;
                const isOnline = !!item.activeSessionId;
                const isActive = item.isActive !== false;

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.card}
                    onPress={() => handleOpenModal(item)}
                  >
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>
                        {item.name?.charAt(0)?.toUpperCase() || "?"}
                      </Text>
                      <View
                        style={[
                          styles.avatarStatus,
                          { backgroundColor: isOnline ? "#22C55E" : "#CBD5E1" },
                        ]}
                      />
                    </View>
                    <View style={styles.info}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Text style={styles.name}>{item.name}</Text>
                        <View
                          style={[
                            styles.roleBadge,
                            { backgroundColor: roleStyle.bg },
                          ]}
                        >
                          <Text
                            style={[styles.roleText, { color: roleStyle.text }]}
                          >
                            {item.role}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.email}>{item.email}</Text>
                    </View>
                    <View style={styles.right}>
                      <Switch
                        value={isActive}
                        onValueChange={() =>
                          handleToggleStatus(item.id, isActive)
                        }
                        trackColor={{ true: "#10B981", false: "#CBD5E1" }}
                      />
                      <TouchableOpacity
                        onPress={() => handleDelete(item.id, item.name)}
                      >
                        <Trash2 size={18} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => handleOpenModal()}>
        <UserPlus size={24} color="#fff" />
      </TouchableOpacity>

      <Modal visible={isModalOpen} animationType="slide" transparent>
        <View style={modalStyles.overlay}>
          <View style={modalStyles.sheet}>
            <View style={modalStyles.header}>
              <Text style={modalStyles.title}>
                {selectedStaff ? "Edit Staff Member" : "Add New Staff"}
              </Text>
              <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                <X size={24} color="#011739" />
              </TouchableOpacity>
            </View>

            <ScrollView style={modalStyles.form}>
              <Text style={modalStyles.label}>Full Name *</Text>
              <TextInput
                value={formData.name}
                onChangeText={(t) => setFormData({ ...formData, name: t })}
                style={modalStyles.input}
                placeholder="John Doe"
              />

              <Text style={modalStyles.label}>Email Address *</Text>
              <TextInput
                value={formData.email}
                onChangeText={(t) => setFormData({ ...formData, email: t })}
                style={modalStyles.input}
                placeholder="john@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!selectedStaff}
              />

              {!selectedStaff && (
                <>
                  <Text style={modalStyles.label}>Password *</Text>
                  <TextInput
                    value={formData.password}
                    onChangeText={(t) =>
                      setFormData({ ...formData, password: t })
                    }
                    style={modalStyles.input}
                    placeholder="Min 6 characters"
                    secureTextEntry
                  />
                </>
              )}

              <Text style={modalStyles.label}>Phone Number</Text>
              <TextInput
                value={formData.phone}
                onChangeText={(t) => setFormData({ ...formData, phone: t })}
                style={modalStyles.input}
                placeholder="+91 00000 00000"
                keyboardType="phone-pad"
              />

              <Text style={modalStyles.label}>Role *</Text>
              <View style={modalStyles.roleGrid}>
                {["admin", "cashier", "waiter", "kitchen"].map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setFormData({ ...formData, role: r })}
                    style={[
                      modalStyles.roleBtn,
                      formData.role === r && modalStyles.roleBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        modalStyles.roleBtnText,
                        formData.role === r && modalStyles.roleBtnTextActive,
                      ]}
                    >
                      {r.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={modalStyles.label}>Monthly Salary (₹)</Text>
              <TextInput
                value={formData.salary}
                onChangeText={(t) => setFormData({ ...formData, salary: t })}
                style={modalStyles.input}
                placeholder="0.00"
                keyboardType="numeric"
              />

              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.label}>Shift Starts</Text>
                  <TextInput
                    value={formData.startTime}
                    onChangeText={(t) =>
                      setFormData({ ...formData, startTime: t })
                    }
                    style={modalStyles.input}
                    placeholder="09:00"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={modalStyles.label}>Shift Ends</Text>
                  <TextInput
                    value={formData.endTime}
                    onChangeText={(t) =>
                      setFormData({ ...formData, endTime: t })
                    }
                    style={modalStyles.input}
                    placeholder="18:00"
                  />
                </View>
              </View>

              <TouchableOpacity
                style={modalStyles.saveBtn}
                onPress={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={modalStyles.saveBtnText}>
                    {selectedStaff ? "Update Member" : "Create Account"}
                  </Text>
                )}
              </TouchableOpacity>
              <View style={{ height: 100 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },

  filterContainer: { backgroundColor: "#F8FAFC", paddingBottom: 12 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    margin: 16,
    backgroundColor: "#fff",
    height: 50,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  searchInput: { flex: 1, fontSize: 14, color: "#1E293B", fontWeight: "500" },
  roleFilters: { gap: 10, paddingBottom: 4, paddingHorizontal: 16 },
  roleTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  roleTabActive: { backgroundColor: "#011739", borderColor: "#011739" },
  roleTabText: { fontSize: 13, fontWeight: "700", color: "#64748B" },
  roleTabTextActive: { color: "#fff" },
  list: { gap: 12, paddingHorizontal: 16 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#011739",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarStatus: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "#fff",
  },
  avatarText: { fontSize: 20, fontWeight: "800", color: "#fff" },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: "800", color: "#1E293B" },
  email: { fontSize: 12, color: "#64748B", marginTop: 2 },
  roleBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  roleText: { fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  right: { alignItems: "flex-end", gap: 12 },
  empty: { alignItems: "center", paddingTop: 60 },
  emptyText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#94A3B8",
    marginTop: 16,
  },
  fab: {
    position: "absolute",
    bottom: 30,
    right: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#011739",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#011739",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    height: "90%",
    paddingBottom: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  title: { fontSize: 20, fontWeight: "800", color: "#011739" },
  form: { padding: 24 },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  roleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  roleBtn: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  roleBtnActive: { backgroundColor: "#011739", borderColor: "#011739" },
  roleBtnText: { fontSize: 12, fontWeight: "800", color: "#64748B" },
  roleBtnTextActive: { color: "#fff" },
  saveBtn: {
    backgroundColor: "#011739",
    borderRadius: 15,
    padding: 18,
    alignItems: "center",
    marginTop: 32,
    shadowColor: "#011739",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  saveBtnText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
