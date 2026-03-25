import React from "react";
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
import { Theme, Colors } from "../theme";

const NAVY = Colors.primary;

export const LoadingScreen = () => {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.text.white} />
      <Text style={styles.text}>Initializing...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    marginTop: 12,
    color: "rgba(255,255,255,0.7)",
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.semibold,
    letterSpacing: 0.5,
  },
});
