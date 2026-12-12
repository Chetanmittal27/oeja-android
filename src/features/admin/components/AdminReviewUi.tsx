import React from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { AdminDocument } from "@/features/admin/services/adminService";
import { PortalHeader, PortalTabBar, portalStyles, serif, type AdminTab } from "@/features/admin/components/AdminPortalUi";
import { colors } from "@/theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
type Tone = "blue" | "teal" | "navy";

const TONES: Record<Tone, { bg: string; fg: string }> = {
  blue: { bg: colors.adminBlueSoft, fg: colors.adminBlue },
  teal: { bg: colors.adminTealSoft, fg: colors.adminTeal },
  navy: { bg: colors.adminNavy, fg: colors.white }
};

const EMPTY = "Not provided";
const MAX_NOTE = 500;

/** Short, non-secret reference for the record, e.g. "#3F9A1C" from the database id. */
export const referenceOf = (id: string) => `#${id.slice(-6).toUpperCase()}`;

/** Review page frame from the Stitch "Verification Details" screen: header, back link, title, pills, cards, tab bar. */
export function ReviewScreen({ initials, tab, title, accent, icon, reference, status = "PENDING REVIEW", onBack, onTab, children }: React.PropsWithChildren<{
  initials: string; tab: AdminTab; title: string; accent: string; icon: IconName; reference: string; status?: string; onBack: () => void; onTab: (t: AdminTab) => void;
}>) {
  return (
    <View style={portalStyles.screen}>
      <PortalHeader initials={initials} onBack={onBack} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={portalStyles.scroll} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 10 }}>
            <View style={styles.titleRow}>
              <Text style={styles.title}>{title} <Text style={styles.titleAccent}>{accent}</Text></Text>
              <View style={styles.titleIcon}><MaterialCommunityIcons name={icon} size={24} color={colors.adminTeal} /></View>
            </View>
            <View style={styles.pills}>
              <View style={styles.refPill}>
                <MaterialCommunityIcons name="pound" size={13} color={colors.adminBlue} />
                <Text style={styles.refText}>{reference.replace(/^#/, "")}</Text>
              </View>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>{status}</Text>
              </View>
            </View>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      <PortalTabBar tab={tab} onChange={onTab} />
    </View>
  );
}

export function InfoCard({ icon, title, tone = "blue", children }: React.PropsWithChildren<{ icon: IconName; title: string; tone?: Tone }>) {
  const t = TONES[tone];
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={[styles.cardIcon, { backgroundColor: t.bg }]}><MaterialCommunityIcons name={icon} size={18} color={t.fg} /></View>
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

/** Two-column field grid; `wide` fields take a full row. */
export function InfoGrid({ children }: React.PropsWithChildren) {
  return <View style={styles.grid}>{children}</View>;
}

export function InfoField({ label, value, wide, strong, accent, icon, pill }: {
  label: string; value?: string | number | null; wide?: boolean; strong?: boolean; accent?: boolean; icon?: IconName; pill?: boolean;
}) {
  const missing = value === undefined || value === null || value === "";
  const text = missing ? EMPTY : String(value);
  return (
    <View style={[styles.field, wide && styles.fieldWide]}>
      <Text style={styles.label}>{label}</Text>
      {pill && !missing ? (
        <View style={styles.valuePill}><Text style={styles.valuePillText}>{text}</Text></View>
      ) : (
        <View style={styles.valueRow}>
          {icon ? <MaterialCommunityIcons name={icon} size={14} color={colors.adminOutline} /> : null}
          <Text style={[styles.value, strong && styles.valueStrong, accent && styles.valueAccent, missing && styles.valueMissing]} selectable>{text}</Text>
        </View>
      )}
    </View>
  );
}

export function SubHeading({ children }: React.PropsWithChildren) {
  return <Text style={styles.subHeading}>{children}</Text>;
}

export function NumberedItem({ n, title, detail }: { n: number; title: string; detail?: string }) {
  return (
    <View style={styles.tintRow}>
      <View style={styles.number}><Text style={styles.numberText}>{n}</Text></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.itemTitle} numberOfLines={1}>{title}</Text>
        {detail ? <Text style={styles.itemDetail} numberOfLines={1}>{detail}</Text> : null}
      </View>
    </View>
  );
}

