import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Avatar, Card, Chevron, ListRow, Pill, SectionTitle, Tile } from "@/components/kit/Parts";
import { Sheet } from "@/components/ui";
import { quickActions } from "@/features/home/services/homeService";
import {
  relativeAgo, useDashAppointments, useDashMembers, useDashProfile, useDashRecords, useDashRekhaVisits, useUnreadCount
} from "@/features/home/hooks/homeHooks";
import { useAuthStore } from "@/features/auth/store/authStore";
import { cardShadow, TileTone, ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

const MAX_WIDTH = 560; // keeps the layout phone-shaped on tablets and desktop browsers
const FAMILY_SLOTS = 5; // up to four members plus "Add"
const avatarTones: TileTone[] = ["indigo", "teal", "blue", "pink"];

function whenLabel(t: number, now = Date.now()): string {
  const day = (x: number) => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const diff = Math.round((day(t) - day(now)) / 86_400_000);
  const clock = new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  if (diff === 0) return t < now ? `started ${relativeAgo(t, now)} ago` : `today ${clock}`;
  if (diff === 1) return `tomorrow ${clock}`;
  return `${new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} ${clock}`;
}

export function HomeScreen() {
  const open = useOpenRoute();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const user = useAuthStore((s) => s.user);
  const profile = useDashProfile();
  const membersQ = useDashMembers();
  const appointmentsQ = useDashAppointments();
  const rekhaQ = useDashRekhaVisits();
  const unread = useUnreadCount();

  // The signed-in patient comes first; anyone who shared their Vault with them follows.
  const members = useMemo(
    () => (membersQ.data?.length ? membersQ.data : [{ id: "self", name: profile.data?.name ?? user?.name ?? "You", isSelf: true }]),
    [membersQ.data, profile.data?.name, user?.name]
  );
  // Avatars shrink on narrow phones so five of them always fit in one row.
  const avatarSize = Math.max(44, Math.min(64, Math.floor((Math.min(width, MAX_WIDTH) - 32) / FAMILY_SLOTS) - 6));

  const [activeId, setActiveId] = useState<string | null>(null);
  const [switcher, setSwitcher] = useState(false);
  const [query, setQuery] = useState("");

  const active = members.find((m) => m.id === activeId) ?? members[0];
  const recordsQ = useDashRecords(active.isSelf ? undefined : active.id);
  const firstName = (active.isSelf ? profile.data?.firstName : undefined) ?? active.name.split(" ")[0] ?? "there";
  const location = profile.data?.location ?? "";

  const upcomingItems = useMemo(() => {
    const now = Date.now();
    const grace = 30 * 60_000;
    const doctor = (appointmentsQ.data ?? [])
      .filter((a) => (a.status === "Scheduled" || a.status === "Accepted") && a.startsAt !== null && a.startsAt >= now - grace)
      .map((a) => ({ key: `a-${a.id}`, kind: "doctor" as const, title: a.doctorName, detail: a.detail, startsAt: a.startsAt as number, route: "Care" as string }));
    const rekha = (rekhaQ.data ?? [])
      .filter((v) => v.status === "confirmed" && v.visitStatus !== "completed" && v.startsAt !== null && v.startsAt >= now - 3 * 3600_000)
      .map((v) => ({ key: `r-${v.id}`, kind: "rekha" as const, title: v.title, detail: [v.detail, v.helperName && `with ${v.helperName}`].filter(Boolean).join(" · "), startsAt: v.startsAt as number, route: "RekhaTracking" as string }));
    return [...doctor, ...rekha].sort((a, b) => a.startsAt - b.startsAt).slice(0, 3);
  }, [appointmentsQ.data, rekhaQ.data]);

  const records = (recordsQ.data ?? []).slice(0, 3);
  const refreshing = profile.isRefetching || appointmentsQ.isRefetching || rekhaQ.isRefetching || recordsQ.isRefetching;
  const refreshAll = () => { void Promise.all([profile.refetch(), membersQ.refetch(), appointmentsQ.refetch(), rekhaQ.refetch(), recordsQ.refetch()]); };
  const upcomingLoading = appointmentsQ.isLoading || rekhaQ.isLoading;
  const upcomingFailed = appointmentsQ.isError && rekhaQ.isError;

  const submitSearch = () => {
    if (query.trim()) open("Vault");
  };

  return (
    <View style={{ flex: 1, backgroundColor: ui.bg }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshAll} />}
      >
        <LinearGradient colors={ui.navyGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 14 }]}>
          <View style={styles.inner}>
            <View style={styles.headerTop}>
              <View style={{ flex: 1 }}>
                <View style={styles.eyebrowRow}>
                  <MaterialCommunityIcons name="lightning-bolt" size={14} color="#FFC83D" />
                  <Text style={styles.eyebrow}>REKHA HELPER IN 30 MIN</Text>
                </View>
                <Pressable onPress={() => setSwitcher(true)} style={styles.nameRow} accessibilityRole="button" accessibilityLabel="Switch family member">
                  <Text style={styles.name}>{active.isSelf ? `Hello, ${firstName}` : `For ${firstName}`}</Text>
                  <MaterialCommunityIcons name="chevron-down" size={22} color="#fff" />
                </Pressable>
                {location ? (
                  <View style={styles.locRow}>
                    <MaterialCommunityIcons name="map-marker-outline" size={15} color="#C9D6F2" />
                    <Text style={styles.loc}>{location}</Text>
                  </View>
                ) : null}
              </View>
              <Pressable onPress={() => open("Notifications")} style={styles.bell} accessibilityRole="button" accessibilityLabel="Notifications">
                <MaterialCommunityIcons name="bell-outline" size={24} color="#fff" />
                {unread > 0 ? <View style={styles.bellDot} /> : null}
              </Pressable>
              <Pressable onPress={() => open("Profile")} style={styles.me} accessibilityRole="button" accessibilityLabel="Profile">
                <Text style={styles.meText}>{(profile.data?.firstName ?? user?.name ?? "?")[0]?.toUpperCase()}</Text>
              </Pressable>
            </View>
            <View style={styles.search}>
              <MaterialCommunityIcons name="magnify" size={22} color={ui.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onSubmitEditing={submitSearch}
                returnKeyType="search"
                placeholder={"Search “X-ray report”, “AIIMS”, “BP”"}
                placeholderTextColor={ui.muted}
                style={styles.searchInput}
              />
              <View style={styles.searchDivider} />
              <Pressable onPress={() => open("Symptoms")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Speak your symptoms">
                <MaterialCommunityIcons name="microphone-outline" size={22} color={ui.primary} />
              </Pressable>
            </View>
          </View>
        </LinearGradient>

        <View style={[styles.body, styles.inner]}>
          <Card style={styles.grid}>
            {quickActions.map((a) => (
              <Pressable
                key={a.key}
                onPress={() => open(a.route)}
                style={({ pressed }) => [styles.gridItem, pressed && styles.gridItemPressed]}
                accessibilityRole="button"
                accessibilityLabel={a.label.replace("\n", " ")}
              >
                <View>
                  <Tile icon={a.icon as Icon} tone={a.tone as TileTone} size={54} iconSize={26} />
                  {"badge" in a && a.badge ? (
                    <View style={styles.newBadge}>
                      <Text style={styles.newText}>{a.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.gridLabel}>{a.label}</Text>
              </Pressable>
            ))}
          </Card>

          <SectionTitle
            style={styles.sec}
            right={
              <Pressable onPress={() => open("RekhaTracking")} hitSlop={8}>
                <Text style={styles.link}>Track</Text>
              </Pressable>
            }
          >
            <Text style={styles.secTitle}>Coming up</Text>
          </SectionTitle>
          <Card>
            {upcomingLoading ? (
              <View style={styles.empty}><ActivityIndicator color={ui.primary} /></View>
            ) : upcomingFailed ? (
              <Pressable onPress={refreshAll} style={styles.empty} accessibilityRole="button">
                <Text style={styles.emptyText}>We could not load your visits. Tap to try again.</Text>
              </Pressable>
            ) : upcomingItems.length === 0 ? (
              <View style={styles.empty}><Text style={styles.emptyText}>Nothing coming up. Book a Rekha helper or a doctor from above.</Text></View>
            ) : (
              upcomingItems.map((item, i) => (
                <ListRow
                  key={item.key}
                  first={i === 0}
                  icon={item.kind === "rekha" ? "account-multiple-outline" : "stethoscope"}
                  tone={item.kind === "rekha" ? "teal" : "green"}
                  title={item.title}
                  sub={[item.detail, whenLabel(item.startsAt)].filter(Boolean).join(" · ")}
                  tileSize={42}
                  onPress={() => open(item.route)}
                  trailing={<Chevron />}
                />
              ))
            )}
          </Card>
        </View>

        <View style={[styles.body, styles.inner]}>
          <SectionTitle
            style={styles.sec}
            right={
              <Pressable onPress={() => open("Family")} hitSlop={8}>
                <Text style={styles.link}>Manage</Text>
              </Pressable>
            }
          >
            <Text style={styles.secTitle}>Your family</Text>
          </SectionTitle>
          <View style={styles.famRow}>
            {members.slice(0, 4).map((m, i) => (
              <Pressable key={m.id} style={styles.famItem} onPress={() => setActiveId(m.id)} accessibilityRole="button" accessibilityState={{ selected: m.id === active.id }}>
                <Avatar letter={m.name[0]?.toUpperCase() ?? "?"} tone={avatarTones[i % 4]} size={avatarSize} selected={m.id === active.id} />
                <Text style={[styles.famName, m.id === active.id && styles.famNameOn]}>{m.isSelf ? "You" : m.name.split(" ")[0]}</Text>
              </Pressable>
            ))}
            <Pressable style={styles.famItem} onPress={() => open("Family")} accessibilityRole="button" accessibilityLabel="Add family member">
              <View style={[styles.addCircle, { width: avatarSize, height: avatarSize, borderRadius: avatarSize / 2 }]}>
                <MaterialCommunityIcons name="plus" size={26} color={ui.primary} />
              </View>
              <Text style={styles.famName}>Add</Text>
            </Pressable>
          </View>

          <SectionTitle
            style={styles.sec}
            right={
              <Pressable onPress={() => open("Vault")} hitSlop={8}>
                <Text style={styles.link}>See all</Text>
              </Pressable>
            }
          >
            <Text style={styles.secTitle}>Recent records</Text>
          </SectionTitle>
          <Card>
            {recordsQ.isLoading ? (
              <View style={styles.empty}><ActivityIndicator color={ui.primary} /></View>
            ) : recordsQ.isError ? (
              <Pressable onPress={() => recordsQ.refetch()} style={styles.empty} accessibilityRole="button">
                <Text style={styles.emptyText}>We could not load records. Tap to try again.</Text>
              </Pressable>
            ) : records.length === 0 ? (
              <View style={styles.empty}><Text style={styles.emptyText}>No records yet. Upload one to your Health Vault.</Text></View>
            ) : (
              records.map((r, i) => (
                <ListRow
                  key={r.id}
                  first={i === 0}
                  icon={r.type === "Prescription" ? "pill" : "file-document-outline"}
                  tone={r.type === "Prescription" ? "green" : "indigo"}
                  title={r.title}
                  sub={[r.type, r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : ""].filter(Boolean).join(" · ")}
                  onPress={() => open("Vault")}
                  trailing={<Chevron />}
                />
              ))
            )}
          </Card>

          <Card style={styles.disclaimer}>
            <MaterialCommunityIcons name="shield-check-outline" size={24} color={ui.green} />
            <Text style={styles.disclaimerText}>Oeja does not diagnose. In an emergency call 112 or use SOS.</Text>
          </Card>
        </View>
      </ScrollView>

      <View pointerEvents="box-none" style={styles.sosLayer}>
        <View pointerEvents="box-none" style={[styles.sosInner, styles.inner]}>
          <Pressable onPress={() => open("SOS")} style={({ pressed }) => [styles.sos, pressed && { opacity: 0.9 }]} accessibilityRole="button" accessibilityLabel="SOS emergency">
            <MaterialCommunityIcons name="alert-outline" size={22} color="#fff" />
            <Text style={styles.sosText}>SOS</Text>
          </Pressable>
        </View>
      </View>

      <Sheet visible={switcher} onClose={() => setSwitcher(false)}>
        <Text style={styles.sheetTitle}>Who is this for?</Text>
        {members.map((m, i) => {
          const on = m.id === active.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                setActiveId(m.id);
                setSwitcher(false);
              }}
              style={[styles.sheetRow, on && styles.sheetRowOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Avatar letter={m.name[0]?.toUpperCase() ?? "?"} tone={avatarTones[i % 4]} size={44} ring={false} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetName}>{m.name}</Text>
                <Text style={styles.sheetSub}>{m.isSelf ? "You" : "Shared with you"}</Text>
              </View>
              {on ? <MaterialCommunityIcons name="check-circle" size={24} color={ui.primary} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
  header: { paddingHorizontal: 16, paddingBottom: 18, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  eyebrow: { color: "#FFC83D", fontSize: 12, fontWeight: "800", letterSpacing: 0.3 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2, alignSelf: "flex-start" },
  name: { color: "#fff", fontSize: 24, fontWeight: "800", letterSpacing: -0.4 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  loc: { color: "#D5E0F6", fontSize: 13 },
  bell: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  bellDot: { position: "absolute", top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: "#FFC83D", borderWidth: 1.5, borderColor: "#1B3C8C" },
  me: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  meText: { color: ui.primary, fontSize: 18, fontWeight: "800" },
  search: { marginTop: 16, height: 50, borderRadius: 16, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 8 },
  searchInput: { flex: 1, fontSize: 14, color: ui.text, paddingVertical: 0, ...({ outlineStyle: "none" } as object) },
  searchDivider: { width: 1, height: 24, backgroundColor: ui.border },
  body: { paddingHorizontal: 16 },
  grid: { marginTop: 16, flexDirection: "row", flexWrap: "wrap", paddingVertical: 10, paddingHorizontal: 4 },
  gridItem: { width: "25%", alignItems: "center", paddingVertical: 8, gap: 6, borderRadius: 14 },
  gridItemPressed: { backgroundColor: "#F1F4FA" },
  gridLabel: { fontSize: 12.5, color: ui.text, textAlign: "center", lineHeight: 16, fontWeight: "500" },
  newBadge: { position: "absolute", top: -4, right: -8, backgroundColor: ui.red, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1.5 },
  newText: { color: "#fff", fontSize: 9, fontWeight: "800" },
  sec: { marginTop: 16, marginBottom: 8 },
  secTitle: { fontSize: 18, fontWeight: "800", color: ui.text },
  link: { fontSize: 14.5, fontWeight: "700", color: ui.primary },
  upRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  dateTile: { width: 76, height: 66, borderRadius: 14, backgroundColor: "#DDF3F0", alignItems: "center", justifyContent: "center" },
  dateTop: { fontSize: 11, fontWeight: "700", color: "#12948E" },
  dateBig: { fontSize: 22, fontWeight: "800", color: "#12948E", lineHeight: 25 },
  upTitle: { fontSize: 16, fontWeight: "800", color: ui.text },
  upSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  helperRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  helperAv: { width: 22, height: 22, borderRadius: 11, backgroundColor: "#DDF3F0", alignItems: "center", justifyContent: "center" },
  helperAvText: { color: "#12948E", fontSize: 11, fontWeight: "800" },
  helperName: { fontSize: 13, fontWeight: "700", color: ui.text },
  helperStar: { fontSize: 13, fontWeight: "700", color: ui.amber },
  offerRow: { paddingRight: 16 },
  offer: { height: 136, borderRadius: 20, padding: 16, overflow: "hidden", justifyContent: "space-between" },
  offerCircle: { position: "absolute", right: -30, top: 12, width: 130, height: 130, borderRadius: 65, backgroundColor: "rgba(255,255,255,0.14)" },
  offerIcon: { position: "absolute", right: 28, top: 36 },
  offerTitle: { color: "#fff", fontSize: 18, fontWeight: "800", letterSpacing: -0.2 },
  offerSub: { color: "rgba(255,255,255,0.9)", fontSize: 12.5, lineHeight: 17, marginTop: 4 },
  offerBtn: { alignSelf: "flex-start", backgroundColor: "#fff", borderRadius: 18, paddingHorizontal: 18, height: 34, alignItems: "center", justifyContent: "center" },
  offerBtnText: { fontSize: 14, fontWeight: "800", color: ui.text },
  dots: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: 12 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#CBD3E3" },
  dotOn: { width: 18, backgroundColor: ui.primary },
  famRow: { flexDirection: "row", justifyContent: "space-between" },
  famItem: { alignItems: "center", gap: 6, flex: 1, maxWidth: 76 },
  famName: { fontSize: 13, fontWeight: "500", color: ui.text },
  famNameOn: { fontWeight: "800", color: ui.primary },
  addCircle: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderStyle: "dashed", borderColor: ui.dash, alignItems: "center", justifyContent: "center" },
  disclaimer: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  disclaimerText: { flex: 1, fontSize: 13.5, color: ui.textSoft, lineHeight: 19 },
  sosLayer: { position: "absolute", left: 0, right: 0, bottom: 16 },
  sosInner: { alignItems: "flex-end", paddingHorizontal: 16 },
  sos: {
    height: 48, borderRadius: 24, backgroundColor: ui.red, flexDirection: "row",
    alignItems: "center", gap: 6, paddingHorizontal: 20, ...cardShadow, shadowColor: ui.red, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8
  },
  sosText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  empty: { padding: 20, alignItems: "center" },
  emptyText: { fontSize: 13.5, color: ui.muted, textAlign: "center", lineHeight: 19 },
  sheetTitle: { fontSize: 18, fontWeight: "800", color: ui.text, marginBottom: 10 },
  sheetRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16 },
  sheetRowOn: { backgroundColor: "#EEF3FC" },
  sheetName: { fontSize: 16, fontWeight: "700", color: ui.text },
  sheetSub: { fontSize: 13, color: ui.muted, marginTop: 1 }
});
