import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Card, Chip } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useRateRekhaBooking, useRekhaBooking, useRekhaTimeline, useTargetBookingId } from "@/features/rekha/hooks/rekhaHooks";
import { formatDate, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import { ui } from "@/theme/ui";

const tags = ["On time", "Kind", "Fast queue", "Clear updates"];
const ENDED = ["service_ended", "completed", "closed"];

export function RekhaRatingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const target = useTargetBookingId(route.params?.bookingId, (b) => ENDED.includes(b.visitStatus));
  const bookingQ = useRekhaBooking(target.id);
  const timelineQ = useRekhaTimeline(target.id);
  const rate = useRateRekhaBooking(target.id);
  const [stars, setStars] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);

  const b = bookingQ.data;
  const bill = timelineQ.data?.finalBill ?? null;
  const rated = timelineQ.data?.rated === true || rate.isSuccess;
  const helperName = b?.helper?.name.split(" ")[0] ?? "";
  const toggle = (t: string) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  async function submit() {
    if (stars < 1) return Alert.alert("Choose a rating", "Tap a star to rate this visit.");
    try {
      await rate.mutateAsync({ stars, tags: picked });
      navigation.navigate("MainTabs");
    } catch (e) {
      Alert.alert("Could not send rating", e instanceof Error && e.message ? e.message : "Please try again.");
    }
  }

  return (
    <Screen background="#fff" header={<TopBar leading="close" onBack={() => navigation.navigate("MainTabs")} />}>
      <DataState
        loading={target.loading || (!!target.id && bookingQ.isLoading)}
        error={target.error || bookingQ.isError}
        empty={!target.id || !b}
        emptyMessage="No completed visit to rate yet."
        onRetry={() => { void target.refetch(); void bookingQ.refetch(); }}
      >
        {b && (
          <>
            <View style={styles.check}><MaterialCommunityIcons name={ENDED.includes(b.visitStatus) ? "check" : "clock-outline"} size={64} color={ui.green} /></View>
            <Text style={styles.title}>{ENDED.includes(b.visitStatus) ? "Visit complete" : "Visit in progress"}</Text>
            <Text style={styles.sub}>{[formatDate(b.date), formatSlot(b.slotStart), b.hospitalName, helperName && `with ${helperName}`].filter(Boolean).join(" · ")}</Text>

            <Card style={styles.summary}>
              {([
                ["Booked", rupees(b.totalPaise)],
                ...(bill ? [["Final bill", rupees(bill.totalPaise)], ["Balance due", rupees(bill.balanceDuePaise)]] : [])
              ] as string[][]).map(([k, v], i, all) => (
                <View key={k} style={[styles.sRow, i < all.length - 1 && styles.sDash]}>
                  <Text style={styles.sKey}>{k}</Text>
                  <Text style={styles.sVal}>{v}</Text>
                </View>
              ))}
            </Card>

            {!b.helper ? (
              <Text style={styles.how}>No helper was assigned to this visit, so there is nobody to rate.</Text>
            ) : rated ? (
              <Text style={styles.how}>Thank you, your rating for {helperName} has been recorded.</Text>
            ) : !ENDED.includes(b.visitStatus) ? (
              <Text style={styles.how}>You can rate once the visit has ended.</Text>
            ) : (
              <>
                <Text style={styles.how}>How was {helperName}?</Text>
                <View style={styles.stars}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable key={n} onPress={() => setStars(n)} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`}>
                      <MaterialCommunityIcons name="star" size={44} color={n <= stars ? ui.amber : ui.grey} />
                    </Pressable>
                  ))}
                </View>
                <View style={styles.tags}>
                  {tags.map((t) => <Chip key={t} label={t} selected={picked.includes(t)} onPress={() => toggle(t)} />)}
                </View>
                <View style={styles.btns}>
                  <PrimaryButton title={rate.isPending ? "Sending…" : "Submit"} style={{ flex: 1 }} disabled={rate.isPending} onPress={submit} />
                </View>
              </>
            )}
          </>
        )}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  check: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#E3F5EA", alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 10 },
  title: { fontSize: 26, fontWeight: "800", color: ui.text, textAlign: "center", marginTop: 18, letterSpacing: -0.4 },
  sub: { fontSize: 14.5, color: ui.muted, textAlign: "center", marginTop: 4 },
  summary: { marginTop: 24, paddingHorizontal: 16, paddingVertical: 4, shadowOpacity: 0 },
  sRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14 },
  sDash: { borderBottomWidth: 1, borderBottomColor: "#E9EDF5", borderStyle: "dashed" },
  sKey: { fontSize: 15.5, color: ui.textSoft },
  sVal: { fontSize: 15.5, color: ui.text, fontWeight: "600" },
  how: { fontSize: 17, fontWeight: "800", color: ui.text, textAlign: "center", marginTop: 28 },
  stars: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 14 },
  tags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 18 },
  btns: { flexDirection: "row", gap: 12, marginTop: 26 }
});
