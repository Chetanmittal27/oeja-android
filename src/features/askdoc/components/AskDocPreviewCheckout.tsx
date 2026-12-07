import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { demoPaymentMethods, demoRazorpay, type DemoPayment, type DemoPaymentMethod } from "@/features/care/services/demoRazorpay";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { ReceiptDownloadButton } from "@/components/ui/ReceiptDownloadButton";
import { colors } from "@/theme/colors";
import type { AskDocDoctor } from "../services/askDocService";
import { AskDocProgress } from "./AskDocProgress";
import { saveAskDocDemoReceipt } from "../services/askDocReceipt";

export function AskDocPreviewCheckout({ doctor, patient, steps, onBack, onDone }: { doctor: AskDocDoctor; patient: string; steps: string[]; onBack: () => void; onDone: () => void }) {
  const [method, setMethod] = useState<DemoPaymentMethod | null>(null);
  const [payment, setPayment] = useState<DemoPayment>();
  const fee = doctor.fee;
  const amount = fee === null ? "" : `₹${fee.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

  if (payment) {
    return (
      <Screen key="preview-video">
        <PageHeader title="AskDoc" onBack={onDone} />
        <CareFlowBanner title="Demo payment complete" subtitle={doctor.name} icon="check-circle-outline" />
        <Card style={styles.card}>
          <SectionLabel>Payment summary</SectionLabel>
          <Text style={styles.copy}>Demo consultation fee {amount}</Text>
          <Text style={styles.title} accessibilityRole="alert">Actual amount charged ₹0</Text>
          <ReceiptDownloadButton primary save={() => saveAskDocDemoReceipt(doctor, patient, payment)} />
        </Card>
        <Card style={[styles.card, styles.videoCard]}>
          <View style={styles.iconTile}><MaterialCommunityIcons name="video-outline" size={28} color={colors.teal} /></View>
          <Text style={styles.videoTitle}>Video consultations coming soon</Text>
          <Text style={styles.copy}>The demo is complete. Live video will be available in a future update.</Text>
        </Card>
        <PrimaryButton label="Done" variant="outline" onPress={onDone} />
      </Screen>
    );
  }

  const canPay = method !== null && fee !== null && fee > 0;
  return (
    <Screen key="preview-payment">
      <PageHeader title="AskDoc" onBack={onBack} />
      <CareFlowBanner title="Demo checkout" icon="credit-card-outline">
        <AskDocProgress steps={steps} current={steps.length - 1} inverse />
      </CareFlowBanner>
      <Card style={[styles.card, styles.summary]}>
        <Text style={styles.summaryLabel}>Consultation fee</Text>
        <Text style={styles.amount}>{amount}</Text>
        <Text style={styles.titleOnDark}>{doctor.name}</Text>
        {!!doctor.specialty && <Text style={styles.summaryLabel}>{doctor.specialty}</Text>}
      </Card>
      <Card style={styles.card}>
        <SectionLabel>Razorpay demo</SectionLabel>
        <Text style={styles.copy}>Try one of the payment methods below. No money will be charged and no payment details are needed.</Text>
        {demoPaymentMethods("Online").map((option) => (
          <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: method === option.id }}
            onPress={() => setMethod(option.id)} style={[styles.method, method === option.id && styles.selected]}>
            <MaterialCommunityIcons name={option.icon} size={22} color={colors.primary} />
            <Text style={styles.methodLabel}>{option.label}</Text>
            <MaterialCommunityIcons name={method === option.id ? "radiobox-marked" : "radiobox-blank"} size={22} color={colors.primary} />
          </Pressable>
        ))}
      </Card>
      <PrimaryButton label="Simulate payment" icon="lock-outline" style={!canPay && styles.disabled}
        onPress={canPay ? () => setPayment(demoRazorpay.pay(fee, "Online", method)) : undefined} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 17, marginBottom: 14, gap: 9 },
  summary: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark, gap: 5 },
  summaryLabel: { color: colors.primaryLight, fontSize: 14 },
  amount: { color: colors.white, fontSize: 34, fontWeight: "800" },
  titleOnDark: { color: colors.white, fontSize: 17, fontWeight: "700" },
  title: { color: colors.text, fontSize: 18, fontWeight: "800" },
  copy: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  method: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  selected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  methodLabel: { flex: 1, color: colors.text, fontWeight: "700" },
  disabled: { opacity: 0.55 },
  videoCard: { alignItems: "flex-start", paddingVertical: 22 },
  iconTile: { backgroundColor: colors.tealLight, alignItems: "center", justifyContent: "center", width: 52, height: 52, borderRadius: 14 },
  videoTitle: { color: colors.primaryDark, fontSize: 24, lineHeight: 30, fontWeight: "800" },
});
