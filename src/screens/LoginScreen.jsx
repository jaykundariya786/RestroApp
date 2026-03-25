import { useState } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  ScrollView,
  FlatList,
  StyleSheet,
  Dimensions,
  Image,
} from "react-native";
import { Input } from "../components/ui/input";
import { useAuth } from "../hooks/useAuth";
import { Theme, Colors } from "../theme";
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
            <FlatList
              data={ROLES}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.value}
              contentContainerStyle={styles.roleGrid}
              renderItem={({ item: r }) => (
                <TouchableOpacity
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
              )}
            />
          </View>

          {/* Email Field */}
          <View style={styles.field}>
            <Text style={styles.label}>Email Address</Text>
            <View
              style={{
                paddingHorizontal: 20,
              }}
            >
              <Input
                placeholder="admin@demo.com"
                placeholderTextColor={`${Colors.text.white}66`}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoCorrect={false}
                style={styles.inputContainer}
              />
            </View>
          </View>

          {/* Password Field */}
          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <View
              style={{
                paddingHorizontal: 20,
              }}
            >
              <Input
                placeholder="••••••••"
                placeholderTextColor={`${Colors.text.white}66`}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.inputContainer}
              />
            </View>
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
              <ActivityIndicator color={Colors.text.white} />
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.primary,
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
    backgroundColor: Colors.text.white,
  },
  orb2: {
    bottom: -width * 0.4,
    right: -width * 0.4,
    backgroundColor: Colors.secondary,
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
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.white,
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: `${Colors.text.white}66`,
    marginTop: 2,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  card: {
    backgroundColor: `${Colors.text.white}14`,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: `${Colors.text.white}1A`,
  },
  cardTitle: {
    fontSize: Theme.typography.fontSizes.h3,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.white,
    paddingTop: 20,
    paddingHorizontal: 20,
  },
  cardSubtitle: {
    fontSize: Theme.typography.fontSizes.xs,
    color: `${Colors.text.white}66`,
    marginTop: 4,
    marginBottom: 20,
    paddingHorizontal: 20,
    fontWeight: "500",
  },
  errorBox: {
    backgroundColor: `${Colors.error}14`,
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${Colors.error}33`,
  },
  errorText: {
    color: Colors.error,
    fontSize: Theme.typography.fontSizes.xs,
    textAlign: "center",
    fontWeight: "600",
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: `${Colors.text.white}80`,
    marginBottom: 8,
    marginLeft: 2,
    textTransform: "uppercase",
    letterSpacing: 1,
    paddingHorizontal: 20,
  },
  roleGrid: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 20,
  },
  roleButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: `${Colors.text.white}0A`,
    borderRadius: 12,
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderColor: `${Colors.text.white}14`,
  },
  roleButtonActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  roleEmoji: {
    fontSize: Theme.typography.fontSizes.base,
  },
  roleLabel: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: `${Colors.text.white}66`,
  },
  roleLabelActive: {
    color: Colors.text.white,
  },
  inputContainer: {
    backgroundColor: `${Colors.text.white}0A`,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: `${Colors.text.white}0F`,
    color: Colors.text.white,
    height: 48,
    paddingHorizontal: 16,
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.semibold,
  },
  submitButton: {
    height: 52,
    backgroundColor: Colors.secondary,
    borderRadius: Theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: Colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginHorizontal: 20,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.xl,
    fontWeight: Theme.typography.fontWeights.black,
    letterSpacing: 0.5,
  },
  demoBox: {
    alignItems: "center",
    padding: 20,
  },
  demoText: {
    fontSize: Theme.typography.fontSizes.xs,
    color: `${Colors.text.white}4D`,
    fontWeight: Theme.typography.fontWeights.semibold,
    letterSpacing: 0.5,
  },
  demoBold: {
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: `${Colors.text.white}80`,
  },
  footerVersion: {
    textAlign: "center",
    fontSize: Theme.typography.fontSizes.tiny,
    color: `${Colors.text.white}33`,
    marginTop: height * 0.1,
    fontWeight: Theme.typography.fontWeights.extrabold,
    letterSpacing: 2,
  },
});
