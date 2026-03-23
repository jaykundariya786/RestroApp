import "./global.css";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Provider } from "react-redux";
import { store } from "./src/store";
import { FirebaseServiceProvider } from "./src/contexts/FirebaseServiceContext";
import { StatusBar } from "react-native";

export default function App() {
  return (
    <Provider store={store}>
      <FirebaseServiceProvider>
        <StatusBar backgroundColor="#011739" barStyle="dark-content" />
        <SafeAreaProvider>
          <AppNavigator />
        </SafeAreaProvider>
      </FirebaseServiceProvider>
    </Provider>
  );
}
