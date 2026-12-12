import React from "react";
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { create } from "zustand";
import { translateHi } from "@/i18n/translate";
import { useUiStore } from "@/store/uiStore";
import { colors } from "@/theme/colors";

/**
 * React Native's Alert.alert does nothing on the web build, which silently broke every
 * button that relied on it (payments, ratings, deleting an account, ...).
 *
 * installAlertShim() keeps Alert.alert working everywhere:
 *  - web: shows an in-app dialog (<AlertHost /> must be mounted once in App.tsx)
 *  - phone: uses the native alert, with Hindi text when Hindi is selected
 */
interface DialogButton {
  text?: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: (value?: string) => void;
}
interface DialogItem {
  id: number;
  title: string;
  message?: string;
  buttons: DialogButton[];
}

interface DialogState {
  queue: DialogItem[];
  push: (item: Omit<DialogItem, "id">) => void;
  shift: () => void;
}

let nextId = 1;
const useDialogStore = create<DialogState>((set) => ({
  queue: [],
  push: (item) => set((s) => ({ queue: [...s.queue, { ...item, id: nextId++ }] })),
  shift: () => set((s) => ({ queue: s.queue.slice(1) }))
}));

let installed = false;

export function installAlertShim() {
  if (installed) return;
  installed = true;
  const original = Alert.alert.bind(Alert);

  (Alert as any).alert = (title: string, message?: string, buttons?: DialogButton[], options?: any) => {
    if (Platform.OS === "web") {
      useDialogStore.getState().push({
        title,
        message,
        buttons: buttons && buttons.length > 0 ? buttons : [{ text: "OK" }]
      });
      return;
    }
    const hindi = useUiStore.getState().language === "hi";
    const t = (s?: string) => (s && hindi ? translateHi(s) : s);
    original(
      t(title) as string,
      t(message),
      buttons?.map((b) => ({ ...b, text: t(b.text) })) as any,
      options
    );
  };
}

export function showValidationFeedback(messages: string[], title = "Check the highlighted fields"): boolean {
  const details = [...new Set(messages.filter(Boolean))];
  if (!details.length) return false;

  Alert.alert(title, details.join("\n\n"));
  return true;
}

export function AlertHost() {
  const current = useDialogStore((s) => s.queue[0]);
  const shift = useDialogStore((s) => s.shift);
  if (!current) return null;

  const press = (button?: DialogButton) => {
    shift();
    button?.onPress?.();
  };
  const cancelButton = current.buttons.find((b) => b.style === "cancel");
  const stacked = current.buttons.length > 2;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => press(cancelButton)}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => press(cancelButton)} accessibilityLabel="Close" />
        <View style={styles.card} accessibilityViewIsModal>
          <ScrollView key={current.id} style={styles.content}>
            <View accessibilityRole="alert" accessibilityLiveRegion="assertive">
              <Text style={styles.title}>{current.title}</Text>
              {current.message ? <Text style={styles.message}>{current.message}</Text> : null}
            </View>
          </ScrollView>
          <View style={[styles.actions, stacked && styles.actionsStacked]}>
            {current.buttons.map((b, i) => {
              const cancel = b.style === "cancel";
              const destructive = b.style === "destructive";
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => press(b)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.button,
                    !stacked && styles.buttonFlex,
                    cancel ? styles.buttonCancel : destructive ? styles.buttonDanger : styles.buttonPrimary,
                    pressed && { opacity: 0.85 }
                  ]}
                >
                  <Text style={[styles.buttonText, cancel && { color: colors.text }]}>{b.text ?? "OK"}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, maxHeight: "100%", backgroundColor: colors.surface, borderRadius: 22, padding: 22 },
  content: { flexGrow: 0 },
  title: { fontSize: 19, fontWeight: "800", color: colors.text },
  message: { fontSize: 14.5, lineHeight: 21, color: colors.muted, marginTop: 8 },
  actions: { flexDirection: "row", gap: 10, marginTop: 20 },
  actionsStacked: { flexDirection: "column" },
  button: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  buttonFlex: { flex: 1 },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonDanger: { backgroundColor: colors.danger },
  buttonCancel: { backgroundColor: colors.surfaceMuted },
  buttonText: { fontSize: 15.5, fontWeight: "800", color: colors.white }
});
