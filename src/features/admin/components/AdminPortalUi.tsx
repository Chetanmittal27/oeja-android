import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  FilterPills as SharedFilterPills, PortalHeader as SharedHeader, PortalTabBar as SharedTabBar,
  cardShadow, initialsOf as sharedInitials, serif, type IconName, type PortalTab
} from "@/components/portal/PortalUi";
import { colors } from "@/theme/colors";

export { GlassCard, PageTitle, SectionHeader, formatDateTime, portalStyles, serif } from "@/components/portal/PortalUi";

export type AdminTab = "dashboard" | "doctors" | "partners" | "reports" | "profile";

export const ADMIN_TABS: PortalTab<AdminTab>[] = [
  { key: "dashboard", label: "Dashboard", icon: "view-dashboard-outline", activeIcon: "view-dashboard" },
  { key: "doctors", label: "Doctors", icon: "account-group-outline", activeIcon: "account-group" },
  { key: "partners", label: "Partners", icon: "domain", activeIcon: "domain" },
  { key: "reports", label: "Reports", icon: "file-document-outline", activeIcon: "file-document" },
  { key: "profile", label: "Profile", icon: "account-outline", activeIcon: "account" }
];

export const initialsOf = (name: string) => sharedInitials(name, "AD");

export function PortalHeader({ initials, onBack }: { initials: string; onBack?: () => void }) {
  return <SharedHeader tag="ADMIN" caption="COMMAND CENTER" initials={initials} onBack={onBack} backLabel="Back to Admin Command Center" />;
}

export function PortalTabBar({ tab, onChange }: { tab: AdminTab; onChange: (t: AdminTab) => void }) {
  return <SharedTabBar tabs={ADMIN_TABS} tab={tab} onChange={onChange} />;
}

/** "All (n)" followed by one pill per option. */
export function FilterPills({ options, value, onChange, total }: { options: string[]; value: string; onChange: (v: string) => void; total: number }) {
  return <SharedFilterPills options={[{ value: "All", label: "All", count: total }, ...options.map((o) => ({ value: o, label: o }))]} value={value} onChange={onChange} />;
}

/** Glass stat card: label, big gold figure, attention tag and a secondary badge. */
export function StatCard({ label, value, caption, attention, badge }: { label: string; value: string; caption: string; attention: boolean; badge?: string }) {
  return (
    <View style={styles.statCard}>
      <LinearGradient colors={[colors.adminGoldSoft, colors.surface]} start={{ x: 1, y: 0 }} end={{ x: 0.4, y: 0.6 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.statLabel}>{label}</Text>
          <View style={styles.statValueRow}>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statCaption}>{caption}</Text>
          </View>
        </View>
        <View style={{ alignItems: "flex-end", gap: 6 }}>
          <View style={[styles.tag, !attention && styles.tagCalm]}>
            <View style={[styles.tagDot, !attention && { backgroundColor: colors.adminTeal }]} />
            <Text style={[styles.tagText, !attention && { color: colors.adminTeal }]}>{attention ? "NEEDS ATTENTION" : "ALL CLEAR"}</Text>
          </View>
          {badge ? (
            <View style={styles.badge}>
              <MaterialCommunityIcons name="timer-outline" size={13} color={colors.adminGold} />
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** Application card from the design: icon badge, name, meta line, registration pill, date and a Review Details button. */
export function ApplicationCard({ icon, name, meta, pill, date, unread, actionLabel = "Review Details", onPress }: {
  icon: IconName; name: string; meta: string; pill?: string; date?: string; unread?: boolean; actionLabel?: string; onPress?: () => void;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardIcon}><MaterialCommunityIcons name={icon} size={24} color={colors.adminTeal} /></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardName} numberOfLines={1}>{name}</Text>
            {unread ? <View style={styles.unread} accessibilityLabel="Unreviewed" /> : null}
          </View>
          <Text style={styles.cardMeta} numberOfLines={1}>{meta}</Text>
          {pill ? (
            <View style={styles.regPill}>
              <MaterialCommunityIcons name="card-account-details-outline" size={12} color={colors.adminPillText} />
              <Text style={styles.regPillText} numberOfLines={1}>{pill}</Text>
            </View>
          ) : null}
        </View>
      </View>
      {date || onPress ? (
        <View style={styles.cardBottom}>
          {date ? (
            <View style={styles.row}>
              <MaterialCommunityIcons name="clock-outline" size={14} color={colors.adminOutline} />
              <Text style={styles.cardDate}>{date}</Text>
            </View>
          ) : null}
          {onPress ? (
            <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.reviewBtn, pressed && { opacity: 0.85 }]}>
              <MaterialCommunityIcons name="eye-outline" size={16} color={colors.white} />
              <Text style={styles.reviewText}>{actionLabel.toUpperCase()}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function registeredLabel(iso: string): string | undefined {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return undefined;
  return `Registered: ${d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })}`;
}

/** How long the oldest item has waited: "45m", "5h", "3d"; undefined when no dates are known. */
export function oldestWait(isoDates: string[]): string | undefined {
  const times = isoDates.map((s) => new Date(s).getTime()).filter((t) => Number.isFinite(t));
  if (times.length === 0) return undefined;
  const minutes = Math.max(0, Math.floor((Date.now() - Math.min(...times)) / 60000));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 48 * 60) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

export const newestFirst = <T extends { registeredAt: string }>(items: T[]) =>
  [...items].sort((a, b) => (new Date(b.registeredAt).getTime() || 0) - (new Date(a.registeredAt).getTime() || 0));

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },

  statCard: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 16, overflow: "hidden", ...cardShadow },
  statLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: colors.adminOutline, marginBottom: 4 },
  statValueRow: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  statValue: { fontFamily: serif, fontSize: 38, fontWeight: "700", color: colors.adminGold },
  statCaption: { fontSize: 12, fontWeight: "500", color: colors.adminTextSoft },
  tag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.adminGoldSoft, borderWidth: 1, borderColor: colors.adminGoldLine },
  tagCalm: { backgroundColor: colors.adminTealSoft, borderColor: colors.adminTealLine },
  tagDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.adminGold },
  tagText: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, color: colors.adminGold },
  badge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.adminLine },
  badgeText: { fontSize: 11, fontWeight: "600", color: colors.adminTextSoft },

  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 16, gap: 12, ...cardShadow },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  cardIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.adminTealSoft, borderWidth: 1, borderColor: colors.adminTealLine, alignItems: "center", justifyContent: "center" },
  cardName: { fontSize: 15, fontWeight: "800", color: colors.adminNavy, flexShrink: 1 },
  unread: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.adminUnread },
  cardMeta: { fontSize: 12, color: colors.adminTextSoft, marginTop: 2 },
  regPill: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginTop: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: colors.adminPill, borderWidth: 1, borderColor: colors.adminPillLine, maxWidth: "100%" },
  regPillText: { fontSize: 11, fontWeight: "700", color: colors.adminPillText, flexShrink: 1 },
  cardBottom: { borderTopWidth: 1, borderTopColor: colors.adminLineSoft, paddingTop: 10, gap: 10 },
  cardDate: { fontSize: 12, color: colors.adminOutline },
  reviewBtn: { height: 38, borderRadius: 8, backgroundColor: colors.adminBlue, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  reviewText: { color: colors.white, fontSize: 12, fontWeight: "800", letterSpacing: 0.8 }
});
