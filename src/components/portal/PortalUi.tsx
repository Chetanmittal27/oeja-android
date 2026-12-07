import React from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { Image } from "expo-image";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/ui/BackButton";
import { colors } from "@/theme/colors";

/** Shared chrome for the staff portals (admin, doctor), from the Stitch "SwasthSetu" clinical designs. */

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const logo = require("@/assets/images/oeja-logo.jpg");

/** Stand-in for the design's EB Garamond / Cormorant headings until those fonts are bundled. */
export const serif = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia, serif" });

export const initialsOf = (name: string, fallback = "SS") =>
  name.replace(/^dr\.?\s+/i, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || fallback;

export const cardShadow = { shadowColor: colors.adminNavy, shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

export const portalStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.adminBg },
  scroll: { padding: 16, paddingBottom: 32, gap: 16 }
});

export function PortalHeader({ tag, caption, initials, onBack, backLabel, right }: {
  tag: string; caption: string; initials: string; onBack?: () => void; backLabel?: string; right?: React.ReactNode;
}) {
  return (
    <SafeAreaView edges={["top"]} style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.brand}>
          {onBack ? <BackButton onPress={onBack} label={backLabel ?? "Go back"} /> : null}
          <View style={styles.logoBox}><Image source={logo} style={styles.logo} contentFit="contain" accessibilityLabel="SwasthSetu logo" /></View>
          <View>
            <View style={styles.brandLine}>
              <Text style={styles.brandName}>SwasthSetu</Text>
              <Text style={styles.tag}>{tag}</Text>
            </View>
            <Text style={styles.brandSub}>{caption}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          {right}
          <View style={styles.avatar} accessibilityLabel="Signed-in account"><Text style={styles.avatarText}>{initials}</Text></View>
        </View>
      </View>
    </SafeAreaView>
  );
}

/** Header icon button with an optional unread dot. */
export function HeaderIconButton({ icon, label, dot, onPress }: { icon: IconName; label: string; dot?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={dot ? `${label}, unread` : label} hitSlop={6} style={styles.iconBtn}>
      <MaterialCommunityIcons name={icon} size={21} color={colors.adminTextSoft} />
      {dot ? <View style={styles.iconDot} /> : null}
    </Pressable>
  );
}

export interface PortalTab<K extends string> { key: K; label: string; icon: IconName; activeIcon: IconName }

