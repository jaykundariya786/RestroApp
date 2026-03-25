import { View, Text, StyleSheet, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Calendar, AlertOctagon, PhoneCall } from "lucide-react-native";
import { useFirebaseService } from "../contexts/FirebaseServiceContext";
import { Theme, Colors } from "../theme";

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
                <AlertOctagon
                  size={56}
                  color={Colors.error}
                  strokeWidth={1.5}
                />
              </View>
            </View>

            <Text style={styles.title}>Service Expired</Text>

            <View style={styles.dateChip}>
              <Calendar size={16} color={Colors.error} />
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
                    <PhoneCall size={18} color={Colors.info} />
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
                    <PhoneCall size={18} color={Colors.info} />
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
    backgroundColor: Colors.background,
  },
  topBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "55%",
    backgroundColor: Colors.primary,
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
    color: Colors.text.white,
    fontSize: Theme.typography.fontSizes.lg,
    fontWeight: Theme.typography.fontWeights.extrabold,
    letterSpacing: 1,
  },
  contentWrapper: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  cardContainer: {
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xxl,
    padding: 24,
    paddingTop: 32,
    alignItems: "center",
    ...Theme.shadows.lg,
  },
  iconWrapper: {
    marginTop: -72,
    marginBottom: 20,
    backgroundColor: Colors.surface,
    padding: 8,
    borderRadius: 60,
    ...Theme.shadows.sm,
  },
  iconInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: `${Colors.error}1A`,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: Theme.typography.fontSizes.h2,
    fontWeight: Theme.typography.fontWeights.black,
    color: Colors.primary,
    marginBottom: 16,
    textAlign: "center",
  },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: `${Colors.error}1A`,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Theme.borderRadius.full,
    gap: 8,
    marginBottom: 24,
  },
  dateText: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.error,
  },
  message: {
    fontSize: Theme.typography.fontSizes.sm,
    color: Colors.text.secondary,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    width: "100%",
    marginVertical: 24,
  },
  supportSection: {
    width: "100%",
  },
  supportHeading: {
    fontSize: Theme.typography.fontSizes.base,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
    marginBottom: 4,
  },
  supportSub: {
    fontSize: Theme.typography.fontSizes.xs,
    color: Colors.text.muted,
    marginBottom: 20,
    fontWeight: Theme.typography.fontWeights.medium,
  },
  contactsWrapper: {
    gap: 12,
  },
  contactItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.surfaceAlt,
    padding: 12,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  contactAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${Colors.info}1A`,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  contactInitials: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.info,
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: Theme.typography.fontSizes.sm,
    fontWeight: Theme.typography.fontWeights.extrabold,
    color: Colors.primary,
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: Theme.typography.fontSizes.xs,
    fontWeight: Theme.typography.fontWeights.bold,
    color: Colors.info,
  },
  actionBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: `${Colors.info}1A`,
    alignItems: "center",
    justifyContent: "center",
  },
});
