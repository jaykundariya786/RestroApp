import { useEffect } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Text,
} from "react-native";
import { BlurView } from "expo-blur";
import {
  LayoutDashboard,
  TableProperties,
  UtensilsCrossed,
  Receipt,
  Plus,
  FileBarChart,
  ClipboardList,
  Users,
  ChefHat,
  X,
} from "lucide-react-native";
import Animated, {
  useAnimatedStyle,
  withTiming,
  useSharedValue,
  interpolate,
} from "react-native-reanimated";
import { useFirestoreCollection } from "../hooks/useFirestore";
import { where } from "firebase/firestore";
import { Colors } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MARGIN = 16;
const TAB_BAR_WIDTH_PERCENT = 0.75; // Left pill width
const FAB_SIZE = 58;

const TABS = [
  { name: "Dashboard", label: "Home", Icon: LayoutDashboard },
  { name: "Tables", label: "Tables", Icon: TableProperties },
  { name: "Invoices", label: "Invoices", Icon: Receipt },
  { name: "Menu", label: "Menu", Icon: UtensilsCrossed },
];

const MENU_ACTIONS = [
  { name: "Reports", label: "Reports", Icon: FileBarChart, color: Colors.info },
  {
    name: "Inventory",
    label: "Inventory",
    Icon: ClipboardList,
    color: Colors.success,
  },
  { name: "Staff", label: "Staff", Icon: Users, color: Colors.text.secondary },
  { name: "Kitchen", label: "Kitchen", Icon: ChefHat, color: Colors.accent },
  // { name: "Orders", label: "Orders", Icon: ShoppingBag, color: "#E11D48" },
];

export function AnimatedTabBar({ state, descriptors, navigation }) {
  const { data: activeOrders = [] } = useFirestoreCollection("orders", [
    where("status", "in", ["submitted", "preparing", "ready"]),
  ]);

  const activeIndex = useSharedValue(state.index);
  const menuExpanded = useSharedValue(0); // 0 to 1

  const mainTabs = state.routes.filter((r) => r.name !== "Settings");

  useEffect(() => {
    const currentMainIndex = mainTabs.findIndex(
      (r) => r.name === state.routes[state.index].name,
    );
    if (currentMainIndex !== -1) {
      activeIndex.value = withTiming(currentMainIndex);
    }
  }, [state.index]);

  const indicatorStyle = useAnimatedStyle(() => {
    const tabWidth = (SCREEN_WIDTH * TAB_BAR_WIDTH_PERCENT - 20) / 4;
    return {
      transform: [{ translateX: activeIndex.value * tabWidth }],
    };
  });

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: withTiming(menuExpanded.value, { duration: 300 }),
    pointerEvents: menuExpanded.value > 0.5 ? "auto" : "none",
  }));

  const fabIconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(`${menuExpanded.value * 45}deg`) }],
  }));

  const toggleMenu = () => {
    menuExpanded.value =
      menuExpanded.value === 0 ? withTiming(1) : withTiming(0);
  };

  const navigateTo = (screen) => {
    menuExpanded.value = withTiming(0);
    if (screen === "Invoices") {
      navigation.navigate("Invoices");
    } else {
      navigation.navigate(screen);
    }
  };

  return (
    <View style={styles.outerContainer}>
      {/* Left Pill - Glassmorphic */}
      <View style={styles.pillWrapper}>
        <BlurView
          intensity={Platform.OS === "ios" ? 80 : 100}
          tint="light"
          style={styles.blurContainer}
        >
          <View style={styles.tabsContainer}>
            <Animated.View style={[styles.indicator, indicatorStyle]} />

            {mainTabs.map((route, index) => {
              const tab = TABS.find((t) => t.name === route.name);
              const isActive = state.index === state.routes.indexOf(route);

              return (
                <TouchableOpacity
                  key={route.key}
                  style={styles.tabItem}
                  onPress={() => navigateTo(route.name)}
                  activeOpacity={0.6}
                >
                  <View>
                    <tab.Icon
                      size={20}
                      color={isActive ? Colors.text.white : Colors.primary}
                      strokeWidth={2.5}
                      opacity={isActive ? 1 : 0.8}
                    />
                    {tab.hasBadge && activeOrders.length > 0 && (
                      <View style={styles.badge} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </BlurView>
      </View>

      {/* Right FAB & Blooming Menu */}
      <View style={styles.fabContainer}>
        {MENU_ACTIONS.map((action, index) => {
          const animatedSubStyle = useAnimatedStyle(() => {
            // Stagger effect: each button has a slightly shifted input range
            // We'll map menuExpanded (0-1) to the actual animation for this specific button
            const startPoint = index * 0.1;
            const endPoint = Math.min(startPoint + 0.6, 1);

            const progress = interpolate(
              menuExpanded.value,
              [startPoint, endPoint],
              [0, 1],
              "clamp",
            );

            const translateY = interpolate(
              progress,
              [0, 1],
              [0, -(index + 1) * 64 - 10],
            );

            const scale = interpolate(progress, [0, 1], [0.3, 1]);

            const opacity = interpolate(progress, [0, 0.4, 1], [0, 0, 1]);

            return {
              transform: [{ translateY }, { scale }],
              opacity,
            };
          });

          return (
            <Animated.View
              key={action.name}
              style={[styles.subButtonContainer, animatedSubStyle]}
            >
              <Text
                style={{
                  color: Colors.primary,
                  fontSize: 12,
                  fontWeight: "bold",
                }}
              >
                {action.name}
              </Text>
              <TouchableOpacity
                style={[styles.subButton, { backgroundColor: action.color }]}
                onPress={() => navigateTo(action.name)}
              >
                <action.Icon
                  size={20}
                  color={Colors.text.white}
                  strokeWidth={2.5}
                />
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* Main FAB */}
        <TouchableOpacity
          style={[styles.fab]}
          activeOpacity={0.8}
          onPress={toggleMenu}
        >
          <Animated.View style={fabIconStyle}>
            {menuExpanded.value > 0.5 ? (
              <X size={28} color={Colors.text.white} strokeWidth={3} />
            ) : (
              <Plus size={28} color={Colors.primary} strokeWidth={3} />
            )}
          </Animated.View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: "absolute",
    bottom: Platform.OS === "ios" ? 35 : 20,
    width: "100%",
    paddingHorizontal: MARGIN,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: "transparent",
    zIndex: 100,
  },
  pillWrapper: {
    width: SCREEN_WIDTH * TAB_BAR_WIDTH_PERCENT,
    height: 64,
    borderRadius: 32,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: `${Colors.text.white}66`,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 5,
    marginBottom: 0,
  },
  blurContainer: {
    flex: 1,
    backgroundColor: `${Colors.text.white}99`,
  },
  tabsContainer: {
    flex: 1,
    flexDirection: "row",
    paddingHorizontal: 10,
    alignItems: "center",
    position: "relative",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    zIndex: 2,
  },
  indicator: {
    position: "absolute",
    left: 10,
    width: (SCREEN_WIDTH * TAB_BAR_WIDTH_PERCENT - 20) / 4,
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 24,
    zIndex: 1,
  },
  fabContainer: {
    alignItems: "center",
    justifyContent: "flex-end",
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    backgroundColor: Colors.text.white,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.03)",
  },
  fabActive: {
    backgroundColor: Colors.primary,
  },
  subButtonContainer: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "flex-end",
    width: 100,
    bottom: 0,
    right: 5,
    flexDirection: "row",
    gap: 12,
  },
  subButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  subButtonLabel: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginRight: 12,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.error,
    borderWidth: 1.5,
    borderColor: Colors.text.white,
  },
});
