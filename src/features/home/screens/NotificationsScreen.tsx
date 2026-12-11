import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Card, ListRow, Pill } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { useMarkNotificationsRead, useNotifications } from "@/features/home/hooks/homeHooks";
import { ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

export function NotificationsScreen() {
  const open = useOpenRoute();
  const { data, isLoading, isError, refetch } = useNotifications();
  const markRead = useMarkNotificationsRead();
  const unread = data.filter((n) => !n.read).map((n) => n.id);

  return (
    <Screen
      header={
        <TopBar
          title="Notifications"
          right={unread.length > 0 ? (
            <Pressable onPress={() => markRead.mutate(unread)} disabled={markRead.isPending} style={styles.markRead} accessibilityRole="button">
              <Text style={styles.markReadText}>Mark all read</Text>
            </Pressable>
          ) : undefined}
        />
      }
    >
      {isLoading ? <Text style={styles.state}>Loading notifications…</Text> : null}
      {isError ? (
        <Pressable onPress={() => refetch()} accessibilityRole="button">
          <Text style={styles.state}>We could not load your notifications. Tap to try again.</Text>
        </Pressable>
      ) : null}
      {!isLoading && !isError && data.length === 0 ? <Text style={styles.state}>No account notifications.</Text> : null}
      {markRead.isError ? <Text style={styles.state} accessibilityRole="alert">Could not mark notifications as read. Try again.</Text> : null}

      {(["Today", "Earlier"] as const).map((group) => {
        const rows = data.filter((n) => n.group === group);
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
                    if (!n.read && !markRead.isPending) markRead.mutate([n.id]);
                    open(n.route, n.bookingId ? { bookingId: n.bookingId } : n.appointmentId ? { appointmentId: n.appointmentId } : n.scanCaseId ? { caseId: n.scanCaseId } : undefined);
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

    </Screen>
  );
}

const styles = StyleSheet.create({
  markRead: { height: 40, paddingHorizontal: 16, borderRadius: 14, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  markReadText: { color: ui.primary, fontSize: 14, fontWeight: "700" },
  group: { fontSize: 13, fontWeight: "800", color: ui.muted, letterSpacing: 0.5, marginTop: 20, marginBottom: 8, marginLeft: 3 },
  state: { fontSize: 14, color: ui.muted, textAlign: "center", marginTop: 28 },
  time: { fontSize: 13, color: ui.muted },
});
