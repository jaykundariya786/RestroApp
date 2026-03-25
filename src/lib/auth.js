import {
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import {
  doc,
  getDoc,
  updateDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import { randomUUID } from "expo-crypto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { reset as globalReset } from "../navigation/navigationRef";
import { store } from "../store";
import { setUser } from "../store/authSlice";

let sessionMonitorUnsubscribe = null;
let isManualSignInInProgress = false;

/**
 * Gets the stored user from local storage for instant restoration
 */
export async function getStoredUser() {
  try {
    const storedUser = await AsyncStorage.getItem("authUser");
    if (storedUser) {
      return JSON.parse(storedUser);
    }
  } catch (e) {
    console.error("Error reading stored user:", e);
  }
  return null;
}

export async function signIn(
  email,
  password,
  role
) {
  isManualSignInInProgress = true;
  try {
    let result;

    try {
      // Try to sign in with existing account
      result = await signInWithEmailAndPassword(auth, email, password);
    } catch (authError) {
      // If user doesn't exist and it's the admin account, create it
      if (
        authError.code === "auth/user-not-found" &&
        email === "admin@demo.com" &&
        role === "admin"
      ) {
        result = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        throw authError;
      }
    }

    const firebaseUser = result.user;

    // Check if user profile exists in Firestore
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("email", "==", email));
    const querySnapshot = await getDocs(q);

    let userData;
    let userDocId;

    if (querySnapshot.empty) {
      // Create user profile if it doesn't exist
      userDocId = firebaseUser.uid;
      userData = {
        email: email,
        name: email === "admin@demo.com" ? "Admin User" : "User",
        role: role,
        activeSessionId: null,
        lastLogin: null,
        createdAt: new Date(),
      };

      await setDoc(doc(db, "users", userDocId), userData);
    } else {
      userData = querySnapshot.docs[0].data();
      userDocId = querySnapshot.docs[0].id;

      // Verify role matches
      if (userData.role !== role) {
        throw new Error("Invalid role selected");
      }
    }

    // Generate new session ID
    const sessionId = randomUUID();

    // Set new session in Firestore
    await updateDoc(doc(db, "users", userDocId), {
      activeSessionId: sessionId,
      lastLogin: new Date().toISOString(),
      lastLoginDevice: 'React Native App',
    });

    // Create the AuthUser object
    const authUser = {
      uid: firebaseUser.uid,
      email: userData.email,
      name: userData.name,
      role: userData.role,
      activeSessionId: sessionId,
    };

    // Store the "Token" in AsyncStorage for instant recovery on restart
    await AsyncStorage.setItem("sessionId", sessionId);
    await AsyncStorage.setItem("userDocId", userDocId);
    await AsyncStorage.setItem("authUser", JSON.stringify(authUser));

    // Start monitoring this user's session in the background
    startSessionMonitoring(userDocId, sessionId, () => {});

    return authUser;
  } catch (error) {
    throw new Error(error.message || "Login failed");
  } finally {
    // Keep the flag true for a bit longer to allow AsyncStorage and listeners to settle
    setTimeout(() => {
      isManualSignInInProgress = false;
    }, 3000);
  }
}

function startSessionMonitoring(
  userDocId,
  currentSessionId,
  callback
) {
  if (sessionMonitorUnsubscribe) {
    sessionMonitorUnsubscribe();
  }

  sessionMonitorUnsubscribe = onSnapshot(
    doc(db, "users", userDocId),
    (doc) => {
      if (doc.exists()) {
        const userData = doc.data();
        if (userData.activeSessionId !== currentSessionId) {
          console.log("Session invalidated - logging out");
          if (sessionMonitorUnsubscribe) {
            sessionMonitorUnsubscribe();
            sessionMonitorUnsubscribe = null;
          }
          callback(null);
          handleSessionInvalidation();
        }
      }
    },
    (error) => {
      console.error("Session monitoring error:", error);
    }
  );
}

async function handleSessionInvalidation() {
  await AsyncStorage.removeItem("sessionId");
  await AsyncStorage.removeItem("userDocId");
  await AsyncStorage.removeItem("authUser");

  try {
    await firebaseSignOut(auth);
  } catch (error) {}

  if (store) {
    store.dispatch(setUser(null));
  }

  Alert.alert(
    "Session Terminated",
    "Your session has been terminated because you logged in from another device."
  );

  globalReset('Splash');
}

export async function signOut() {
  try {
    const sessionId = await AsyncStorage.getItem("sessionId");
    const userDocId = await AsyncStorage.getItem("userDocId");

    if (sessionMonitorUnsubscribe) {
      sessionMonitorUnsubscribe();
      sessionMonitorUnsubscribe = null;
    }

    if (userDocId && sessionId) {
      await updateDoc(doc(db, "users", userDocId), {
        activeSessionId: null,
      });
    }

    await AsyncStorage.removeItem("sessionId");
    await AsyncStorage.removeItem("userDocId");
    await AsyncStorage.removeItem("authUser");

    await firebaseSignOut(auth);
  } catch (error) {
    console.error("Sign out error:", error);
  }
}

/**
 * Listens for auth state changes while prioritizing local storage for speed
 */
export function onAuthChange(callback) {
  let isInitializing = true;

  // Immediately check AsyncStorage and fire callback if we have a stored user.
  // This is what prevents the "login screen flash" on app start.
  getStoredUser().then(storedUser => {
    if (storedUser && isInitializing) {
      console.log("Instantly restored user from storage:", storedUser.name);
      callback(storedUser);
      // We don't set isInitializing to false yet; we still want Firebase to confirm.
    }
  });

  return onAuthStateChanged(auth, async (firebaseUser) => {
    // If we are performing a manual sign-in, let the manual process handle storage and state.
    // This prevents the listener from seeing a 'partial' state and logging the user out.
    if (isManualSignInInProgress) {
      console.log("Auth listener: Manual sign-in in progress, skipping auto-check");
      return;
    }

    try {
      if (firebaseUser) {
        let sessionId = await AsyncStorage.getItem("sessionId");
        let userDocId = await AsyncStorage.getItem("userDocId");

        // If we have a Firebase user but no local session data, try to recover
        if (!sessionId || !userDocId) {
          const recoveredDocId = firebaseUser.uid;
          const userDoc = await getDoc(doc(db, "users", recoveredDocId));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.activeSessionId) {
              const authUser = {
                uid: firebaseUser.uid,
                email: userData.email,
                name: userData.name,
                role: userData.role,
                activeSessionId: userData.activeSessionId,
              };
              await AsyncStorage.setItem("sessionId", userData.activeSessionId);
              await AsyncStorage.setItem("userDocId", recoveredDocId);
              await AsyncStorage.setItem("authUser", JSON.stringify(authUser));
              callback(authUser);
              startSessionMonitoring(recoveredDocId, userData.activeSessionId, callback);
              isInitializing = false;
              return;
            }
          }
          
          // No recovery possible
          callback(null);
          await signOut();
          isInitializing = false;
          return;
        }

        // Standard verification
        try {
          const userDoc = await getDoc(doc(db, "users", userDocId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Critical check: Does the session ID match Firestore?
            if (userData.activeSessionId !== sessionId) {
              console.warn("Session ID mismatch - another device likely logged in");
              callback(null);
              await signOut();
              isInitializing = false;
              return;
            }

            const authUser = {
              uid: firebaseUser.uid,
              email: userData.email,
              name: userData.name,
              role: userData.role,
              activeSessionId: userData.activeSessionId,
            };

            if (!sessionMonitorUnsubscribe) {
              startSessionMonitoring(userDocId, sessionId, callback);
            }

            callback(authUser);
          } else {
            // Document doesn't exist? This is weird but shouldn't immediately force logout
            // unless we are sure. Let's be conservative.
            console.log("User document not found in Firestore during verification");
          }
        } catch (docError) {
          console.error("Error fetching user doc during auth change:", docError);
          // ON NETWORK ERROR: Keep existing session from storage if we have one
          const storedUser = await getStoredUser();
          if (storedUser) {
            callback(storedUser);
          }
        }
        
        isInitializing = false;
      } else {
        if (sessionMonitorUnsubscribe) {
          sessionMonitorUnsubscribe();
          sessionMonitorUnsubscribe = null;
        }
        
        // Final fallback: If we really have no Firebase user, then and only then call null
        callback(null);
        isInitializing = false;
      }
    } catch (error) {
      console.error("Auth state change error:", error);
      // On general error, don't force logout unless we are sure
      isInitializing = false;
    }
  });
}
