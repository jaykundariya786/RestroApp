import React from "react";
import { View, Text, StyleSheet, Platform, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Calendar,
  AlertOctagon,
  PhoneCall,
  ShieldAlert,
} from "lucide-react-native";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";

const { width } = Dimensions.get("window");
const NAVY = "#011739";

export const ServiceExpiredScreen = () => {
  const { firebaseServiceStatus } = useFirebaseService();
  const endDate = firebaseServiceStatus.endDate;

  const formattedEndDate = endDate
    ? new Date(endDate).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "the end of your subscription";

  return (
    <View style={styles.mainContainer}>
      <View style={styles.topBackground} />

      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.contentWrapper}>
          <View style={styles.cardContainer}>
            <View style={styles.iconWrapper}>
              <View style={styles.iconInner}>
                <AlertOctagon size={56} color="#E11D48" strokeWidth={1.5} />
              </View>
            </View>

            <Text style={styles.title}>Service Expired</Text>

            <View style={styles.dateChip}>
              <Calendar size={16} color="#BE123C" />
              <Text style={styles.dateText}>Expired on {formattedEndDate}</Text>
            </View>

            <Text style={styles.message}>
              Your Restaurant Management Service subscription has run out. Data
              syncing is paused and access is temporarily restricted.
            </Text>

            <View style={styles.divider} />

            <View style={styles.supportSection}>
              <Text style={styles.supportHeading}>How to restore access?</Text>
              <Text style={styles.supportSub}>
                To restore full access to your restaurant management system, you
                need to extend your Service subscription.
              </Text>

              <View style={styles.contactsWrapper}>
                <View style={styles.contactItem}>
                  <View style={styles.contactAvatar}>
                    <Text style={styles.contactInitials}>JK</Text>
                  </View>
                  <View style={styles.contactDetails}>
                    <Text style={styles.contactName}>Jay Kundariya</Text>
                    <Text style={styles.contactPhone}>+91 79842 23426</Text>
                  </View>
                  <View style={styles.actionBox}>
                    <PhoneCall size={18} color="#0284C7" />
                  </View>
                </View>

                <View style={styles.contactItem}>
                  <View style={styles.contactAvatar}>
                    <Text style={styles.contactInitials}>JG</Text>
                  </View>
                  <View style={styles.contactDetails}>
                    <Text style={styles.contactName}>Jigar Ghodasara</Text>
                    <Text style={styles.contactPhone}>+91 63559 62307</Text>
                  </View>
                  <View style={styles.actionBox}>
                    <PhoneCall size={18} color="#0284C7" />
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "#F1F5F9",
  },
  topBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "55%",
    backgroundColor: NAVY,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: Platform.OS === "ios" ? 10 : 30,
    marginBottom: 20,
  },
  headerText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1,
  },
  contentWrapper: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  cardContainer: {
    backgroundColor: "#fff",
    borderRadius: 32,
    padding: 24,
    paddingTop: 32,
    alignItems: "center",
    shadowColor: NAVY,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.25,
    shadowRadius: 35,
    elevation: 15,
  },
  iconWrapper: {
    marginTop: -72,
    marginBottom: 20,
    backgroundColor: "#fff",
    padding: 8,
    borderRadius: 60,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 8,
  },
  iconInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: "#FFE4E6",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: NAVY,
    marginBottom: 16,
    textAlign: "center",
  },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFE4E6",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    marginBottom: 24,
  },
  dateText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#BE123C",
  },
  message: {
    fontSize: 15,
    color: "#475569",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  divider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    width: "100%",
    marginVertical: 24,
  },
  supportSection: {
    width: "100%",
  },
  supportHeading: {
    fontSize: 18,
    fontWeight: "800",
    color: NAVY,
    marginBottom: 4,
  },
  supportSub: {
    fontSize: 13,
    color: "#64748B",
    marginBottom: 20,
    fontWeight: "500",
  },
  contactsWrapper: {
    gap: 12,
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  contactInitials: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0369A1",
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 15,
    fontWeight: "800",
    color: NAVY,
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0284C7",
  },
  actionBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
  },
});
