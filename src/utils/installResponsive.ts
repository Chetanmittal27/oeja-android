import { Text, TextInput } from "react-native";

/**
 * Many Android phones (Samsung, Xiaomi / Poco, Realme) let people raise the system font size well past 130%,
 * which pushes fixed-height buttons, tabs and cards out of shape. Text still grows with the setting, but only up
 * to this limit, so every layout stays intact. A component can opt out by setting its own maxFontSizeMultiplier.
 * Installed once from App.tsx.
 */
export const MAX_FONT_SCALE = 1.3;

type AnyProps = Record<string, any>;

function cap(component: any) {
  const original = component?.render;
  if (typeof original !== "function" || original.__oejaFontCap) return;
  const patched = function (this: unknown, props: AnyProps, ref: unknown) {
    return original.call(this, props.maxFontSizeMultiplier == null ? { ...props, maxFontSizeMultiplier: MAX_FONT_SCALE } : props, ref);
  };
  (patched as any).__oejaFontCap = true;
  component.render = patched;
}

try {
  cap(Text);
  cap(TextInput);
} catch (error) {
  if (__DEV__) console.warn("[responsive] Could not install the font-size limit:", error);
}
