import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, Field, Notice } from "@/features/rekha/components/visit/VisitParts";
import { visitError } from "@/features/rekha/components/visit/visitFormat";
import { useRateVisit, useVisitTimelineExtras } from "@/features/rekha/hooks/rekhaVisitHooks";
import { ENDED_VISIT_STATUSES, type VisitBooking } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

const TAGS = ["On time", "Kind", "Fast queue", "Clear updates"];
const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function RekhaRatingScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaRating">>();
  return (
    <VisitFrame title="Rate your visit" bookingId={params?.bookingId}>
      {(booking) => <Body booking={booking} />}
    </VisitFrame>
  );
}

function Body({ booking }: { booking: VisitBooking }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const extras = useVisitTimelineExtras(booking.id);
  const rate = useRateVisit(booking.id);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const name = booking.helperFirstName || "your worker";
  const previous = extras.data?.rating ?? null;

  if (!booking.hasHelper) return <Notice>No worker was assigned to this visit, so there is nobody to rate.</Notice>;
  if (!ENDED_VISIT_STATUSES.includes(booking.visitStatus)) return <Notice tone="warn">You can rate once the visit has ended.</Notice>;

  const thanks = rate.isSuccess || (previous && !editing);
  if (thanks) {
    const shown = rate.isSuccess ? stars : previous?.stars ?? 0;
    return (
      <>
        <Card style={styles.center}>
          <MaterialCommunityIcons name="check-circle" size={56} color={colors.success} />
          <Text style={styles.title}>Thank you</Text>
          <Text style={styles.sub}>Your rating for {name} is recorded: {shown} of 5 stars.</Text>
        </Card>
        <View style={styles.gap}>
          {!rate.isSuccess ? <ActionButton label="Change my rating" tone="outline" onPress={() => { setStars(previous?.stars ?? 0); setComment(previous?.comment ?? ""); setEditing(true); }} /> : null}
          <ActionButton label="Report a problem with this visit" tone="outline" onPress={() => navigation.navigate("RekhaComplaint", { bookingId: booking.id })} />
        </View>
      </>
    );
  }

  return (
    <DataState loading={extras.isLoading} error={extras.isError} onRetry={() => void extras.refetch()}>
      <Text style={styles.how}>How was {name}?</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setStars(n)} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`} accessibilityState={{ selected: n === stars }} style={styles.star}>
            <MaterialCommunityIcons name={n <= stars ? "star" : "star-outline"} size={46} color={n <= stars ? colors.yellow : colors.trackOff} />
          </Pressable>
        ))}
      </View>
      <Text style={styles.word}>{WORDS[stars]}</Text>
      <View style={styles.tags}>
        {TAGS.map((t) => <Chip key={t} label={t} selected={tags.includes(t)} onPress={() => setTags((c) => (c.includes(t) ? c.filter((x) => x !== t) : [...c, t]))} />)}
      </View>
      <Field label="Comment (optional)" value={comment} onChangeText={setComment} multiline maxLength={1000} placeholder="Tell us more about the visit" style={styles.comment} />
      {rate.isError ? <Notice tone="danger">{visitError(rate.error, "Your rating could not be sent. Please try again.")}</Notice> : null}
      <View style={styles.gap}>
        <ActionButton label="Submit rating" busy={rate.isPending} disabled={stars < 1} onPress={() => rate.mutate({ stars, tags, comment: comment.trim() })} />
        {stars < 1 ? <Text style={styles.sub}>Tap a star to choose your rating.</Text> : null}
      </View>
    </DataState>
  );
}

const styles = StyleSheet.create({
  center: { padding: 24, alignItems: "center", gap: 8, marginTop: 8 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  sub: { fontSize: 15, color: colors.textMuted, textAlign: "center", lineHeight: 22 },
  how: { fontSize: 22, fontWeight: "800", color: colors.text, textAlign: "center", marginTop: 20 },
  stars: { flexDirection: "row", justifyContent: "center", gap: 4, marginTop: 14 },
  star: { padding: 4, minWidth: 52, minHeight: 52, alignItems: "center", justifyContent: "center" },
  word: { fontSize: 16, fontWeight: "700", color: colors.slate, textAlign: "center", minHeight: 24, marginTop: 4 },
  tags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 14 },
  comment: { minHeight: 96, textAlignVertical: "top" },
  gap: { gap: 10, marginTop: 16 }
});
