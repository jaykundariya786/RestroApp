import { useCallback, useMemo } from "react";
import { useNavigation } from "@react-navigation/native";

export function useKeyboardShortcuts() {
  const navigation = useNavigation();

  const showShortcutsHelp = useCallback(() => {
    // No-op for now
  }, []);

  const shortcuts = useMemo(() => {
    return [];
  }, []);

  // Keyboard shortcuts not natively supported without library on RN

  return { shortcuts, showShortcutsHelp };
}
