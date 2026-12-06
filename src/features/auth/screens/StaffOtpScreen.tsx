import { BackButton } from "@/components/ui/BackButton";
import React, { useEffect, useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "@/app/navigation/navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { staffChallenge } from "@/features/auth/services/staffChallenge";
import { validateOtp } from "@/features/auth/validation/authValidation";
import { colors } from "@/theme/colors";

type Props = NativeStackScreenProps<AuthStackParamList, "StaffOtp">;

const OTP_LENGTH = 6;
const formatClock = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/**
 * Step 2 of staff sign-in (Doctor, Partner, Volunteer): the 6-digit code sent by SMS to the registered mobile.
 * Same look as the patient OTP step. The challenge token lives in memory (staffChallenge) and is dropped when
 * this screen closes. The password is not kept, so a new code means signing in again.
 */
export function StaffOtpScreen({ navigation }: Props) {
  const verifyStaffCode = useAuthStore((state) => state.verifyStaffCode);
  const cancelStaffChallenge = useAuthStore((state) => state.cancelStaffChallenge);

  const [otp, setOtp] = useState("");
  const [focused, setFocused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [remaining, setRemaining] = useState(staffChallenge.remainingMs());
  const inFlight = useRef(false);

  // No challenge (e.g. the app was reloaded): there is nothing to verify, so go back to the sign-in form.
  useEffect(() => {
    if (!staffChallenge.get()) navigation.goBack();
  }, [navigation]);

  // Leaving this screen without signing in drops the challenge and any check still running.
  useEffect(() => () => {
    if (!useAuthStore.getState().isAuthenticated) cancelStaffChallenge();
  }, [cancelStaffChallenge]);

  useEffect(() => {
    const timer = setInterval(() => setRemaining(staffChallenge.remainingMs()), 1000);
    return () => clearInterval(timer);
  }, []);

  const expired = remaining <= 0;

  async function verify() {
    if (inFlight.current || expired) return;
    const problem = validateOtp(otp);
    if (problem) {
      setError(problem);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await verifyStaffCode(otp);
      if (result.ok) return; // the navigator switches to the signed-in app by itself
      if (result.reason === "superseded") return;
      setOtp("");
      if (result.reason === "error") {
        setError(result.message);
        return;
      }
      // The challenge can no longer be used (locked, refused account, expired): back to the sign-in form.
      setError(undefined);
      navigation.goBack();
      // Shown after the transition so it is not lost with this screen.
      setTimeout(() => Alert.alert("Sign-in stopped", result.message), 300);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const activeBox = Math.min(otp.length, OTP_LENGTH - 1);

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            <BackButton onPress={() => navigation.goBack()} style={styles.back} />

            <Text style={styles.title}>Verify it's you</Text>
            <Text style={styles.subtitle}>Enter the 6-digit code we sent by SMS to your registered mobile number</Text>

            <View style={styles.otpWrap}>
              <View style={styles.otpRow} pointerEvents="none">
                {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                  <View key={i} style={[styles.otpBox, focused && i === activeBox && styles.boxActive]}>
                    <Text style={styles.otpDigit}>{otp[i] ?? ""}</Text>
                  </View>
                ))}
              </View>
              <TextInput
                value={otp}
                onChangeText={(value) => {
                  setOtp(value.replace(/\D/g, "").slice(0, OTP_LENGTH));
                  setError(undefined);
                }}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                editable={!busy && !expired}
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

            <Text style={styles.timer}>
              {expired ? "This code has expired. Go back and sign in again for a new one." : `Code expires in ${formatClock(remaining)}`}
            </Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Pressable
              onPress={verify}
              testID="form-submit"
              disabled={busy || expired}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cta, (busy || expired) && { opacity: 0.6 }, pressed && { opacity: 0.88 }]}
            >
              <Text style={styles.ctaText}>{busy ? "Verifying…" : "Verify & continue"}</Text>
            </Pressable>

            <Pressable onPress={() => navigation.goBack()} accessibilityRole="button" style={styles.altRow}>
              <Text style={styles.altText}>
                Didn't get a code? <Text style={styles.altLink}>Sign in again</Text>
              </Text>
            </Pressable>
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
  back: { alignSelf: "flex-start" },
  title: { fontSize: 34, lineHeight: 41, fontWeight: "800", color: "#0F1A33", marginTop: 26, letterSpacing: -0.5 },
  subtitle: { fontSize: 17, color: "#8793AB", marginTop: 8 },
  boxActive: { borderColor: "#1F4E96" },
  otpWrap: { marginTop: 30, height: 66 },
  otpRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  otpBox: { flex: 1, height: 66, borderRadius: 16, borderWidth: 1.5, borderColor: "#E4E9F3", backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  otpDigit: { fontSize: 28, fontWeight: "800", color: "#0F1A33" },
  otpHidden: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0, fontSize: 28, ...(Platform.OS === "web" ? ({ outlineStyle: "none", cursor: "text" } as object) : null) },
  timer: { fontSize: 16, color: "#8793AB", marginTop: 16 },
  error: { color: colors.danger, fontSize: 14.5, marginTop: 14, fontWeight: "600" },
  cta: { height: 60, borderRadius: 20, backgroundColor: "#2C5FA8", alignItems: "center", justifyContent: "center", marginTop: 28, shadowColor: "#2C5FA8", shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  ctaText: { color: "#fff", fontSize: 19, fontWeight: "800" },
  altRow: { alignItems: "center", marginTop: 18, paddingVertical: 4 },
  altText: { fontSize: 16, color: "#8793AB" },
  altLink: { color: "#2C5FA8", fontWeight: "800" }
});
