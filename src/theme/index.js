import { Platform } from "react-native";

export const Theme = {
  colors: {
    // Primary Brand Colors
    primary: "#011739", // Navy
    secondary: "#3B82F6", // Blue Accent
    accent: "#8B5CF6", // Purple Accent
    orange: "#EA580C", // Purple Accent
    
    // Status Colors (Matching user preference)
    success: "#16A34A",
    error: "#EF4444",
    warning: "#F59E0B",
    info: "#3B82F6",
    
    // Semantic Backgrounds
    background: "#F8FAFC",
    surface: "#FFFFFF",
    surfaceAlt: "#F1F5F9",
    
    // Neutral Palette
    text: {
      primary: "#1E293B",
      secondary: "#64748B",
      muted: "#94A3B8",
      white: "#FFFFFF",
    },
    border: "#E2E8F0",
    divider: "#F1F5F9",
    
    // Tables Status Specific
    status: {
      tables: {
        available: { text: "#10B981", bg: "#ECFDF5" },
        occupied: { text: "#3B82F6", bg: "#EFF6FF" },
        ordering: { text: "#F59E0B", bg: "#FFFBEB" },
        eating: { text: "#8B5CF6", bg: "#F5F3FF" },
        billing: { text: "#EF4444", bg: "#FEF2F2" },
      },
      orders: {
        pending: { text: "#92400E", bg: "#FEF3C7" },
        submitted: { text: "#1D4ED8", bg: "#DBEAFE" },
        preparing: { text: "#C2410C", bg: "#FFF7ED" },
        ready: { text: "#166534", bg: "#DCFCE7" },
        served: { text: "#6D28D9", bg: "#EDE9FE" },
        completed: { text: "#475569", bg: "#F1F5F9" },
      }
    }
  },
  
  typography: {
    fontFamilies: {
      sans: Platform.OS === "ios" ? "System" : "sans-serif",
      mono: Platform.OS === "ios" ? "Courier" : "monospace",
    },
    fontSizes: {
      tiny: 10,
      xs: 12,
      sm: 13,
      base: 14,
      md: 15,
      lg: 16,
      xl: 18,
      h3: 20,
      h2: 24,
      h1: 32,
      display: 42,
    },
    fontWeights: {
      regular: "400",
      medium: "500",
      semibold: "600",
      bold: "700",
      extrabold: "800",
      black: "900",
    }
  },
  
  spacing: {
    none: 0,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    huge: 32,
  },
  
  borderRadius: {
    none: 0,
    xs: 4,
    sm: 6,
    md: 8,
    lg: 12,
    xl: 16,
    xxl: 20,
    full: 9999,
  },
  
  shadows: {
    none: {
      shadowColor: "transparent",
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    xs: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    sm: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 2,
    },
    md: {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 4,
    },
    lg: {
      shadowColor: "#011739",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.2,
      shadowRadius: 20,
      elevation: 8,
    }
  }
};

export const Colors = Theme.colors;
export default Theme;
