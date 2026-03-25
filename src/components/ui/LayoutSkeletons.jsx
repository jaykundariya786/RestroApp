import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import { Skeleton } from "./Skeleton";
import { Theme, Colors } from "../../theme";

export const ListSkeleton = ({ count = 5 }) => {
  return (
    <View style={styles.listContainer}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.listItem}>
          <Skeleton width={48} height={48} borderRadius={Theme.borderRadius.md} />
          <View style={styles.listCol}>
            <Skeleton width="60%" height={16} />
            <Skeleton width="40%" height={14} style={{ marginTop: 8 }} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const GridSkeleton = ({ count = 6 }) => {
  return (
    <View style={styles.gridContainer}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.gridItem}>
          <View style={styles.gridHeader}>
            <Skeleton width="50%" height={24} />
            <Skeleton width="30%" height={20} />
          </View>
          <View style={styles.gridBody}>
            <Skeleton width="100%" height={16} />
            <Skeleton width="80%" height={16} style={{ marginTop: 8 }} />
            <Skeleton width="90%" height={16} style={{ marginTop: 8 }} />
          </View>
          <View style={styles.gridFooter}>
            <Skeleton width="100%" height={40} borderRadius={Theme.borderRadius.md} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const StatsSkeleton = () => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.statsScroll}
      contentContainerStyle={styles.statsContainer}
    >
      {Array.from({ length: 4 }).map((_, i) => (
        <View key={i} style={styles.statCard}>
          <Skeleton width={40} height={40} borderRadius={Theme.borderRadius.md} />
          <View style={{ marginTop: 16 }}>
            <Skeleton width="50%" height={14} />
            <Skeleton width="70%" height={28} style={{ marginTop: 8 }} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  listContainer: {
    padding: 16,
    gap: 12,
  },
  listItem: {
    flexDirection: "row",
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: Theme.borderRadius.xl,
    alignItems: "center",
    gap: 16,
    ...Theme.shadows.xs,
  },
  listCol: {
    flex: 1,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 12,
    gap: 16,
  },
  gridItem: {
    width: "47%",
    backgroundColor: Colors.surface,
    borderRadius: Theme.borderRadius.xl,
    padding: 16,
    ...Theme.shadows.xs,
  },
  gridHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  gridBody: {
    marginBottom: 20,
  },
  gridFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 16,
  },
  statsScroll: {
    flexGrow: 0,
    marginBottom: 16,
  },
  statsContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    width: 140,
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: Theme.borderRadius.xl,
    ...Theme.shadows.xs,
  },
});
