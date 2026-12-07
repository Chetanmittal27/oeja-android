import React from "react";
import { StyleSheet, View } from "react-native";
import { ui } from "@/theme/ui";
import { Card } from "@/components/ui";

/** Grey placeholder blocks shown while a list or detail is loading (no animation: nothing here pretends to be progress). */
export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <Card style={styles.card}>
      <View style={[styles.bar, { width: "55%", height: 18 }]} />
      {Array.from({ length: lines }, (_, i) => <View key={i} style={[styles.bar, { width: i % 2 ? "70%" : "85%" }]} />)}
      <View style={[styles.bar, { height: 44, borderRadius: 14, marginTop: 4 }]} />
    </Card>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return <View accessibilityLabel="Loading">{Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}</View>;
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginTop: 12 },
  bar: { height: 12, borderRadius: 6, backgroundColor: ui.grey }
});
