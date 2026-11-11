import React from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { ScreenContainer } from "@/components/layout/ScreenContainer";
import { colors } from "@/theme/colors";
import { accents, shadow, type AccentName } from "@/theme/accents";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
interface Entry { icon: IconName; title: string; desc: string; route: string }
interface Group { title: string; desc: string; icon: IconName; accent: AccentName; entries: Entry[] }

const groups: Group[] = [
  { title: "Main Dashboard", desc: "Your primary app screens", icon: "home-outline", accent: "green", entries: [
    { icon: "home-outline", title: "Home", desc: "Dashboard, quick actions and upcoming activities", route: "Home" },
    { icon: "radiology-box-outline", title: "OejaScan", desc: "Scan uploads and radiologist second opinions", route: "ScanHome" },
    { icon: "folder-outline", title: "Health Vault", desc: "Access family health records", route: "Vault" },
    { icon: "heart-pulse", title: "Care", desc: "Symptoms, reminders and emergency assistance", route: "Care" },
    { icon: "account-outline", title: "Profile", desc: "Personal details and account settings", route: "Profile" },
    { icon: "bell-outline", title: "Notifications", desc: "View alerts and recent updates", route: "Notifications" }
  ]},
  { title: "OejaRekha", desc: "Hospital assistance and bookings", icon: "account-multiple-outline", accent: "blue", entries: [
    { icon: "calendar-month-outline", title: "Book Rekha", desc: "Explore and book hospital assistance", route: "BookRekha" },
    { icon: "credit-card-outline", title: "Payment", desc: "Review booking charges and payment details", route: "RekhaPayment" },
    { icon: "map-marker-outline", title: "Live Tracking", desc: "View the current visit and helper details", route: "RekhaTracking" },
    { icon: "star-outline", title: "Rate Your Visit", desc: "Provide feedback after a visit", route: "RekhaRating" },
    { icon: "hospital-building", title: "Nearby Hospitals", desc: "Explore hospitals and facilities", route: "Hospitals" }
  ]},
  { title: "OejaScan", desc: "Scan review workflow", icon: "scan-helper", accent: "indigo", entries: [
    { icon: "cloud-upload-outline", title: "Upload Scan", desc: "Start a new scan review", route: "ScanUpload" },
    { icon: "clipboard-check-outline", title: "Scan Consent", desc: "Review consent options", route: "ScanConsent" },
    { icon: "clock-outline", title: "Case Status", desc: "Follow the review process", route: "ScanStatus" },
    { icon: "file-chart-outline", title: "Scan Report", desc: "Open a completed report", route: "ScanReport" }
  ]},
  { title: "Health Vault", desc: "Records and health information", icon: "folder-outline", accent: "green", entries: [
    { icon: "file-document-outline", title: "Health Record Details", desc: "View an individual health record", route: "VaultRecord" },
    { icon: "card-account-details-outline", title: "ABHA Records", desc: "Manage connected health records", route: "Abha" }
  ]},
  { title: "Care & Safety", desc: "Health guidance and daily care", icon: "heart-outline", accent: "rose", entries: [
    { icon: "stethoscope", title: "Symptom Checker", desc: "Explore symptom guidance", route: "Symptoms" },
    { icon: "alarm-light-outline", title: "Emergency SOS", desc: "Open the emergency assistance screen", route: "SOS" },
    { icon: "pill", title: "Medicine Reminders", desc: "View medicine reminder options", route: "Reminders" }
  ]},
  { title: "Family & Account", desc: "Manage family and account preferences", icon: "account-group-outline", accent: "teal", entries: [
    { icon: "account-multiple-outline", title: "Family Members", desc: "Manage family profiles and permissions", route: "Family" },
    { icon: "shield-check-outline", title: "Privacy & Security", desc: "Explore privacy settings", route: "Privacy" },
    { icon: "crown-outline", title: "Plans", desc: "Explore available membership plans", route: "Plans" },
    { icon: "handshake-outline", title: "Partner Dashboard", desc: "Open partner-facing features", route: "Partner" }
  ]}
];

