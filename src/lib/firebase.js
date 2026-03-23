import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyCXFWw74IYKDzODlufvHtTf-yAvhqbgnsU",
  authDomain: "restro-dc047.firebaseapp.com",
  projectId: "restro-dc047",
  storageBucket: "restro-dc047.firebasestorage.app",
  messagingSenderId: "121763070754",
  appId: "1:121763070754:web:c13f1e2250201684cddb7b",
  measurementId: "G-JSRV7HP886",
};

// Initialize Firebase only if not already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with Persistence for React Native
export const auth = getApps().length === 0 
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    })
  : getAuth(app);

export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
