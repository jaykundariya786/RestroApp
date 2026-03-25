import { useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  Image,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../hooks/useAuth";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { IMAGES } from "../assets";

import { Theme, Colors } from "../theme";

const { width } = Dimensions.get("window");

export const SplashScreen = () => {
  const navigation = useNavigation();
  const { user, isInitialized, isLoading } = useAuth();
  const { isDataLoadingAllowed } = useFirebaseService();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const orb1Anim = useRef(new Animated.Value(0)).current;
  const orb2Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in and scale up the logo
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();

    // Floating orbs animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(orb1Anim, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(orb1Anim, {
          toValue: 0,
          duration: 4000,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(orb2Anim, {
          toValue: 1,
          duration: 5000,
          useNativeDriver: true,
        }),
        Animated.timing(orb2Anim, {
          toValue: 0,
          duration: 5000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  useEffect(() => {
    // Only proceed once auth is initialized
    if (isInitialized && !isLoading) {
      const timer = setTimeout(() => {
        if (user) {
          if (!isDataLoadingAllowed) {
            console.log(
              "SplashScreen: Service expired, entering ServiceExpired...",
            );
            navigation.replace("ServiceExpired");
          } else {
            console.log("SplashScreen: Authorized, entering app...");
            navigation.replace("Main");
          }
        } else {
          console.log("SplashScreen: Unauthorized, redirecting to login...");
          navigation.replace("Login");
        }
      }, 2000); // 2 seconds for premium experience
      return () => clearTimeout(timer);
    }
  }, [isInitialized, isLoading, user, navigation, isDataLoadingAllowed]);

  const orb1TranslateY = orb1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -30],
  });

  const orb2TranslateY = orb2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 20],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Background Decorative Orbs */}
      <Animated.View
        style={[
          styles.orb,
          styles.orb1,
          { transform: [{ translateY: orb1TranslateY }] },
        ]}
      />
      <Animated.View
        style={[
          styles.orb,
          styles.orb2,
          { transform: [{ translateY: orb2TranslateY }] },
        ]}
      />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <Image source={IMAGES.Logo} style={styles.logo} resizeMode="contain" />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  orb: {
    position: "absolute",
    borderRadius: 1000,
    backgroundColor: `${Colors.text.white}0D`,
  },
  orb1: {
    width: width * 0.8,
    height: width * 0.8,
    top: -width * 0.2,
    left: -width * 0.2,
  },
  orb2: {
    width: width * 0.6,
    height: width * 0.6,
    bottom: -width * 0.1,
    right: -width * 0.1,
    backgroundColor: `${Colors.info}14`,
  },
  content: {
    alignItems: "center",
  },
  logoContainer: {
    width: 140,
    height: 140,
    borderRadius: 45,
    backgroundColor: `${Colors.text.white}26`,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    borderWidth: 1,
    borderColor: `${Colors.text.white}40`,
    overflow: "hidden",
  },
  logo: {
    width: 200,
    height: 200,
  },
  title: {
    fontSize: Theme.typography.fontSizes.display,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.text.white,
    letterSpacing: 8,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: Theme.typography.fontSizes.base,
    color: `${Colors.text.white}80`,
    fontWeight: Theme.typography.fontWeights.semibold,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  footer: {
    position: "absolute",
    bottom: 60,
  },
  footerText: {
    color: `${Colors.text.white}66`,
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.medium,
    letterSpacing: 1,
  },
});
