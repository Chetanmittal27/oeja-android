import React from "react";
import { StyleSheet, View } from "react-native";
import { colors } from "@/theme/colors";

/** Widest the app is allowed to get. Phones fill the screen; tablets, foldables and desktop browsers get a centred column. */
export const MAX_APP_WIDTH = 600;

/** Wraps the whole app so no screen stretches edge to edge on a wide display. */
export function ResponsiveFrame({ children }: React.PropsWithChildren) {
  return (
    <View style={styles.outer}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: "center", backgroundColor: colors.background },
  inner: { flex: 1, width: "100%", maxWidth: MAX_APP_WIDTH, overflow: "hidden" }
});
