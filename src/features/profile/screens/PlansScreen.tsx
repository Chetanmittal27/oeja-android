import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Card, PageHeader, Pill, PrimaryButton, Screen } from "@/components/ui";
import { colors } from "@/theme/colors";

type Billing = "monthly" | "yearly";
type PlanId = "free" | "family" | "plus";

const plans: { id: PlanId; name: string; price: number; lines: string[]; popular?: boolean }[] = [
  { id: "free", name: "Free", price: 0, lines: ["Vault 500 MB · Pay per use · 1 family member"] },
  {
    id: "family",
    name: "Family",
    price: 199,
    popular: true,
    lines: ["4 members · Vault 10 GB", "2 doctor calls / month", "₹50 off every scan · ₹30 off Rekha"]
  },
  {
    id: "plus",
    name: "Family Plus",
    price: 499,
    lines: ["6 members · Vault 50 GB", "Unlimited doctor calls", "1 free Rekha half-day / month"]
  }
];

export function PlansScreen() {
  const [billing, setBilling] = useState<Billing>("monthly");
  const [selected, setSelected] = useState<PlanId>("family");
  const plan = plans.find((p) => p.id === selected)!;
  const priceOf = (p: number) => (billing === "yearly" ? Math.round(p * 0.8) : p);

  return (
    <Screen
      footer={
        <PrimaryButton
          label={plan.price === 0 ? `Continue with ${plan.name}` : `Continue with ${plan.name} · ₹${priceOf(plan.price)}`}
          onPress={() => Alert.alert("Plans", "Payments are not connected in this prototype.")}
          height={54}
        />
      }
    >
      <PageHeader title="Oeja plans" />

      <View style={styles.segment}>
        {(["monthly", "yearly"] as Billing[]).map((b) => {
          const on = billing === b;
          return (
            <Pressable key={b} onPress={() => setBilling(b)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="button">
              <Text style={[styles.segText, on && styles.segTextOn]}>{b === "monthly" ? "Monthly" : "Yearly · save 20%"}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 12, marginTop: 14 }}>
        {plans.map((p) => {
          const on = p.id === selected;
          return (
            <Pressable key={p.id} onPress={() => setSelected(p.id)} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <Card style={[styles.plan, on && styles.planOn]}>
                {p.popular ? <Pill label="MOST POPULAR" bg={colors.yellow} color="#2B2100" style={styles.popular} size={11.5} /> : null}
                <View style={styles.radio}>
                  <View style={[styles.radioRing, on && styles.radioRingOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{p.name}</Text>
                    <Text style={styles.price}>
                      ₹{priceOf(p.price)}
                      {p.price > 0 ? <Text style={styles.per}>/mo</Text> : null}
                    </Text>
                  </View>
                  <View style={{ marginTop: 14, gap: 3 }}>
                    {p.lines.map((l) => (
                      <Text key={l} style={styles.line}>{l}</Text>
                    ))}
                  </View>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.foot}>Prices are placeholders for the prototype. Cancel anytime.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: "row", backgroundColor: "#E7ECF5", borderRadius: 14, padding: 4 },
  segItem: { flex: 1, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.surface, shadowColor: "#0F2257", shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontSize: 14, fontWeight: "600", color: colors.muted },
  segTextOn: { color: colors.text, fontWeight: "700" },
  plan: { flexDirection: "row", padding: 16, gap: 12 },
  planOn: { borderWidth: 1.5, borderColor: colors.primary },
  popular: { position: "absolute", top: -14, right: 12 },
  radio: { paddingTop: 1 },
  radioRing: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#CBD3E2", alignItems: "center", justifyContent: "center" },
  radioRingOn: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },
  nameRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 19, fontWeight: "800", color: colors.text },
  price: { fontSize: 17, fontWeight: "800", color: colors.text },
  per: { fontSize: 13, fontWeight: "600", color: colors.muted },
  line: { fontSize: 13.5, lineHeight: 19, color: colors.muted },
  foot: { textAlign: "center", fontSize: 12.5, color: colors.muted, marginTop: 18, paddingHorizontal: 10 }
});
