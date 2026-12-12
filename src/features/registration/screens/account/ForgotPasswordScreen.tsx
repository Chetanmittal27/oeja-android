import { BackButton } from '@/components/ui/BackButton';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, Platform, KeyboardAvoidingView, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from '@/features/registration/navigation/regRouter';
import FieldError from '@/features/registration/components/FieldError';
import PasswordRequirements from '@/features/registration/components/PasswordRequirements';
import { isRequired, isValidEmail, isValidPassword, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { requestPasswordReset, resetPassword } from '@/features/auth/services/authService';
import { toApiError } from '@/services/api/apiError';
import { colors } from '@/theme/colors';

const RESEND_SECONDS = 30; // the server enforces a 30 second cooldown between codes

/**
 * Forgot password for every account type. Step 1: email. Step 2: the SMS code sent to the mobile number on the account,
 * plus the new password. The email, code and passwords live only in this screen's state and are wiped on success.
 */
export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const inFlight = useRef(false); // blocks a double tap before React re-renders

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  /** Runs one request at a time. Resolves true when it succeeded. */
  async function run(task: () => Promise<void>, failTitle: string): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    try {
      await task();
      return true;
    } catch (error) {
      Alert.alert(failTitle, toApiError(error).message);
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function sendCode() {
    const next: Errors = {};
    if (!isRequired(email)) next.email = 'Email is required';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    setErrors(next);
    if (showValidationFeedback(Object.values(next))) return;
    // The server answers the same whether or not the account exists, so we never say which.
    if (await run(() => requestPasswordReset(email.trim()), "Couldn't send the code")) {
      setOtp('');
      setSeconds(RESEND_SECONDS);
      setStep('reset');
    }
  }

  async function submitReset() {
    const next: Errors = {};
    if (!/^\d{6}$/.test(otp)) next.otp = 'Enter the 6-digit code';
    if (!isRequired(password)) next.password = 'New password is required';
    else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
    if (password !== confirm) next.confirm = 'Passwords do not match';
    setErrors(next);
    if (showValidationFeedback(Object.values(next))) return;
    const done = await run(() => resetPassword(email.trim(), otp, password), "Couldn't reset the password");
    if (!done) {
      setOtp('');
      return;
    }
    setOtp(''); setPassword(''); setConfirm('');
    Alert.alert('Password updated', 'Please sign in with your new password.');
    router.replace('/signin');
  }

  const inputStyle = (key: string) => [styles.inputWrapper, errors[key] && styles.inputWrapperError];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <BackButton onPress={() => (step === 'reset' ? setStep('email') : router.back())} />
          <Text style={styles.brand}>Oeja SwasthSetu</Text>
        </View>

        <View style={styles.topSection}>
          <View style={styles.iconCircle}>
            <Ionicons name={step === 'email' ? 'key-outline' : 'shield-checkmark-outline'} size={28} color={colors.primary} />
          </View>
          <Text style={styles.title}>{step === 'email' ? 'Forgot password?' : 'Reset your password'}</Text>
          <Text style={styles.subtitle}>
            {step === 'email'
              ? "Enter your account email. We'll send a 6-digit code by SMS to the mobile number registered on it."
              : 'If an account exists for this email, a code was sent to its registered mobile number. Enter it with your new password.'}
          </Text>
        </View>

        <View style={styles.card}>
          {step === 'email' ? (
            <>
              <Text style={styles.label}>Email Address</Text>
              <View style={inputStyle('email')}>
                <Ionicons name="mail-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="name@example.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={setEmail} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
              </View>
              <FieldError message={errors.email} />
              <Button label="Send code" busy={busy} onPress={sendCode} />
            </>
          ) : (
            <>
              <Text style={styles.label}>6-digit code</Text>
              <View style={inputStyle('otp')}>
                <Ionicons name="keypad-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput
                  style={styles.input} placeholder="123456" placeholderTextColor={colors.placeholder} value={otp}
                  onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))} editable={!busy} keyboardType="number-pad"
                  maxLength={6} autoComplete="sms-otp" textContentType="oneTimeCode"
                />
              </View>
              <FieldError message={errors.otp} />

              <Text style={styles.label}>New password</Text>
              <View style={inputStyle('password')}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="New password" placeholderTextColor={colors.placeholder} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry={!showPassword} autoCapitalize="none" />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.placeholder} />
                </TouchableOpacity>
              </View>
              <FieldError message={errors.password} />
              <PasswordRequirements password={password} />

              <Text style={styles.label}>Confirm new password</Text>
              <View style={inputStyle('confirm')}>
                <Ionicons name="lock-closed-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="Repeat the password" placeholderTextColor={colors.placeholder} value={confirm} onChangeText={setConfirm} editable={!busy} secureTextEntry={!showPassword} autoCapitalize="none" />
              </View>
              <FieldError message={errors.confirm} />

              <Button label="Reset password" busy={busy} onPress={submitReset} />

              <TouchableOpacity onPress={sendCode} disabled={busy || seconds > 0} style={styles.resend} accessibilityRole="button">
                <Text style={styles.resendText}>
                  Didn't get a code? <Text style={styles.resendLink}>{seconds > 0 ? `Resend in 0:${String(seconds).padStart(2, '0')}` : 'Resend code'}</Text>
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <TouchableOpacity onPress={() => router.replace('/signin')} style={{ marginTop: 22 }} accessibilityRole="button">
          <Text style={styles.link}>Remembered it? <Text style={styles.linkBold}>Back to sign in</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Button({ label, busy, onPress }: { label: string; busy: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.button, busy && { opacity: 0.7 }]} onPress={onPress} disabled={busy} testID="form-submit" activeOpacity={0.85} accessibilityRole="button" accessibilityState={{ busy, disabled: busy }}>
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{label}</Text>}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: colors.background, paddingBottom: 30 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  backRow: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 13, color: colors.text, marginLeft: 2, fontWeight: '500' },
  brand: { fontSize: 16, fontWeight: '700', color: colors.primary },
  topSection: { alignItems: 'center', marginTop: 10, marginBottom: 20, paddingHorizontal: 28 },
  iconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 19 },
  card: { backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  label: { fontSize: 13, fontWeight: '600', color: colors.slate, marginBottom: 6, marginTop: 12 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.inputBg },
  inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
  button: { backgroundColor: colors.primary, marginTop: 22, paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  resend: { alignItems: 'center', marginTop: 16 },
  resendText: { fontSize: 13, color: colors.slate },
  resendLink: { color: colors.primary, fontWeight: '700' },
  link: { textAlign: 'center', fontSize: 13, color: colors.slate },
  linkBold: { color: colors.primary, fontWeight: '700' }
});
