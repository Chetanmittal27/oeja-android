import React from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { cardShadow, TileTone, tones, ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

export function SectionTitle({ children, style, right }: { children: React.ReactNode; style?: ViewStyle; right?: React.ReactNode }) {
  return (
    <View style={[s.sectionRow, style]}>
      <Text style={s.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Tile({ icon, tone, size = 54, iconSize = 26, radius = 16 }: { icon: Icon; tone: TileTone; size?: number; iconSize?: number; radius?: number }) {
  const t = tones[tone];
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
      <MaterialCommunityIcons name={icon} size={iconSize} color={t.fg} />
    </View>
  );
}

export function Chip({ label, selected, onPress, disabled }: { label: string; selected?: boolean; onPress?: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: disabled || !onPress }}
      style={[s.chip, selected && s.chipOn, disabled && { opacity: 0.45 }]}
    >
      <Text style={[s.chipText, selected && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

export function Pill({ label, tone = "green", style }: { label: string; tone?: "green" | "red" | "amber" | "blue" | "grey"; style?: ViewStyle }) {
  const map = {
    green: { bg: ui.greenBg, fg: ui.green },
    red: { bg: ui.redBg, fg: ui.red },
    amber: { bg: ui.amberBg, fg: ui.amber },
    blue: { bg: ui.primaryTint, fg: ui.primary },
    grey: { bg: ui.grey, fg: ui.textSoft }
  }[tone];
  return (
    <View style={[s.pill, { backgroundColor: map.bg }, style]}>
      <Text style={[s.pillText, { color: map.fg }]}>{label}</Text>
    </View>
  );
}

export function Avatar({ letter, tone, size = 64, selected, ring = true }: { letter: string; tone: TileTone; size?: number; selected?: boolean; ring?: boolean }) {
  const t = tones[tone];
  return (
    <View
      style={{
        width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg, alignItems: "center", justifyContent: "center",
        borderWidth: selected ? 2.5 : ring ? 2 : 0, borderColor: selected ? ui.primary : "#fff"
      }}
    >
      <Text style={{ color: t.fg, fontSize: size * 0.4, fontWeight: "800" }}>{letter}</Text>
    </View>
  );
}

/** Vertical stepper used by visit progress and scan status. */
export type StepState = "done" | "active" | "todo";
export interface Step { title: string; sub: string; state: StepState; activeIcon?: Icon }

export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <View>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        const next = steps[i + 1];
        const lineColor = step.state === "done" && next && next.state !== "todo" ? ui.green : step.state === "done" ? ui.green : "#E3E8F1";
        return (
          <View key={step.title} style={s.stepRow}>
            <View style={s.stepRail}>
              {step.state === "done" && (
                <View style={[s.dot, { backgroundColor: ui.green }]}>
                  <MaterialCommunityIcons name="check" size={17} color="#fff" />
                </View>
              )}
              {step.state === "active" && (
                <View style={s.activeHalo}>
                  <View style={[s.dot, { backgroundColor: ui.primary }]}>
                    <MaterialCommunityIcons name={step.activeIcon ?? "clock-outline"} size={17} color="#fff" />
                  </View>
                </View>
              )}
              {step.state === "todo" && (
                <View style={[s.dot, { backgroundColor: ui.grey }]}>
                  <Text style={s.todoNum}>{i + 1}</Text>
                </View>
              )}
              {!last && <View style={[s.line, { backgroundColor: lineColor }]} />}
            </View>
            <View style={s.stepCopy}>
              <Text style={[s.stepTitle, step.state === "todo" && { color: ui.textSoft }]}>{step.title}</Text>
              <Text style={s.stepSub}>{step.sub}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** Row used in grouped list cards (icon tile, copy, trailing slot). */
export function ListRow({
  icon, tone, title, sub, subLines = 1, trailing, onPress, first, tileSize = 42
}: { icon: Icon; tone: TileTone; title: string; sub?: string; subLines?: number; trailing?: React.ReactNode; onPress?: () => void; first?: boolean; tileSize?: number }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} style={({ pressed }) => [s.listRow, !first && s.listDivider, pressed && { backgroundColor: "#F7F9FD" }]}>
      <Tile icon={icon} tone={tone} size={tileSize} iconSize={tileSize * 0.5} radius={tileSize * 0.3} />
      <View style={{ flex: 1 }}>
        <Text style={s.listTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={s.listSub} numberOfLines={subLines}>{sub}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}

export function Chevron() {
  return <MaterialCommunityIcons name="chevron-right" size={22} color={ui.muted} />;
}

const s = StyleSheet.create({
  sectionRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18, marginBottom: 8, paddingHorizontal: 2 },
  sectionTitle: { fontSize: 14.5, fontWeight: "700", color: ui.textSoft },
  card: { backgroundColor: ui.card, borderRadius: 18, borderWidth: 1, borderColor: ui.border, ...cardShadow },
  chip: { height: 36, paddingHorizontal: 15, borderRadius: 18, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: ui.navy, borderColor: ui.navy },
  chipText: { fontSize: 14, fontWeight: "600", color: ui.text },
  chipTextOn: { color: "#fff" },
  pill: { paddingHorizontal: 11, paddingVertical: 4, borderRadius: 10, alignSelf: "flex-start" },
  pillText: { fontSize: 12.5, fontWeight: "700" },
  stepRow: { flexDirection: "row", gap: 14 },
  stepRail: { width: 34, alignItems: "center" },
  dot: { width: 32, height: 32, borderRadius: 16, backgroundColor: ui.grey, alignItems: "center", justifyContent: "center" },
  activeHalo: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#DCE6F6", alignItems: "center", justifyContent: "center", marginVertical: -5 },
  line: { width: 2, flex: 1, minHeight: 14, marginVertical: -1 },
  todoNum: { fontSize: 14, color: ui.muted, fontWeight: "500" },
  stepCopy: { flex: 1, paddingBottom: 16, paddingTop: 1 },
  stepTitle: { fontSize: 15.5, fontWeight: "700", color: ui.text },
  stepSub: { fontSize: 12.5, color: ui.muted, marginTop: 2 },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  listDivider: { borderTopWidth: 1, borderTopColor: "#EEF1F7" },
  listTitle: { fontSize: 15, fontWeight: "700", color: ui.text },
  listSub: { fontSize: 12.5, color: ui.muted, marginTop: 2 }
});
