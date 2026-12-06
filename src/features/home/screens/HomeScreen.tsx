import React, { useState } from "react";
import { NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Avatar, Card, Chevron, ListRow, Pill, SectionTitle, Tile } from "@/components/kit/Parts";
import { Sheet } from "@/components/ui";
import { quickActions } from "@/features/home/services/homeService";
import { recentRecordTiles } from "@/features/vault/services/vaultService";
import { useFamilyStore } from "@/features/profile/store/familyStore";
import { cardShadow, TileTone, ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

const MAX_WIDTH = 560; // keeps the layout phone-shaped on tablets and desktop browsers
const FAMILY_SLOTS = 5; // up to four members plus "Add"
const avatarTones: TileTone[] = ["indigo", "teal", "blue", "pink"];

const offers = [
  { title: "First Rekha visit at ₹99", sub: "Helper meets you at the gate,\nhandles queue & billing", cta: "Book now", icon: "account-multiple-outline", bg: "#12A19A", route: "BookRekha" },
  { title: "Family Plan ₹199/mo", sub: "4 members · 2 doctor calls ·\nVault 10 GB", cta: "See plan", icon: "crown-outline", bg: "#5B57D8", route: "Plans" },
  { title: "Got a CD? Get a second\nopinion in 24 h", sub: "", cta: "Upload", icon: "disc", bg: "#DE7A25", route: "ScanUpload" }
] as const;

export function HomeScreen() {
  const open = useOpenRoute();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const members = useFamilyStore((s) => s.members);
  // Avatars shrink on narrow phones so five of them always fit in one row.
  const avatarSize = Math.max(44, Math.min(64, Math.floor((Math.min(width, MAX_WIDTH) - 32) / FAMILY_SLOTS) - 6));

  const [activeId, setActiveId] = useState(members[0]?.id ?? "sunita");
  const [switcher, setSwitcher] = useState(false);
  const [offerIndex, setOfferIndex] = useState(0);
  const [query, setQuery] = useState("");

  const active = members.find((m) => m.id === activeId) ?? members[0];
  const firstName = active?.name.split(" ")[0] ?? "Sunita";

  const contentWidth = Math.min(width, MAX_WIDTH);
  const offerWidth = Math.round(Math.min(contentWidth * 0.8, 340));
  const offerGap = 12;
  const offerStep = offerWidth + offerGap;

  const onOffersScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / offerStep);
    setOfferIndex(Math.max(0, Math.min(offers.length - 1, index)));
  };

  const submitSearch = () => {
    if (query.trim()) open("Vault");
  };

  return (
    <View style={{ flex: 1, backgroundColor: ui.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]} contentContainerStyle={{ paddingBottom: 120 }}>
        <LinearGradient colors={ui.navyGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.header, { paddingTop: insets.top + 14 }]}>
          <View style={styles.inner}>
            <View style={styles.headerTop}>
              <View style={{ flex: 1 }}>
                <View style={styles.eyebrowRow}>
                  <MaterialCommunityIcons name="lightning-bolt" size={14} color="#FFC83D" />
                  <Text style={styles.eyebrow}>REKHA HELPER IN 30 MIN</Text>
                </View>
                <Pressable onPress={() => setSwitcher(true)} style={styles.nameRow} accessibilityRole="button" accessibilityLabel="Switch family member">
                  <Text style={styles.name}>For {firstName} ji</Text>
                  <MaterialCommunityIcons name="chevron-down" size={22} color="#fff" />
                </Pressable>
                <View style={styles.locRow}>
                  <MaterialCommunityIcons name="map-marker-outline" size={15} color="#C9D6F2" />
                  <Text style={styles.loc}>Safdarjung Enclave, 110029</Text>
                </View>
              </View>
              <Pressable onPress={() => open("Notifications")} style={styles.bell} accessibilityRole="button" accessibilityLabel="Notifications">
                <MaterialCommunityIcons name="bell-outline" size={24} color="#fff" />
                <View style={styles.bellDot} />
              </Pressable>
              <Pressable onPress={() => open("Profile")} style={styles.me} accessibilityRole="button" accessibilityLabel="Profile">
                <Text style={styles.meText}>{firstName[0]}</Text>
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
            <Pressable onPress={() => open("RekhaTracking")} style={styles.upRow} accessibilityRole="button">
              <View style={styles.dateTile}>
                <Text style={styles.dateTop}>TOMORROW</Text>
                <Text style={styles.dateBig}>9:00</Text>
                <Text style={styles.dateTop}>AM</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.upTitle}>Rekha visit · AIIMS OPD</Text>
                <Text style={styles.upSub}>Cardiology, Gate 2 · for Ramesh</Text>
                <View style={styles.helperRow}>
                  <View style={styles.helperAv}>
                    <Text style={styles.helperAvText}>P</Text>
                  </View>
                  <Text style={styles.helperName}>Pooja K.</Text>
                  <Text style={styles.helperStar}>★ 4.8</Text>
                </View>
              </View>
              <Chevron />
            </Pressable>
            <ListRow
              first={false}
              icon="file-document-outline"
              tone="blue"
              title="Scan report ready"
              sub="Chest X-ray · Ramesh · signed 2h ago"
              tileSize={42}
              onPress={() => open("ScanReport")}
              trailing={<Pill label="Open" tone="green" />}
            />
          </Card>

          <SectionTitle style={styles.sec}>
            <Text style={styles.secTitle}>Offers for you</Text>
          </SectionTitle>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={offerStep}
          snapToAlignment="start"
          decelerationRate="fast"
          onScroll={onOffersScroll}
          scrollEventThrottle={16}
          contentContainerStyle={[styles.offerRow, { gap: offerGap, paddingLeft: Math.max(16, (width - contentWidth) / 2 + 16) }]}
        >
          {offers.map((o) => (
            <View key={o.title} style={[styles.offer, { width: offerWidth, backgroundColor: o.bg }]}>
              <View style={styles.offerCircle} />
              <MaterialCommunityIcons name={o.icon as Icon} size={52} color="rgba(255,255,255,0.85)" style={styles.offerIcon} />
              <View>
                <Text style={styles.offerTitle}>{o.title}</Text>
                {o.sub ? <Text style={styles.offerSub}>{o.sub}</Text> : null}
              </View>
              <Pressable onPress={() => open(o.route)} style={({ pressed }) => [styles.offerBtn, pressed && { opacity: 0.85 }]} accessibilityRole="button">
                <Text style={styles.offerBtnText}>{o.cta}</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
        <View style={styles.dots}>
          {offers.map((o, i) => (
            <View key={o.title} style={[styles.dot, i === offerIndex && styles.dotOn]} />
          ))}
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
              <Pressable key={m.id} style={styles.famItem} onPress={() => setActiveId(m.id)} accessibilityRole="button" accessibilityState={{ selected: m.id === activeId }}>
                <Avatar letter={m.initials} tone={avatarTones[i % 4]} size={avatarSize} selected={m.id === activeId} />
                <Text style={[styles.famName, m.id === activeId && styles.famNameOn]}>{m.name.split(" ")[0]}</Text>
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
            {recentRecordTiles.map((r, i) => (
              <ListRow key={r.id} first={i === 0} icon={r.icon as Icon} tone={r.tone as TileTone} title={r.title} sub={r.sub} onPress={() => open("VaultRecord")} trailing={<Chevron />} />
            ))}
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
          const on = m.id === activeId;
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
              <Avatar letter={m.initials} tone={avatarTones[i % 4]} size={44} ring={false} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetName}>{m.name}</Text>
                <Text style={styles.sheetSub}>{m.relation} · {m.age}</Text>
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
  sheetTitle: { fontSize: 18, fontWeight: "800", color: ui.text, marginBottom: 10 },
  sheetRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16 },
  sheetRowOn: { backgroundColor: "#EEF3FC" },
  sheetName: { fontSize: 16, fontWeight: "700", color: ui.text },
  sheetSub: { fontSize: 13, color: ui.muted, marginTop: 1 }
});