const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

export function RouteExplorerScreen() {
  const navigation = useNavigation<any>();
  const openRoute = useOpenRoute();
  const { width } = useWindowDimensions();
  const wide = width >= 820;

  return (
    <ScreenContainer>
      <LinearGradient colors={["#CFE0FB", "#F1F6FE"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back} accessibilityLabel="Go back">
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.pill}><Text style={styles.pillText}>DEVELOPMENT PROTOTYPE</Text></View>
        <Text style={styles.title}>Application Route Explorer</Text>
        <Text style={styles.sub}>Explore and navigate to every screen in the Oeja application. Tap a route to open it.</Text>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <MaterialCommunityIcons name="layers-outline" size={26} color={colors.primary} />
            <View><Text style={styles.statNum}>{total}</Text><Text style={styles.statLabel}>Screen Links</Text></View>
          </View>
          <View style={styles.stat}>
            <MaterialCommunityIcons name="view-grid-outline" size={26} color={colors.primary} />
            <View><Text style={styles.statNum}>{groups.length}</Text><Text style={styles.statLabel}>Categories</Text></View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.groupGrid}>
      {groups.map((group) => {
        const accent = accents[group.accent];
        return (
          <View key={group.title} style={[styles.card, shadow, wide && styles.cardWide]}>
            <View style={[styles.cardHeader, { backgroundColor: accent.bg }]}>
              <View style={styles.headerIcon}><MaterialCommunityIcons name={group.icon} size={24} color={accent.fg} /></View>
              <View style={styles.headerCopy}>
                <Text style={styles.groupTitle}>{group.title}</Text>
                <Text style={styles.groupDesc}>{group.desc}</Text>
              </View>
              <View style={styles.count}><Text style={[styles.countText, { color: accent.fg }]}>{group.entries.length} screens</Text></View>
            </View>
            {group.entries.map((entry, i) => (
              <Pressable
                key={entry.route}
                onPress={() => openRoute(entry.route)}
                accessibilityRole="button"
                accessibilityLabel={`${entry.title}. ${entry.desc}`}
                style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && { opacity: 0.75 }]}
              >
                <View style={[styles.rowIcon, { backgroundColor: accent.bg }]}>
                  <MaterialCommunityIcons name={entry.icon} size={22} color={accent.fg} />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.rowTitle}>{entry.title}</Text>
                  <Text style={styles.rowDesc}>{entry.desc}</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        );
      })}
      </View>

      <View style={styles.note}>
        <MaterialCommunityIcons name="information-outline" size={22} color={colors.primary} />
        <Text style={styles.noteText}>
          <Text style={styles.bold}>Note: </Text>Development tool only. Screens using demo data or mock interactions still require backend integration before production.
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 26, padding: 18, marginBottom: 18 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", marginBottom: 14, ...shadow },
  pill: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.85)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 10 },
  pillText: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4, color: colors.text },
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800", color: colors.text },
  sub: { fontSize: 14, lineHeight: 21, color: colors.text, marginTop: 8 },
  stats: { flexDirection: "row", gap: 12, marginTop: 16 },
  stat: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, ...shadow },
  statNum: { fontSize: 18, fontWeight: "800", color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted },
  groupGrid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  cardWide: { width: "48.8%" },
  card: { width: "100%", backgroundColor: colors.surface, borderRadius: 24, padding: 10, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, padding: 12, marginBottom: 4 },
  headerIcon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  headerCopy: { flex: 1 },
  groupTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  groupDesc: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  count: { backgroundColor: colors.surface, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  countText: { fontSize: 11, fontWeight: "800" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 6 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rowCopy: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  rowDesc: { fontSize: 12, lineHeight: 17, color: colors.textMuted, marginTop: 1 },
  note: { flexDirection: "row", gap: 12, alignItems: "flex-start", backgroundColor: colors.surface, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: colors.border },
  noteText: { flex: 1, fontSize: 12.5, lineHeight: 18, color: colors.textMuted },
  bold: { fontWeight: "800", color: colors.text }
});
