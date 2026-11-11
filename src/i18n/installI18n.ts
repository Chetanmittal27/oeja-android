import { useCallback } from "react";
import { Text, TextInput } from "react-native";
import { useUiStore } from "@/store/uiStore";
import { translateChildren, translateHi, tr } from "./translate";

/**
 * Makes the whole app bilingual without touching every screen.
 *
 * When the language is Hindi, every <Text> child and every <TextInput placeholder>
 * is passed through the dictionary in ./hiDictionary.ts. Anything missing from the
 * dictionary simply stays in English, so nothing can break.
 *
 * Imported once, first thing, from App.tsx.
 */
type AnyProps = Record<string, any>;

function patchRender(component: any, transform: (props: AnyProps) => AnyProps) {
  const original = component?.render;
  if (original?.__oejaI18n) return;
  if (typeof original !== "function") {
    if (__DEV__) console.warn("[i18n] Text/TextInput has no render function; Hindi translation is disabled.");
    return;
  }

  const patched = function (this: unknown, props: AnyProps, ref: unknown) {
    // Subscribing here re-renders every Text/TextInput when the language changes.
    const language = useUiStore((state) => state.language);
    return original.call(this, language === "hi" ? transform(props) : props, ref);
  };
  (patched as any).__oejaI18n = true;
  component.render = patched;
}

try {
  patchRender(Text, (props) => {
    const next: AnyProps = { ...props };
    if (props.children !== undefined) next.children = translateChildren(props.children);
    if (typeof props.accessibilityLabel === "string") next.accessibilityLabel = translateHi(props.accessibilityLabel);
    return next;
  });
  patchRender(TextInput, (props) =>
    typeof props.placeholder === "string" ? { ...props, placeholder: translateHi(props.placeholder) } : props
  );
} catch (error) {
  if (__DEV__) console.warn("[i18n] Could not install text translation:", error);
}

/** For strings that are not rendered inside <Text> (e.g. alert titles). */
export function useT() {
  const language = useUiStore((state) => state.language);
  return useCallback((text: string) => tr(text, language), [language]);
}

/** Non-hook version for event handlers and services. */
export function translateNow(text: string): string {
  return tr(text, useUiStore.getState().language);
}
