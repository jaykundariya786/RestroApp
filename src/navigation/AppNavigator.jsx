import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { TabNavigator } from "./TabNavigator";
import { LoginScreen } from "../screens/LoginScreen";
import { ReportsScreen } from "../screens/ReportsScreen";
import { InventoryScreen } from "../screens/InventoryScreen";
import { StaffScreen } from "../screens/StaffScreen";
import { OrdersScreen } from "../screens/OrdersScreen";
import { SplashScreen } from "../screens/SplashScreen";
import { KitchenDisplayScreen } from "../screens/KitchenDisplayScreen";
import { BillingScreen } from "../screens/BillingScreen";
import { navigationRef } from "./navigationRef";
import { SettingsScreen } from "../screens/SettingsScreen";
import { ServiceExpiredScreen } from "../screens/ServiceExpiredScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import { SafeAreaView } from "react-native-safe-area-context";
import { Platform } from "react-native";

const Stack = createNativeStackNavigator();

const NAVY = "#011739";

export const AppNavigator = () => {
  return (
    <SafeAreaView
      edges={Platform.OS === "ios" ? [""] : ["bottom"]}
      style={{ flex: 1 }}
    >
      <NavigationContainer ref={navigationRef}>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerStyle: { backgroundColor: NAVY },
            headerTintColor: "#fff",
            headerTitleStyle: { fontWeight: "700" },
            headerBackTitle: "Back",
          }}
        >
          <Stack.Screen
            name="Splash"
            component={SplashScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ServiceExpired"
            component={ServiceExpiredScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Main"
            component={TabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Reports"
            component={ReportsScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Inventory"
            component={InventoryScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Staff"
            component={StaffScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Orders"
            component={OrdersScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Kitchen"
            component={KitchenDisplayScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Billing"
            component={BillingScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Settings"
            component={SettingsScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Notifications"
            component={NotificationsScreen}
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaView>
  );
};
