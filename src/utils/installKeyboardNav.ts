import { Platform, TextInput } from "react-native";
import { colors } from "@/theme/colors";

/**
 * App-wide keyboard behaviour, installed once from App.tsx.
 *
 * 1. No screen offers saved e-mails or passwords: browser / OS autofill is switched off on every text field
 *    (sign-in, registration, forgot password). People type their own; fields only show placeholders.
 *    A field that sets its own autoComplete (the SMS code boxes) keeps it.
 * 2. Web: pressing Enter in a field moves to the next field; in the last field it presses the screen's
 *    submit button (the one marked testID="form-submit"). With a button focused, Enter / Space already activate it.
 * 3. Web: visible focus. Clickable things show a pointer, the focused field gets a highlighted border,
 *    and keyboard focus on buttons shows an outline.
 */

type AnyProps = Record<string, any>;

function installAutofillOff() {
  const original = (TextInput as any)?.render;
  if (typeof original !== "function" || original.__oejaAutofill) return;
  const patched = function (this: unknown, props: AnyProps, ref: unknown) {
    const secure = !!props.secureTextEntry;
    return original.call(this, {
      ...props,
      // "new-password" is the value browsers respect for "do not fill a saved password here".
      autoComplete: props.autoComplete ?? (secure ? "new-password" : "off"),
      textContentType: props.textContentType ?? "none",
      importantForAutofill: props.importantForAutofill ?? "no"
    }, ref);
  };
  (patched as any).__oejaAutofill = true;
  (TextInput as any).render = patched;
}

const FIELD = 'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="button"]):not([type="submit"]):not([disabled]):not([readonly]), select:not([disabled])';

const ACTION = `:is(
  a[href], button, summary, select,
  input:is([type="button"], [type="submit"], [type="reset"], [type="image"], [type="checkbox"], [type="radio"], [type="file"], [type="range"]),
  [role="button"], [role="link"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"],
  [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"]
)`;

const visible = (el: HTMLElement) => el.offsetParent !== null || getComputedStyle(el).position === "fixed";

function installWebKeys() {
  if (typeof document === "undefined") return;

  const style = document.createElement("style");
  style.textContent = `
    ${ACTION} { cursor: pointer; }
    ${ACTION} :where(span, img, svg, svg *) { cursor: inherit; }
    ${ACTION}:is(:disabled, [aria-disabled="true"]) { cursor: not-allowed; }
    input[type="file"]::file-selector-button { cursor: inherit; }
    input, textarea { caret-color: ${colors.primary}; outline: none !important; }
    input:focus, textarea:focus { border-color: ${colors.primary} !important; }
    div:has(> input:focus), div:has(> textarea:focus) {
      border-color: ${colors.primary} !important;
      box-shadow: 0 0 0 3px ${colors.primaryLight};
    }
    ${ACTION}:focus-visible {
      outline: 2px solid ${colors.primary}; outline-offset: 2px;
    }
  `;
  document.head.appendChild(style);

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const target = e.target as HTMLElement | null;
    // Multi-line boxes keep Enter for a new line; buttons handle Enter themselves.
    if (!target || !(target instanceof HTMLInputElement)) return;
    if (!target.matches(FIELD)) return;

    const fields = Array.from(document.querySelectorAll<HTMLElement>(FIELD)).filter(visible);
    const index = fields.indexOf(target);
    if (index < 0) return;

    // Handled here, so React's own onSubmitEditing does not run a second time.
    e.preventDefault();
    e.stopPropagation();

    const next = fields[index + 1];
    if (next) {
      next.focus();
      if (next instanceof HTMLInputElement && next.type !== "date") next.select?.();
      return;
    }
    const submit = Array.from(document.querySelectorAll<HTMLElement>('[data-testid="form-submit"]')).filter(visible).pop();
    if (submit && submit.getAttribute("aria-disabled") !== "true") submit.click();
  }, true);
}

if (Platform.OS === "web") installWebKeys();
try {
  installAutofillOff();
} catch (error) {
  if (__DEV__) console.warn("[keyboard] Could not install the autofill setting:", error);
}
