import React, { useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  ScrollView,
  StyleSheet,
  Dimensions,
  Image,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { useAuth } from "../hooks/useAuth";
import { useNavigation } from "@react-navigation/native";
import { IMAGES } from "../assets";

const { width, height } = Dimensions.get("window");

const ROLES = [
  { value: "admin", label: "Administrator", emoji: "👨‍💼" },
  { value: "cashier", label: "Cashier", emoji: "💰" },
  { value: "waiter", label: "Waiter", emoji: "🍽️" },
  { value: "kitchen", label: "Kitchen Staff", emoji: "👨‍🍳" },
];

export const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [localLoading, setLocalLoading] = useState(false);
  const { signIn, error: authError } = useAuth();

  const handleLogin = async () => {
    if (localLoading) return;

    if (!email.trim() || !password.trim()) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLocalLoading(true);
    try {
      await signIn(email.trim(), password, role);
      navigation.replace("Main");
    } catch (e) {
      Alert.alert(
        "Login Failed",
        e.message || "An error occurred. Please try again.",
      );
    } finally {
      setLocalLoading(false);
    }
  };

  return (
    <View style={styles.safeArea}>
      {/* Background Orbs */}
      <View style={[styles.orb, styles.orb1]} />
      <View style={[styles.orb, styles.orb2]} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={IMAGES.Logo}
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <Text style={styles.title}>RESTRO</Text>
          <Text style={styles.subtitle}>PREMIUM RESTAURANT SUITE</Text>
        </View>

        {/* glass Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In</Text>
          <Text style={styles.cardSubtitle}>
            Welcome back! Please enter your details.
          </Text>

          {/* Error Message */}
          {authError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{authError}</Text>
            </View>
          ) : null}

          {/* Role Selector */}
          <View style={styles.field}>
            <Text style={styles.label}>Select Your Role</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.roleScroll}
            >
              <View style={styles.roleGrid}>
                {ROLES.map((r) => (
                  <TouchableOpacity
                    key={r.value}
                    style={[
                      styles.roleButton,
                      role === r.value && styles.roleButtonActive,
                    ]}
                    onPress={() => setRole(r.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.roleEmoji}>{r.emoji}</Text>
                    <Text
                      style={[
                        styles.roleLabel,
                        role === r.value && styles.roleLabelActive,
                      ]}
                    >
                      {r.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Email Field */}
          <View style={styles.field}>
            <Text style={styles.label}>Email Address</Text>
            <Input
              placeholder="admin@demo.com"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoCorrect={false}
              style={styles.inputContainer}
            />
          </View>

          {/* Password Field */}
          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <Input
              placeholder="••••••••"
              placeholderTextColor="rgba(255,255,255,0.4)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.inputContainer}
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[
              styles.submitButton,
              localLoading && styles.submitButtonDisabled,
            ]}
            onPress={handleLogin}
            disabled={localLoading}
            activeOpacity={0.8}
          >
            {localLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>Continue to Dashboard</Text>
            )}
          </TouchableOpacity>

          {/* Demo Info */}
          <View style={styles.demoBox}>
            <Text style={styles.demoText}>
              DEMO ACCESS:{" "}
              <Text style={styles.demoBold}>admin@demo.com / demo123</Text>
            </Text>
          </View>
        </View>

        <Text style={styles.footerVersion}>
          V 1.0.0 • POWERED BY SMART SOLUTIONS
        </Text>
      </ScrollView>
    </View>
  );
};

const NAVY = "#011739";
const BLUE_ACCENT = "#3B82F6";

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: NAVY,
  },
  orb: {
    position: "absolute",
    width: width * 1.2,
    height: width * 1.2,
    borderRadius: width * 0.6,
    opacity: 0.1,
  },
  orb1: {
    top: -width * 0.6,
    left: -width * 0.3,
    backgroundColor: "#fff",
  },
  orb2: {
    bottom: -width * 0.4,
    right: -width * 0.4,
    backgroundColor: BLUE_ACCENT,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: height * 0.08,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  headerLogo: {
    width: 90,
    height: 90,
    marginBottom: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 9,
    color: "rgba(255,255,255,0.4)",
    marginTop: 2,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#fff",
  },
  cardSubtitle: {
    fontSize: 11,
    color: "rgba(255,255,255,0.4)",
    marginTop: 4,
    marginBottom: 20,
    fontWeight: "500",
  },
  errorBox: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.2)",
  },
  errorText: {
    color: "#F87171",
    fontSize: 11,
    textAlign: "center",
    fontWeight: "600",
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    color: "rgba(255,255,255,0.5)",
    marginBottom: 8,
    marginLeft: 2,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  roleScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  roleGrid: {
    flexDirection: "row",
    gap: 8,
    paddingRight: 20,
  },
  roleButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  roleButtonActive: {
    backgroundColor: BLUE_ACCENT,
    borderColor: BLUE_ACCENT,
  },
  roleEmoji: {
    fontSize: 14,
  },
  roleLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.4)",
  },
  roleLabelActive: {
    color: "#fff",
  },
  inputContainer: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.06)",
    color: "#fff",
    height: 48,
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: "600",
  },
  submitButton: {
    height: 52,
    backgroundColor: BLUE_ACCENT,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: BLUE_ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  demoBox: {
    marginTop: 24,
    alignItems: "center",
  },
  demoText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.3)",
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  demoBold: {
    fontWeight: "800",
    color: "rgba(255,255,255,0.5)",
  },
  footerVersion: {
    textAlign: "center",
    fontSize: 10,
    color: "rgba(255,255,255,0.2)",
    marginTop: height * 0.1,
    fontWeight: "800",
    letterSpacing: 2,
  },
});
