import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Card, Chip, ListRow, Pill } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { useMarkNotificationsRead, useNotifications } from "@/features/home/hooks/homeHooks";
import type { NotificationCategory } from "@/features/home/types/homeTypes";
import { ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
const FILTERS: ("All" | NotificationCategory)[] = ["All", "Rekha", "Reports", "ABHA", "Payments"];

export function NotificationsScreen() {
  const open = useOpenRoute();
  const { data, isLoading, isError, refetch } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const visible = data.filter((n) => filter === "All" || n.category === filter);

  return (
    <Screen
      header={
        <TopBar
          title="Notifications"
          right={
            <Pressable onPress={() => { const unread = data.filter((n) => !n.read).map((n) => n.id); if (unread.length) markRead.mutate(unread); }} style={styles.markRead} accessibilityRole="button">
              <Text style={styles.markReadText}>Mark read</Text>
            </Pressable>
          }
        />
      }
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipScroll}>
        {FILTERS.map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      {isLoading ? <Text style={styles.state}>Loading notifications…</Text> : null}
      {isError ? (
        <Pressable onPress={() => refetch()} accessibilityRole="button">
          <Text style={styles.state}>We could not load your notifications. Tap to try again.</Text>
        </Pressable>
      ) : null}
      {!isLoading && !isError && visible.length === 0 ? <Text style={styles.state}>You are all caught up.</Text> : null}

      {(["Today", "Earlier"] as const).map((group) => {
        const rows = visible.filter((n) => n.group === group);
        if (!rows.length) return null;
        return (
          <View key={group}>
            <Text style={styles.group}>{group.toUpperCase()}</Text>
            <Card>
              {rows.map((n, i) => (
                <ListRow
                  key={n.id}
                  first={i === 0}
                  icon={n.icon as Icon}
                  tone={n.tone}
                  title={n.title}
                  sub={n.description}
                  tileSize={42}
                  onPress={() => {
                    if (!n.read) markRead.mutate([n.id]);
                    open(n.route);
                  }}
                  trailing={
                    n.action ? <Pill label={n.action} tone="amber" /> : <Text style={[styles.time, n.read && { opacity: 0.5 }]}>{n.time}</Text>
                  }
                />
              ))}
            </Card>
          </View>
        );
      })}

      <View style={styles.lockNote}>
        <MaterialCommunityIcons name="lock-outline" size={20} color={ui.primary} />
        <Text style={styles.lockText}>Lock-screen alerts never show medical details.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  markRead: { height: 40, paddingHorizontal: 16, borderRadius: 14, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  markReadText: { color: ui.primary, fontSize: 14, fontWeight: "700" },
  chipScroll: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  group: { fontSize: 13, fontWeight: "800", color: ui.muted, letterSpacing: 0.5, marginTop: 20, marginBottom: 8, marginLeft: 3 },
  state: { fontSize: 14, color: ui.muted, textAlign: "center", marginTop: 28 },
  time: { fontSize: 13, color: ui.muted },
  lockNote: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#EAF0FB", borderRadius: 14, padding: 14, marginTop: 20 },
  lockText: { flex: 1, fontSize: 13.5, color: ui.textSoft }
});