export function NoteRow({ icon, label, text }: { icon: IconName; label: string; text: string }) {
  return (
    <View style={styles.tintRow}>
      <MaterialCommunityIcons name={icon} size={16} color={colors.adminBlue} />
      <Text style={styles.itemDetail}><Text style={styles.noteLabel}>{label}: </Text>{text}</Text>
    </View>
  );
}

export function EmptyLine({ text }: { text: string }) {
  return <Text style={[styles.value, styles.valueMissing]}>{text}</Text>;
}

/** Opens a submitted document in the browser. Only https links reach here (see adminService). */
export function DocumentItem({ doc }: { doc: AdminDocument }) {
  const open = () => Linking.openURL(doc.url).catch(() => Alert.alert("Couldn't open", "This document could not be opened on this device."));
  return (
    <View style={styles.doc}>
      <View style={styles.docTop}>
        <MaterialCommunityIcons name="file-document-outline" size={20} color={colors.adminBlue} />
        <Text style={styles.docLabel}>{doc.label}</Text>
      </View>
      <Pressable onPress={open} accessibilityRole="link" accessibilityLabel={`View ${doc.label}`} style={({ pressed }) => [styles.docBtn, pressed && { opacity: 0.8 }]}>
        <MaterialCommunityIcons name="eye-outline" size={14} color={colors.adminBlue} />
        <Text style={styles.docBtnText}>View Document</Text>
      </Pressable>
    </View>
  );
}

interface NoteBox { value: string; onChange: (v: string) => void; placeholder: string }

/** Decision card: optional approval notes, approve button, OR divider, optional rejection reason, reject button. */
export function DecisionCard({ approveLabel, rejectLabel, busy, notes, reason, onApprove, onReject }: {
  approveLabel: string; rejectLabel: string; busy: "approve" | "reject" | null; notes?: NoteBox; reason?: NoteBox; onApprove: () => void; onReject: () => void;
}) {
  const idle = busy === null;
  const rejectBlocked = reason ? !reason.value.trim() : false;
  return (
    <View style={[styles.card, styles.decisionCard]}>
      <View style={[styles.cardHead, { borderBottomWidth: 0, paddingBottom: 0, marginBottom: 0 }]}>
        <View style={[styles.cardIcon, { backgroundColor: colors.adminNavy }]}><MaterialCommunityIcons name="shield-check-outline" size={18} color={colors.white} /></View>
        <Text style={styles.cardTitle}>Verification Decision</Text>
      </View>
      <Text style={styles.decisionNote}>Your decision is recorded on the server against your admin account.</Text>

      {notes ? (
        <>
          <Text style={styles.inputLabel}>APPROVAL NOTES (OPTIONAL)</Text>
          <TextInput style={styles.input} value={notes.value} onChangeText={notes.onChange} placeholder={notes.placeholder} placeholderTextColor={colors.adminOutline} multiline editable={idle} maxLength={MAX_NOTE} />
        </>
      ) : null}
      <ActionButton label={approveLabel} icon="account-check-outline" color={colors.adminTeal} busy={busy === "approve"} disabled={!idle} onPress={onApprove} />

      <View style={styles.or}>
        <View style={styles.orLine} /><Text style={styles.orText}>OR</Text><View style={styles.orLine} />
      </View>

      {reason ? (
        <>
          <View style={styles.reasonHead}>
            <Text style={[styles.inputLabel, { color: colors.danger }]}>REJECTION REASON</Text>
            <Text style={styles.reasonHint}>(required to reject)</Text>
          </View>
          <TextInput style={[styles.input, styles.inputDanger]} value={reason.value} onChangeText={reason.onChange} placeholder={reason.placeholder} placeholderTextColor={colors.adminOutline} multiline editable={idle} maxLength={MAX_NOTE} />
        </>
      ) : null}
      <ActionButton label={rejectLabel} icon="account-off-outline" color={colors.danger} busy={busy === "reject"} disabled={!idle || rejectBlocked} onPress={onReject} />
    </View>
  );
}

export function ActionButton({ label, icon, color, busy = false, disabled = false, onPress }: { label: string; icon: IconName; color: string; busy?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled }}
      style={({ pressed }) => [styles.action, { backgroundColor: color }, disabled && !busy && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
    >
      {busy ? <ActivityIndicator color={colors.white} /> : (
        <>
          <MaterialCommunityIcons name={icon} size={18} color={colors.white} />
          <Text style={styles.actionText}>{label.toUpperCase()}</Text>
        </>
      )}
    </Pressable>
  );
}

