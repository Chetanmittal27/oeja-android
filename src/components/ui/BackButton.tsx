import React from "react";
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors } from "@/theme/colors";

interface Props {
  /** Defaults to the previous screen. Pass it when the screen has its own back rule (a wizard step, a signed-out flow). */
  onPress?: () => void;
  label?: string;
  /** "close" for screens that dismiss rather than go back; same size, style and position. */
  icon?: "chevron-left" | "close";
  style?: StyleProp<ViewStyle>;
}

/**
 * The one back button for the whole app: a 40 px rounded white square with a chevron, always the first
 * item at the top-left of the screen header. Every screen's back control must use this component.
 */
export function BackButton({ onPress, label = "Go back", icon = "chevron-left", style }: Props) {
  const navigation = useNavigation();
  return (
    <Pressable
      onPress={onPress ?? (() => navigation.canGoBack() && navigation.goBack())}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.btn, pressed && { opacity: 0.8 }, style]}
    >
      <MaterialCommunityIcons name={icon} size={icon === "close" ? 22 : 24} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" }
});
