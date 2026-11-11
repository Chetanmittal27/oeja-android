import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { colors } from "@/theme/colors";

interface Props extends React.PropsWithChildren {
  style?: StyleProp<ViewStyle>;
  /** Draws a hairline between each child (for list cards). */
  divided?: boolean;
}

export function Card({ children, style, divided }: Props) {
  const items = React.Children.toArray(children);
  return (
    <View style={[styles.card, style]}>
      {divided
        ? items.map((child, i) => (
            <View key={i} style={i > 0 && styles.divider}>
              {child}
            </View>
          ))
        : children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: "#0F2257",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.line }
});