const shadow = { shadowColor: colors.adminNavy, shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

const styles = StyleSheet.create({
  back: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  backText: { fontSize: 12, fontWeight: "800", letterSpacing: 0.9, color: colors.adminBlue },
  titleRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
  title: { flex: 1, fontFamily: serif, fontSize: 26, lineHeight: 31, fontWeight: "700", color: colors.adminNavy },
  titleAccent: { fontStyle: "italic", fontWeight: "600", color: colors.adminBlue },
  titleIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.adminTealSoft, borderWidth: 1, borderColor: colors.adminTealLine, alignItems: "center", justifyContent: "center" },
  pills: { flexDirection: "row", alignItems: "center", gap: 8 },
  refPill: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine },
  refText: { fontSize: 11, fontWeight: "800", color: colors.adminNavy },
  statusPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.adminGoldSoft, borderWidth: 1, borderColor: colors.adminGoldLine },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.adminGold },
  statusText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.6, color: colors.adminGold },

  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 16, ...shadow },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingBottom: 12, marginBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.adminLineSoft },
  cardIcon: { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  cardTitle: { flex: 1, fontFamily: serif, fontSize: 18, fontWeight: "700", color: colors.adminNavy },

  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 12, columnGap: 12 },
  field: { width: "47%", flexGrow: 1, gap: 3 },
  fieldWide: { width: "100%" },
  label: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase", color: colors.adminOutline },
  valueRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  value: { flexShrink: 1, fontSize: 12.5, fontWeight: "500", color: colors.adminInk },
  valueStrong: { fontSize: 14, fontWeight: "800", color: colors.adminNavy },
  valueAccent: { fontWeight: "800", color: colors.adminBlue },
  valueMissing: { fontStyle: "italic", color: colors.adminOutline, fontWeight: "400" },
  valuePill: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: colors.adminTealSoft, borderWidth: 1, borderColor: colors.adminTealLine },
  valuePillText: { fontSize: 12, fontWeight: "800", color: colors.adminTeal },

  subHeading: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, textTransform: "uppercase", color: colors.adminOutline, marginTop: 14, paddingTop: 12, marginBottom: 8, borderTopWidth: 1, borderTopColor: colors.adminLineSoft },
  tintRow: { flexDirection: "row", alignItems: "center", gap: 10, padding: 8, borderRadius: 12, backgroundColor: colors.adminTint, borderWidth: 1, borderColor: colors.adminLineSoft, marginBottom: 8 },
  number: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.adminBlue, alignItems: "center", justifyContent: "center" },
  numberText: { color: colors.white, fontSize: 10, fontWeight: "800" },
  itemTitle: { fontSize: 12.5, fontWeight: "800", color: colors.adminNavy },
  itemDetail: { flexShrink: 1, fontSize: 11.5, color: colors.adminTextSoft },
  noteLabel: { fontWeight: "700", color: colors.adminNavy },

  doc: { padding: 10, borderRadius: 12, backgroundColor: colors.adminTint, borderWidth: 1, borderColor: colors.adminLine, gap: 8, marginBottom: 10 },
  docTop: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  docLabel: { flex: 1, fontSize: 12.5, fontWeight: "700", color: colors.adminNavy, lineHeight: 17 },
  docBtn: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-end", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: colors.adminBlueSoft },
  docBtnText: { fontSize: 11.5, fontWeight: "800", color: colors.adminBlue },

  decisionCard: { borderWidth: 2, borderColor: colors.adminPillLine },
  decisionNote: { fontSize: 11.5, color: colors.adminTextSoft, marginTop: 8, marginBottom: 16 },
  inputLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8, color: colors.adminNavy, marginBottom: 6 },
  input: { minHeight: 60, borderWidth: 1, borderColor: colors.adminLine, borderRadius: 8, backgroundColor: colors.surface, padding: 10, fontSize: 13, color: colors.adminInk, textAlignVertical: "top", marginBottom: 8 },
  inputDanger: { borderColor: colors.danger },
  reasonHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  reasonHint: { fontSize: 10, color: colors.danger },
  action: { height: 44, borderRadius: 8, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  actionText: { color: colors.white, fontSize: 12.5, fontWeight: "800", letterSpacing: 0.9 },
  or: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16 },
  orLine: { flex: 1, height: 1, backgroundColor: colors.adminLine },
  orText: { fontSize: 11, fontWeight: "800", letterSpacing: 2, color: colors.adminOutline }
});
