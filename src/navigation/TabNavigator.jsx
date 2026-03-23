import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { DashboardScreen } from "../screens/DashboardScreen";
import { TablesScreen } from "../screens/TablesScreen";
import { MenuScreen } from "../screens/MenuScreen";
import { AnimatedTabBar } from "./AnimatedTabBar";
import { InvoicesScreen } from "../screens/InvoicesScreen";

const Tab = createBottomTabNavigator();

export const TabNavigator = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Tables" component={TablesScreen} />
      <Tab.Screen name="Menu" component={MenuScreen} />
      <Tab.Screen name="Invoices" component={InvoicesScreen} />
    </Tab.Navigator>
  );
};
