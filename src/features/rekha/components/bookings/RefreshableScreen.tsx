import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/theme/colors";

/** Screen frame for the Rekha booking screens: safe area, pull-to-refresh, content centred at 560 px on wide screens, optional sticky footer. */
export function RefreshableScreen({ children, onRefresh, refreshing = false, footer }: React.PropsWithChildren<{ onRefresh?: () => void; refreshing?: boolean; footer?: React.ReactNode }>) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
        contentContainerStyle={{ paddingBottom: footer ? 24 : Math.max(insets.bottom, 16) + 16 }}
      >
        <View style={styles.content}>{children}</View>
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}><View style={styles.footerInner}>{footer}</View></View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { width: "100%", maxWidth: 560, alignSelf: "center", paddingHorizontal: 16 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 12 },
  footerInner: { width: "100%", maxWidth: 560, alignSelf: "center" }
});
