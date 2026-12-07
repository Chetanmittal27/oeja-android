import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card } from "@/components/ui";
import { Pill } from "@/components/kit/Parts";
import type { RkWorker } from "@/features/rekha/services/rekhaBookingsService";
import { ui } from "@/theme/ui";

/**
 * The worker card, limited to fields the backend returns (toPublicWorkerCard). No phone or address is ever returned;
 * contact is only through in-app chat. Rating and trip count are shown only when they are real (non-zero).
 */
export function WorkerCard({ worker, children }: { worker: RkWorker | null; children?: React.ReactNode }) {
  if (!worker) {
    return (
      <Card style={styles.card}>
        <Text style={styles.note}>A worker has been assigned. Their details are not available right now.</Text>
        {children}
      </Card>
    );
  }
  const meta = [worker.ratingCount > 0 ? `★ ${worker.ratingAvg.toFixed(1)} (${worker.ratingCount})` : "", worker.trips > 0 ? `${worker.trips} visits` : "", worker.locality].filter(Boolean).join(" · ");
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        {worker.photoUrl ? (
          <Image source={{ uri: worker.photoUrl }} style={styles.photo} accessibilityLabel={`Photo of ${worker.name}`} />
        ) : (
          <View style={[styles.photo, styles.fallback]}><Text style={styles.initial}>{worker.name.charAt(0).toUpperCase()}</Text></View>
        )}
        <View style={styles.copy}>
          <Text style={styles.name}>{worker.name}</Text>
          {meta ? <Text style={styles.meta}>{meta}</Text> : <Text style={styles.meta}>New to Oeja Rekha</Text>}
        </View>
      </View>
      <View style={styles.pills}>
        {worker.policeVerified && <Pill label="Verified by Oeja" tone="green" />}
        {worker.backgroundChecked && <Pill label="Background checked" tone="green" />}
        {worker.trainingCompleted && <Pill label="Trained" tone="blue" />}
        {worker.isOejaHero && <Pill label="Oeja Hero" tone="amber" />}
      </View>
      {worker.languages.length > 0 && (
        <View style={styles.detail}>
          <MaterialCommunityIcons name="translate" size={18} color={ui.muted} />
          <Text style={styles.detailText}>{worker.languages.join(", ")}</Text>
        </View>
      )}
      {worker.skills.length > 0 && (
        <View style={styles.detail}>
          <MaterialCommunityIcons name="star-circle-outline" size={18} color={ui.muted} />
          <Text style={styles.detailText}>{worker.skills.join(", ")}</Text>
        </View>
      )}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  top: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 64, height: 64, borderRadius: 32, backgroundColor: ui.primaryTint },
  fallback: { alignItems: "center", justifyContent: "center" },
  initial: { fontSize: 26, fontWeight: "800", color: ui.primary },
  copy: { flex: 1 },
  name: { fontSize: 19, fontWeight: "800", color: ui.text },
  meta: { fontSize: 13.5, color: ui.muted, marginTop: 2 },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  detail: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  detailText: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 20 },
  note: { fontSize: 14.5, color: ui.textSoft, lineHeight: 21 }
});