export function PortalTabBar<K extends string>({ tabs, tab, onChange }: { tabs: PortalTab<K>[]; tab: K; onChange: (t: K) => void }) {
  return (
    <SafeAreaView edges={["bottom"]} style={styles.tabBar}>
      {tabs.map((t) => {
        const on = t.key === tab;
        return (
          <Pressable key={t.key} onPress={() => onChange(t.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={styles.tabItem}>
            {on ? <View style={styles.tabIndicator} /> : null}
            <MaterialCommunityIcons name={on ? t.activeIcon : t.icon} size={21} color={on ? colors.adminBlue : colors.adminTextSoft} />
            <Text style={[styles.tabLabel, on && styles.tabLabelOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </SafeAreaView>
  );
}

/** Page heading: an icon tile (admin) or an eyebrow pill (doctor), serif title and a subtitle. */
export function PageTitle({ icon, title, subtitle, eyebrow }: { icon: IconName; title: string; subtitle: string; eyebrow?: string }) {
  if (eyebrow) {
    return (
      <View style={{ gap: 4 }}>
        <View style={styles.eyebrow}>
          <MaterialCommunityIcons name={icon} size={13} color={colors.adminBlue} />
          <Text style={styles.eyebrowText}>{eyebrow}</Text>
        </View>
        <Text style={[styles.title, { fontSize: 28 }]}>{title}</Text>
        <Text style={[styles.subtitle, { paddingLeft: 0 }]}>{subtitle}</Text>
      </View>
    );
  }
  return (
    <View style={{ gap: 2 }}>
      <View style={styles.titleRow}>
        <View style={styles.titleIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminBlue} /></View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

export function SectionHeader({ icon, title, count, right }: { icon?: IconName; title: string; count?: string; right?: string }) {
  return (
    <View style={styles.rowBetween}>
      <View style={[styles.row, { flexShrink: 1 }]}>
        {icon ? <MaterialCommunityIcons name={icon} size={18} color={colors.adminGold} /> : null}
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {title}{count ? <Text style={styles.sectionCount}>  {count}</Text> : null}
        </Text>
      </View>
      {right ? <Text style={styles.sectionRight}>{right}</Text> : null}
    </View>
  );
}

export interface PillOption { value: string; label: string; count?: number; dot?: string }

export function FilterPills({ options, value, onChange }: { options: PillOption[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.pill, on && styles.pillOn]}>
            {o.dot ? <View style={[styles.pillDot, { backgroundColor: on ? colors.white : o.dot }]} /> : null}
            <Text style={[styles.pillText, on && styles.pillTextOn]}>{o.label}</Text>
            {o.count !== undefined ? <Text style={[styles.pillCount, on && styles.pillCountOn]}>{o.count}</Text> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Segmented<K extends string>({ options, value, onChange }: { options: { key: K; label: string; icon?: IconName }[]; value: K; onChange: (k: K) => void }) {
  return (
    <View style={styles.segment}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} onPress={() => onChange(o.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[styles.segBtn, on && styles.segOn]}>
            {o.icon ? <MaterialCommunityIcons name={o.icon} size={16} color={on ? colors.white : colors.adminTextSoft} /> : null}
            <Text style={[styles.segText, on && styles.segTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function GlassCard({ children, style }: React.PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.glass, style]}>{children}</View>;
}

/** Teal confirmation / info strip used under page titles. */
export function InfoBanner({ icon = "check-circle-outline", children }: React.PropsWithChildren<{ icon?: IconName }>) {
  return (
    <View style={styles.banner}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} />
      <Text style={styles.bannerText}>{children}</Text>
    </View>
  );
}

/** "24 Oct 2024, 09:30 AM", or undefined for a missing date. */
export function formatDateTime(iso: string, timeZone?: string): string | undefined {
  const d = new Date(iso);
  if (!iso || Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true, timeZone });
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.adminLine },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 10 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  logoBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.adminLine, padding: 3 },
  logo: { width: "100%", height: "100%" },
  brandLine: { flexDirection: "row", alignItems: "center", gap: 6 },
  brandName: { fontSize: 14, fontWeight: "800", color: colors.adminNavy },
  tag: { fontSize: 9, fontWeight: "800", letterSpacing: 0.8, color: colors.primaryDark, backgroundColor: colors.primaryLight, borderWidth: 1, borderColor: colors.adminLine, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1, overflow: "hidden" },
  brandSub: { fontSize: 9.5, fontWeight: "600", letterSpacing: 1.4, color: colors.adminTextSoft, marginTop: 2 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.adminNavy, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.adminLine },
  avatarText: { color: colors.white, fontWeight: "800", fontSize: 12 },
  iconBtn: { width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  iconDot: { position: "absolute", top: 7, right: 7, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger, borderWidth: 1.5, borderColor: colors.surface },

  tabBar: { flexDirection: "row", backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.adminLine, paddingTop: 6 },
  tabItem: { flex: 1, alignItems: "center", paddingVertical: 4, gap: 2 },
  tabIndicator: { position: "absolute", top: -6, width: 24, height: 2, borderRadius: 1, backgroundColor: colors.adminBlue },
  tabLabel: { fontSize: 10.5, fontWeight: "500", color: colors.adminTextSoft },
  tabLabelOn: { fontWeight: "800", color: colors.adminBlue },

  eyebrow: { flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine },
  eyebrowText: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1.2, color: colors.adminBlue },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  titleIcon: { width: 28, height: 28, borderRadius: 7, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine, alignItems: "center", justifyContent: "center" },
  title: { fontFamily: serif, fontSize: 26, fontWeight: "700", color: colors.adminInk, flexShrink: 1 },
  subtitle: { fontSize: 13, color: colors.adminTextSoft, paddingLeft: 36 },

  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.adminNavy, flexShrink: 1 },
  sectionCount: { fontSize: 12, fontWeight: "400", color: colors.adminBlue },
  sectionRight: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: colors.adminOutline },

  pill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.adminLine },
  pillOn: { backgroundColor: colors.adminNavy, borderColor: colors.adminNavy },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontSize: 12, fontWeight: "500", color: colors.adminTextSoft },
  pillTextOn: { color: colors.white, fontWeight: "700" },
  pillCount: { fontSize: 10, fontWeight: "700", color: colors.adminTextSoft, backgroundColor: colors.surfaceMuted, borderRadius: 999, paddingHorizontal: 6, overflow: "hidden" },
  pillCountOn: { color: colors.white, backgroundColor: colors.primary },

  segment: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.adminLine, padding: 3, gap: 3 },
  segBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 9, borderRadius: 8 },
  segOn: { backgroundColor: colors.adminNavy },
  segText: { fontSize: 12, fontWeight: "700", letterSpacing: 0.5, color: colors.adminTextSoft },
  segTextOn: { color: colors.white, fontWeight: "800" },

  glass: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 16, ...cardShadow },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12, borderRadius: 12, backgroundColor: colors.adminTealSoft, borderWidth: 1, borderColor: colors.adminTealLine },
  bannerText: { flex: 1, fontSize: 12, lineHeight: 18, color: colors.adminNavy }
});
