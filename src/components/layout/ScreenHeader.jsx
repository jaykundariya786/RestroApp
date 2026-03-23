import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Image,
  Linking,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, Phone, MessageCircle, Bell } from "lucide-react-native";
import { useAuth } from "../../hooks/useAuth";
import { useFirestoreCollection } from "../../hooks/useFirestore";
import { IMAGES } from "../../assets";

const NAVY = "#011739";

export const ScreenHeader = ({
  title,
  subtitle,
  icon: Icon,
  showBack = false,
  rightElement,
  variant = "default", // 'default' or 'home'
  onSupportPress,
  home,
}) => {
  const navigation = useNavigation();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const { data: notifications = [] } = useFirestoreCollection("notifications");
  const unreadCount = notifications.filter((n) => !n.read).length;

  if (variant === "home") {
    const handleLink = async (url) => {
      try {
        await Linking.openURL(url);
      } catch (err) {
        console.warn("Linking error:", err);
      }
    };

    return (
      <View style={[styles.homeContainer, { paddingTop: insets.top }]}>
        {home ? (
          <View style={styles.homeRow}>
            <TouchableOpacity onPress={() => navigation.navigate("Settings")}>
              <Image
                source={IMAGES.UserAvatar}
                style={styles.avatar}
              />
            </TouchableOpacity>
            <View style={styles.homeTextContainer}>
              <Text style={styles.homeGreeting}>
                Welcome <Text style={styles.wave}>👋</Text>,
              </Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || "User"}!
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.brandBox}>
            <Image
              source={IMAGES.NameLogo}
              style={styles.nameLogo}
              resizeMode="contain"
            />
          </View>
        )}

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButton}
            activeOpacity={0.7}
            onPress={() => navigation.navigate("Notifications")} // Navigate to Notifications Screen
          >
            <Bell size={20} color="#7C3AED" />
            {unreadCount > 0 && (
              <View style={styles.actionBadge}>
                <Text style={styles.badgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (variant === "secondary") {
    return (
      <View style={[styles.secondaryContainer, { paddingTop: insets.top }]}>
        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={styles.secondaryBack}
            activeOpacity={0.7}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color={NAVY} />
          </TouchableOpacity>
          <View style={styles.secondaryText}>
            <Text style={styles.secondaryTitle}>{title}</Text>
            {subtitle && (
              <Text style={styles.secondarySubtitle}>{subtitle}</Text>
            )}
          </View>
          {rightElement && (
            <View style={styles.secondaryRight}>{rightElement}</View>
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.leftSection}>
          {showBack ? (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              activeOpacity={0.7}
            >
              <ChevronLeft size={24} color="#fff" />
            </TouchableOpacity>
          ) : Icon ? (
            <View style={styles.iconBox}>
              <Icon size={22} color="#fff" />
            </View>
          ) : null}

          <View style={styles.titleContainer}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>

        {rightElement ? (
          <View style={styles.rightSection}>{rightElement}</View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: NAVY,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 12 : 16,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 12,
    color: "rgba(255,255,255,0.65)",
    marginTop: 2,
    fontWeight: "500",
  },
  rightSection: {
    marginLeft: 10,
  },
  // Home Variant Styles
  homeContainer: {
    backgroundColor: "#FFFFFF", // Soft pink background
    paddingHorizontal: 20,
    paddingBottom: 15,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    zIndex: 1000,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  homeRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: "#fff",
  },
  homeTextContainer: {
    flex: 1,
    marginLeft: 15,
  },
  homeGreeting: {
    fontSize: 12,
    fontWeight: "400", // Regular
    color: "#4B5563",
  },
  userName: {
    fontSize: 18,
    fontWeight: "800", // Bold
    color: "#1F2937",
    textTransform: "capitalize",
  },
  wave: {
    fontSize: 12,
  },
  homeSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  supportButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  actionBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#EF4444",
    borderWidth: 1.5,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  badgeText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "900",
  },
  // Secondary Variant Styles
  secondaryContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: "#F1F5F9",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    zIndex: 1000,
  },
  secondaryRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  secondaryBack: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  secondaryText: {
    flex: 1,
  },
  secondaryTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: NAVY,
  },
  secondarySubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 1,
    fontWeight: "600",
  },
  secondaryRight: {
    marginLeft: 10,
  },
  brandBox: {
    marginLeft: 10,
    height: 55,
    maxWidth: 100,
  },
  nameLogo: {
    width: 100,
    height: 55,
  },
  logoSmall: {
    width: 28,
    height: 28,
  },
});
