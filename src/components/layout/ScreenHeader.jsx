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
import { Theme, Colors } from "../../theme";

const NAVY = Colors.primary;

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
              <Image source={IMAGES.UserAvatar} style={styles.avatar} />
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
            <Bell size={20} color={Colors.accent} />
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
              <ChevronLeft size={24} color={Colors.text.white} />
            </TouchableOpacity>
          ) : Icon ? (
            <View style={styles.iconBox}>
              <Icon size={22} color={Colors.text.white} />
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
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 12 : 16,
    paddingBottom: 22,
    borderBottomLeftRadius: Theme.borderRadius.xl,
    borderBottomRightRadius: Theme.borderRadius.xl,
    ...Theme.shadows.md,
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
    borderRadius: Theme.borderRadius.md,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: Theme.borderRadius.lg,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.white,
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: Theme.typography.fontSizes.xs,
    color: "rgba(255,255,255,0.65)",
    marginTop: 2,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  rightSection: {
    marginLeft: 10,
  },
  // Home Variant Styles
  homeContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 20,
    paddingBottom: 15,
    ...Theme.shadows.sm,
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
    borderColor: Colors.surface,
  },
  homeTextContainer: {
    flex: 1,
    marginLeft: 15,
  },
  homeGreeting: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.regular,
    color: Colors.text.secondary,
  },
  userName: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.text.primary,
    textTransform: "capitalize",
  },
  wave: {
    fontSize: 12,
  },
  homeSubtitle: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  supportButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.xs,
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
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...Theme.shadows.xs,
  },
  actionBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    borderWidth: 1.5,
    borderColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 2,
  },
  badgeText: {
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.tiny,
    fontWeight: Theme.typography.fontWeights.black,
  },
  // Secondary Variant Styles
  secondaryContainer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderColor: Colors.divider,
    ...Theme.shadows.xs,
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
    backgroundColor: Colors.background,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  secondaryText: {
    flex: 1,
  },
  secondaryTitle: {
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
  },
  secondarySubtitle: {
    fontSize: Theme.typography.fontSizes.tiny,
    color: Colors.text.secondary,
    marginTop: 1,
    fontWeight: Theme.typography.fontWeights.semibold,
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
