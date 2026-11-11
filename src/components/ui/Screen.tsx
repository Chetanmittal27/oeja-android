import React from "react";
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

interface Props extends React.PropsWithChildren {
  scroll?: boolean;
  /** Fixed bar pinned to the bottom (e.g. primary action). */
  footer?: React.ReactNode;
  background?: string;
  /** Skip the top safe-area so a hero can bleed under the status bar. */
  bleedTop?: boolean;
  padded?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  /** Set on tab screens; the tab bar already handles the bottom inset. */
  inTabs?: boolean;
}

export function Screen({
  children,
  scroll = true,
  footer,
  background = colors.background,
  bleedTop,
  padded = true,
  contentStyle,
  inTabs
}: Props) {
  const insets = useSafeAreaInsets();
  const body = (
    <View style={[styles.content, padded && styles.padded, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={bleedTop ? ["left", "right"] : ["top", "left", "right"]}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: footer ? 24 : inTabs ? 24 : Math.max(insets.bottom, 16) + 16 }}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={styles.flex}>{body}</View>
      )}
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>{footer}</View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { width: "100%", maxWidth: 560, alignSelf: "center" },
  padded: { paddingHorizontal: 16 },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 16,
    paddingTop: 14
  }
});
