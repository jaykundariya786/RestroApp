import {
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
  getDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import { Alert } from "react-native";

export class SessionManager {
  static sessionId = null;
  static unsubscribe = null;

  static async createSession(userId) {
    // Check if user already has an active session
    const existingSession = await this.getActiveSession(userId);
    if (existingSession) {
      throw new Error("User already has an active session on another device");
    }

    this.sessionId = crypto.randomUUID();

    try {
      await setDoc(doc(db, "activeSessions", userId), {
        sessionId: this.sessionId,
        createdAt: serverTimestamp(),
        lastActivity: serverTimestamp(),
        deviceInfo: "React Native App",
        ipAddress: await this.getClientIP(),
        browserInfo: {
          platform: "React Native",
          language: "en-US",
          userAgent: "React Native App",
        },
      });

      // Start monitoring this session
      this.monitorSession(userId, () => {
        // Session was revoked from another device
        this.handleSessionRevoked();
      });

      // Update last activity every 30 seconds
      this.startHeartbeat(userId);

      return this.sessionId;
    } catch (error) {
      console.error("Failed to create session:", error);
      throw error;
    }
  }

  static async getActiveSession(userId) {
    try {
      const sessionDoc = await getDoc(doc(db, "activeSessions", userId));
      return sessionDoc.exists() ? sessionDoc.data() : null;
    } catch (error) {
      console.error("Failed to get active session:", error);
      return null;
    }
  }

  static async validateSession(userId) {
    try {
      const activeSession = await this.getActiveSession(userId);
      if (!activeSession) return false;

      // Check if current session matches stored session
      return activeSession.sessionId === this.sessionId;
    } catch (error) {
      console.error("Session validation failed:", error);
      return false;
    }
  }

  static async endSession(userId) {
    try {
      await deleteDoc(doc(db, "activeSessions", userId));
      this.sessionId = null;

      if (this.unsubscribe) {
        this.unsubscribe();
        this.unsubscribe = null;
      }

      this.stopHeartbeat();
    } catch (error) {
      console.error("Failed to end session:", error);
    }
  }

  static monitorSession(userId, onSessionRevoked) {
    this.unsubscribe = onSnapshot(
      doc(db, "activeSessions", userId),
      (doc) => {
        if (!doc.exists()) {
          // Session was deleted
          onSessionRevoked();
        } else {
          const data = doc.data();
          if (data.sessionId !== this.sessionId) {
            // Different session ID - current session was overridden
            onSessionRevoked();
          }
        }
      },
      (error) => {
        console.error("Session monitoring error:", error);
      }
    );
  }

  static heartbeatInterval = null;

  static startHeartbeat(userId) {
    this.heartbeatInterval = setInterval(async () => {
      try {
        await updateDoc(doc(db, "activeSessions", userId), {
          lastActivity: serverTimestamp(),
        });
      } catch (error) {
        console.error("Heartbeat failed:", error);
      }
    }, 30000); // Update every 30 seconds
  }

  static stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  static handleSessionRevoked() {
    Alert.alert(
      "Session Terminated",
      "Your session has been terminated because you logged in from another device."
    );
    // Force logout and redirect handled by UI state
  }

  static async getClientIP() {
    try {
      const response = await fetch("https://api.ipify.org?format=json");
      const data = await response.json();
      return data.ip;
    } catch {
      return "unknown";
    }
  }

  // Cleanup on page unload
  static setupPageUnloadHandler(userId) {
    // Not applicable in React Native (Use AppState if required)
  }
}
