import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "../hooks/useAuth";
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

import { Theme, Colors } from "../theme";

const Stack = createNativeStackNavigator();

const GlobalAuthListener = () => {
  useAuth();
  return null;
};

export const AppNavigator = () => {
  return (
    <SafeAreaView
      edges={Platform.OS === "ios" ? [""] : ["bottom"]}
      style={{ flex: 1 }}
    >
      <NavigationContainer ref={navigationRef}>
        <GlobalAuthListener />
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{
            headerStyle: { backgroundColor: Colors.primary },
            headerTintColor: Colors.text.white,
            headerTitleStyle: { fontWeight: Theme.typography.fontWeights.bold },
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
