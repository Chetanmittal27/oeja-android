import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "@/app/navigation/navigationTypes";
import { DEMO_OTP } from "@/constants/appConstants";
import { useDemoLogin } from "@/features/auth/hooks/authHooks";
import { useAuthStore } from "@/features/auth/store/authStore";
import { colors } from "@/theme/colors";
import { normalizeMobileInput } from "@/utils/validationUtils";

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

const RESEND_SECONDS = 24;
const OTP_LENGTH = 6;

const formatPhone = (digits: string) => (digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);
const formatClock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`;

/**
 * One screen for both steps: mobile number, then the OTP.
 * The OTP boxes are a visual layer over a single hidden input, so SMS auto-fill
 * (Android SMS retriever / iOS one-time-code) works with the system keyboard.
 */
export function LoginScreen({ navigation }: Props) {
  const signInDemo = useAuthStore((state) => state.signInDemo);
  const { busy, requestCode, verifyCode } = useDemoLogin();

  const [phone, setPhone] = useState("");
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpFocused, setOtpFocused] = useState(false);
  const [autoRead, setAutoRead] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const [error, setError] = useState<string | undefined>();
  const otpRef = useRef<TextInput>(null);

  // Resend countdown.
  useEffect(() => {
    if (!otpSent || seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpSent, seconds]);

  // Demo only: imitate the SMS auto-read by typing the demo code in after a moment.
  useEffect(() => {
    if (!autoRead) return;
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      count += 1;
      setOtp(DEMO_OTP.slice(0, count));
      if (count < DEMO_OTP.length) timer = setTimeout(step, 140);
      else setAutoRead(false);
    };
    timer = setTimeout(step, 1200);
    return () => clearTimeout(timer);
  }, [autoRead]);

  function onPhoneChange(value: string) {
    setPhone(normalizeMobileInput(value));
    setError(undefined);
    if (otpSent) {
      setOtpSent(false);
      setOtp("");
      setAutoRead(false);
    }
  }

  async function sendOtp() {
    const result = await requestCode(phone);
    if (!result.success) {
      setError(result.message);
      return;
    }
    setError(undefined);
    setOtp("");
    setSeconds(RESEND_SECONDS);
    setOtpSent(true);
    setAutoRead(true);
  }

  async function verify() {
    const result = await verifyCode(otp);
    if (!result.success) {
      setError(result.message);
      return;
    }
    setError(undefined);
    signInDemo(phone); // the navigator switches to the signed-in app by itself
  }

  const activeBox = Math.min(otp.length, OTP_LENGTH - 1);
  const phoneActive = phoneFocused || phone.length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            <Pressable onPress={() => navigation.goBack()} style={styles.back} accessibilityRole="button" accessibilityLabel="Go back">
              <MaterialCommunityIcons name="chevron-left" size={28} color={colors.text} />
            </Pressable>

            <Text style={styles.title}>Enter your mobile number</Text>
            <Text style={styles.subtitle}>We'll send a 6-digit code by SMS</Text>

            <View style={[styles.phoneBox, phoneActive && styles.boxActive]}>
              <Text style={styles.flag}>🇮🇳</Text>
              <Text style={styles.prefix}>+91</Text>
              <View style={styles.divider} />
              <TextInput
                value={formatPhone(phone)}
                onChangeText={onPhoneChange}
                onFocus={() => setPhoneFocused(true)}
                onBlur={() => setPhoneFocused(false)}
                keyboardType="number-pad"
                autoCorrect={false}
                spellCheck={false}
                placeholder="Enter 10-digit number"
                placeholderTextColor="#9AA6BC"
                maxLength={11}
                autoComplete="tel"
                textContentType="telephoneNumber"
                style={styles.phoneInput}
              />
            </View>

            {otpSent ? (
              <View style={styles.otpSection}>
                <Text style={styles.otpLabel}>
                  Enter OTP <Text style={styles.otpAuto}>· auto-read</Text>
                </Text>
                <View style={styles.otpWrap}>
                  <View style={styles.otpRow} pointerEvents="none">
                    {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                      <View key={i} style={[styles.otpBox, (otpFocused || autoRead) && i === activeBox && styles.boxActive, !otpFocused && !autoRead && otp.length === OTP_LENGTH && i === OTP_LENGTH - 1 && styles.boxActive]}>
                        <Text style={styles.otpDigit}>{otp[i] ?? ""}</Text>
                      </View>
                    ))}
                  </View>
                  <TextInput
                    ref={otpRef}
                    value={otp}
                    onChangeText={(value) => {
                      setOtp(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
                      setError(undefined);
                      setAutoRead(false);
                    }}
                    onFocus={() => setOtpFocused(true)}
                    onBlur={() => setOtpFocused(false)}
                    keyboardType="number-pad"
                    autoCorrect={false}
                    spellCheck={false}
                    maxLength={OTP_LENGTH}
                    autoComplete="sms-otp"
                    textContentType="oneTimeCode"
                    caretHidden
                    accessibilityLabel="6-digit verification code"
                    style={styles.otpHidden}
                  />
                </View>

                {seconds > 0 ? (
                  <Text style={styles.resendRow}>
                    Didn't get it? <Text style={styles.resendLink}>Resend in {formatClock(seconds)}</Text>
                  </Text>
                ) : (
                  <Pressable
                    onPress={async () => {
                      const result = await requestCode(phone);
                      if (!result.success) {
                        setError(result.message);
                        return;
                      }
                      setOtp("");
                      setError(undefined);
                      setSeconds(RESEND_SECONDS);
                      setAutoRead(true);
                    }}
                    accessibilityRole="button"
                  >
                    <Text style={styles.resendRow}>
                      Didn't get it? <Text style={styles.resendLink}>Resend code</Text>
                    </Text>
                  </Pressable>
                )}
              </View>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              onPress={otpSent ? verify : sendOtp}
              disabled={busy}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cta, busy && { opacity: 0.6 }, pressed && { opacity: 0.88 }]}
            >
              <Text style={styles.ctaText}>{busy ? (otpSent ? "Verifying…" : "Sending…") : otpSent ? "Verify & continue" : "Send OTP"}</Text>
            </Pressable>

            <Pressable onPress={() => navigation.navigate("EmailSignIn")} accessibilityRole="button" style={styles.altRow}>
              <Text style={styles.altText}>
                Prefer email? <Text style={styles.altLink}>Sign in with email</Text>
              </Text>
            </Pressable>

            <Pressable onPress={() => navigation.navigate("CreateAccount")} accessibilityRole="button" style={styles.altRow}>
              <Text style={styles.altText}>
                New to Oeja? <Text style={styles.altLink}>Create account</Text>
              </Text>
            </Pressable>

            <Text style={styles.terms}>By continuing you agree to our Terms & Privacy Policy</Text>

            <View style={styles.note}>
              <MaterialCommunityIcons name="lock-outline" size={24} color={colors.primary} />
              <Text style={styles.noteText}>No passwords. Your phone number is never shown to helpers or doctors.</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#fff" },
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  inner: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  back: { width: 46, height: 46, borderRadius: 15, borderWidth: 1, borderColor: "#E6EAF2", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 34, lineHeight: 41, fontWeight: "800", color: "#0F1A33", marginTop: 26, letterSpacing: -0.5 },
  subtitle: { fontSize: 17, color: "#8793AB", marginTop: 8 },
  phoneBox: { flexDirection: "row", alignItems: "center", height: 64, borderRadius: 18, borderWidth: 1.5, borderColor: "#E4E9F3", backgroundColor: "#fff", paddingHorizontal: 16, marginTop: 28, gap: 8 },
  boxActive: { borderColor: "#1F4E96" },
  flag: { fontSize: 22 },
  prefix: { fontSize: 19, fontWeight: "800", color: "#0F1A33" },
  divider: { width: 1, height: 30, backgroundColor: "#E4E9F3", marginHorizontal: 6 },
  phoneInput: { flex: 1, fontSize: 20, color: "#0F1A33", paddingVertical: 0, ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null) },
  otpSection: { marginTop: 30 },
  otpLabel: { fontSize: 16.5, fontWeight: "800", color: "#4A5875" },
  otpAuto: { color: "#1E8E5A", fontWeight: "700" },
  otpWrap: { marginTop: 14, height: 66 },
  otpRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  otpBox: { flex: 1, height: 66, borderRadius: 16, borderWidth: 1.5, borderColor: "#E4E9F3", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  otpDigit: { fontSize: 28, fontWeight: "800", color: "#0F1A33" },
  otpHidden: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0, fontSize: 28, ...(Platform.OS === "web" ? ({ outlineStyle: "none", cursor: "text" } as object) : null) },
  resendRow: { fontSize: 16, color: "#8793AB", marginTop: 16 },
  resendLink: { color: "#2C5FA8", fontWeight: "800" },
  error: { color: colors.danger, fontSize: 14.5, marginTop: 14, fontWeight: "600" },
  cta: { height: 60, borderRadius: 20, backgroundColor: "#2C5FA8", alignItems: "center", justifyContent: "center", marginTop: 28, shadowColor: "#2C5FA8", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  ctaText: { color: "#fff", fontSize: 19, fontWeight: "800" },
  altRow: { alignItems: "center", marginTop: 18, paddingVertical: 4 },
  altText: { fontSize: 16, color: "#8793AB" },
  altLink: { color: "#2C5FA8", fontWeight: "800" },
  terms: { textAlign: "center", fontSize: 14.5, color: "#8793AB", marginTop: 14 },
  note: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#F3F6FD", borderRadius: 18, padding: 18, marginTop: 28 },
  noteText: { flex: 1, fontSize: 16, lineHeight: 23, color: "#4A5875" }
});
