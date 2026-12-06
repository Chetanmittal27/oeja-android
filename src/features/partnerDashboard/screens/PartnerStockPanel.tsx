import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, portalStyles } from "@/components/portal/PortalUi";
import { usePartnerOpsStore } from "@/features/partnerDashboard/store/partnerOpsStore";
import { colors } from "@/theme/colors";

/** Pharmacy / chemist inventory: current quantity per medicine with quick +/- adjustment and low-stock flags. */
export function PartnerStockPanel() {
  const stock = usePartnerOpsStore((s) => s.stock);
  const adjust = usePartnerOpsStore((s) => s.adjustStock);
  const low = stock.filter((i) => i.qty < i.min).length;

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="package-variant-closed" title="Stock" subtitle="Keep quantities current so patients only order what you have." />
      <InfoBanner icon={low ? "alert-outline" : "check-circle-outline"}>{low ? `${low} item${low === 1 ? "" : "s"} below the reorder level.` : "All items are above the reorder level."}</InfoBanner>
      {stock.map((i) => {
        const isLow = i.qty < i.min;
        return (
          <GlassCard key={i.id}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{i.name}</Text>
                <Text style={styles.sub}>Reorder below {i.min}</Text>
              </View>
              {isLow ? <Text style={styles.low}>LOW</Text> : null}
              <View style={styles.stepper}>
                <Pressable onPress={() => adjust(i.id, -10)} accessibilityRole="button" accessibilityLabel={`Remove 10 ${i.name}`} style={styles.stepBtn}>
                  <MaterialCommunityIcons name="minus" size={18} color={colors.adminBlue} />
                </Pressable>
                <Text style={[styles.qty, isLow && { color: colors.danger }]} accessibilityLabel={`${i.qty} in stock`}>{i.qty}</Text>
                <Pressable onPress={() => adjust(i.id, 10)} accessibilityRole="button" accessibilityLabel={`Add 10 ${i.name}`} style={styles.stepBtn}>
                  <MaterialCommunityIcons name="plus" size={18} color={colors.adminBlue} />
                </Pressable>
              </View>
            </View>
          </GlassCard>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 15, fontWeight: "800", color: colors.adminNavy },
  sub: { fontSize: 12.5, color: colors.adminTextSoft, marginTop: 2 },
  low: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.8, color: colors.danger, backgroundColor: colors.dangerLight, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine, alignItems: "center", justifyContent: "center" },
  qty: { minWidth: 36, textAlign: "center", fontSize: 16, fontWeight: "800", color: colors.adminNavy }
});
