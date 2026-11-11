import React, { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { Card, IconTile, PageHeader, Pill, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";

const days = [
  { dow: "MON", d: 19, note: "3/3" },
  { dow: "TUE", d: 20, note: "2/3" },
  { dow: "WED", d: 21, note: "Today" },
  { dow: "THU", d: 22 },
  { dow: "FRI", d: 23 }
];

interface Dose { id: string; name: string; when: "morning" | "evening"; detail: string; left?: number }
const initialDoses: Dose[] = [
  { id: "telma", name: "Telma 40", when: "morning", detail: "1 tablet · after breakfast" },
  { id: "eco", name: "Ecosprin 75", when: "morning", detail: "1 tablet · after breakfast" },
  { id: "atorva", name: "Atorva 10", when: "evening", detail: "1 tablet · after dinner", left: 6 }
];

function Ring({ done, total }: { done: number; total: number }) {
  const size = 56;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#E4E9F3" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.success}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(c * done) / Math.max(total, 1)} ${c}`}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={styles.ringText}>{done}/{total}</Text>
    </View>
  );
}

export function RemindersScreen() {
  const open = useOpenRoute();
  const [day, setDay] = useState(21);
  const [taken, setTaken] = useState<Record<string, boolean>>({ telma: true, eco: true });
  const [left, setLeft] = useState<Record<string, number | undefined>>({ atorva: 6 });
  const doneCount = useMemo(() => initialDoses.filter((d) => taken[d.id]).length, [taken]);

  const take = (id: string) => {
    setTaken((t) => ({ ...t, [id]: true }));
    setLeft((l) => (l[id] !== undefined ? { ...l, [id]: (l[id] as number) - 1 } : l));
  };

  const renderGroup = (when: "morning" | "evening", title: string) => (
    <>
      <SectionLabel>{title}</SectionLabel>
      <Card divided>
        {initialDoses.filter((d) => d.when === when).map((d) => (
          <View key={d.id} style={styles.dose}>
            <IconTile icon="pill" bg={colors.pinkLight} fg={colors.pink} size={46} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={styles.drug}>{d.name}</Text>
              <Text style={styles.detail}>
                {d.detail}
                {left[d.id] !== undefined ? ` · ${left[d.id]} left` : ""}
              </Text>
            </View>
            {taken[d.id] ? (
              <Pill label="✓ Taken" bg={colors.successLight} color={colors.success} size={13} />
            ) : (
              <Pressable style={styles.take} onPress={() => take(d.id)} accessibilityRole="button">
                <Text style={styles.takeText}>Take</Text>
              </Pressable>
            )}
          </View>
        ))}
      </Card>
    </>
  );

  return (
    <Screen>
      <PageHeader
        title="Reminders"
        subtitle={<Text style={styles.who}>Ramesh <Text style={{ fontSize: 9 }}>▼</Text></Text>}
        right={
          <Pressable style={styles.add} onPress={() => Alert.alert("Add reminder", "Reminder creation is not connected in this prototype.")} accessibilityLabel="Add reminder">
            <MaterialCommunityIcons name="plus" size={26} color="#fff" />
          </Pressable>
        }
      />

      <View style={styles.strip}>
        {days.map((d) => {
          const on = d.d === day;
          return (
            <Pressable key={d.d} onPress={() => setDay(d.d)} style={[styles.day, on && styles.dayOn]} accessibilityRole="button">
              <Text style={[styles.dow, on && { color: "#fff" }]}>{d.dow}</Text>
              <Text style={[styles.dnum, on && { color: "#fff" }]}>{d.d}</Text>
              {d.note ? <Text style={[styles.dnote, on ? { color: "rgba(255,255,255,0.9)" } : { color: colors.success }]}>{d.note}</Text> : null}
            </Pressable>
          );
        })}
      </View>

      <Card style={styles.summary}>
        <Ring done={doneCount} total={initialDoses.length} />
        <View style={{ flex: 1 }}>
          <Text style={styles.sumTitle}>Doses today</Text>
          <Text style={styles.sumSub}>Ankit gets an alert if a dose is missed by 1 h</Text>
        </View>
      </Card>

      {renderGroup("morning", "Morning · 8:00 AM")}
      {renderGroup("evening", "Evening · 8:00 PM")}

      <SectionLabel>Follow-ups</SectionLabel>
      <Card divided>
        <View style={styles.dose}>
          <IconTile icon="calendar-month-outline" bg="#DDF3EF" fg={colors.teal} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.drug}>Cardiology review · AIIMS</Text>
            <Text style={styles.detail}>4 Nov · book Rekha?</Text>
          </View>
          <Pressable onPress={() => open("BookRekha")} style={styles.book} accessibilityRole="button">
            <Text style={styles.bookText}>Book</Text>
          </Pressable>
        </View>
        <View style={styles.dose}>
          <IconTile icon="file-document-outline" bg="#ECEBFB" fg={colors.indigo} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.drug}>Repeat lipid test</Text>
            <Text style={styles.detail}>Due 12 Jan 2027</Text>
          </View>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  who: { fontSize: 13.5, color: colors.muted },
  add: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  strip: { flexDirection: "row", gap: 8 },
  day: { flex: 1, height: 74, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  dayOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  dow: { fontSize: 11.5, fontWeight: "700", color: colors.muted },
  dnum: { fontSize: 22, fontWeight: "800", color: colors.text, marginTop: 1 },
  dnote: { fontSize: 11.5, fontWeight: "700", marginTop: 1 },
  summary: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginTop: 14 },
  ringText: { fontSize: 14, fontWeight: "800", color: colors.text },
  sumTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  sumSub: { fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
  dose: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 13 },
  drug: { fontSize: 16, fontWeight: "800", color: colors.text },
  detail: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  take: { backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 22, height: 40, alignItems: "center", justifyContent: "center", shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 3 },
  takeText: { color: "#fff", fontSize: 15, fontWeight: "800" },
  book: { backgroundColor: "#E7EFFC", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  bookText: { color: colors.primary, fontSize: 14, fontWeight: "800" }
});
