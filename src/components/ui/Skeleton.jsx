import React, { useEffect, useRef } from "react";
import { Animated, View, StyleSheet } from "react-native";
import { Colors } from "../../theme";

export const Skeleton = ({
  width,
  height,
  borderRadius = 8,
  style,
  circle = false,
}) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();

    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: circle ? width / 2 : borderRadius,
          backgroundColor: Colors.divider,
          opacity,
        },
        style,
      ]}
    />
  );
};
