import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useAuthStore } from '@/features/auth/store/authStore';
import { SIGN_IN_CODE_COOLDOWN_MS } from '@/features/auth/services/authService';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Platform, KeyboardAvoidingView, ActivityIndicator
} from 'react-native';
import { navigationRef } from '@/app/navigation/navigationRef';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import { BackButton } from '@/components/ui/BackButton';
import FieldError from '@/features/registration/components/FieldError';
import { isRequired, isValidEmail, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const logoImg = require('@/assets/images/oeja-logo.jpg');

const MAX_SIGN_IN_TRIES = 10;
const TRY_LOCK_MS = 5 * 60 * 1000;

export function EmailSignInScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const signInWithEmail = useAuthStore((state) => state.signInWithEmail);
  const [busy, setBusy] = useState(false);
  const [codeRetry, setCodeRetry] = useState<{ email: string; until: number }>();
  const [retrySeconds, setRetrySeconds] = useState(0);
  const failedTries = useRef(0);
  const inFlight = useRef(false); // blocks a double tap before React re-renders the disabled button
  const accountEmail = email.trim().toLowerCase();
  const waiting = codeRetry?.email === accountEmail && retrySeconds > 0;

  useEffect(() => {
    if (!codeRetry) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((codeRetry.until - Date.now()) / 1000));
      setRetrySeconds(remaining);
      if (!remaining) setCodeRetry(undefined);
    };
    update();
    const timer = setInterval(update, 250);
    return () => clearInterval(timer);
  }, [codeRetry]);

  const waitForCode = (delay: number) => {
    setRetrySeconds(Math.ceil(delay / 1000));
    setCodeRetry({ email: accountEmail, until: Date.now() + delay });
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(email)) next.email = 'Email is required';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    if (!isRequired(password)) next.password = 'Password is required';
    return next;
  };

  const handleSignIn = async () => {
    if (inFlight.current || (codeRetry?.email === accountEmail && codeRetry.until > Date.now())) return;
    const next = validate();
    setErrors(next);
    if (showValidationFeedback(Object.values(next))) return;

    inFlight.current = true;
    setBusy(true);
    try {
      // On success the auth store flips isAuthenticated and the navigator switches to the signed-in app.
      const result = await signInWithEmail(email.trim(), password);
      if (result.ok) {
        failedTries.current = 0;
        setPassword('');
        return;
      }
      if (result.reason === 'superseded') return;
      if (result.reason === 'staff_otp_required') {
        failedTries.current = 0;
        // Staff account: the code was sent. The password is wiped here and never kept.
        waitForCode(SIGN_IN_CODE_COOLDOWN_MS);
        setPassword('');
        if (navigationRef.isReady()) navigationRef.navigate('StaffOtp');
        return;
      }
      failedTries.current += 1;
      if (failedTries.current >= MAX_SIGN_IN_TRIES && !(result.retryAfterMs && result.retryAfterMs > 0)) {
        failedTries.current = 0;
        waitForCode(TRY_LOCK_MS);
        Alert.alert('Sign-in failed', 'Too many sign-in attempts. Please try again in 5 minutes.');
        return;
      }
      if (result.retryAfterMs && result.retryAfterMs > 0) {
        failedTries.current = 0;
        waitForCode(result.retryAfterMs);
        if (result.message) Alert.alert('Sign-in failed', result.message);
        return;
      }

      // Field-level errors from the server go under the matching inputs.
      const fields = result.fieldErrors ?? {};
      const serverErrors: Errors = {};
      if (fields.email) serverErrors.email = fields.email;
      if (fields.password) serverErrors.password = fields.password;
      if (hasErrors(serverErrors)) {
        setErrors(serverErrors);
        showValidationFeedback(Object.values(serverErrors));
        return;
      }
      if (result.reason === 'two_factor') setPassword('');
      Alert.alert('Sign-in failed', result.message);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const handleGoogleSignIn = () => {
    Alert.alert('Coming soon', 'Google sign-in is not connected yet. Please use your email and password.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <BackButton onPress={() => router.back()} />
          <Text style={styles.brand}>Oeja SwasthSetu</Text>
        </View>

        {/* Logo + Title */}
        <View style={styles.topSection}>
          <View style={styles.logoCircle}>
            <Image source={logoImg} style={styles.logoImage} contentFit="contain" />
          </View>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.welcomeSubtitle}>Sign in to your Oeja SwasthSetu account</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.label}>Email Address</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
            <Ionicons name="mail-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="name@example.com"
              placeholderTextColor={colors.placeholder}
              value={email}
              onChangeText={setEmail}
              editable={!busy}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>
          <FieldError message={errors.email} />

          <View style={styles.labelRow}>
            <Text style={styles.label}>Password</Text>
            <TouchableOpacity onPress={() => router.push('/forgot-password')} disabled={busy} accessibilityRole="link">
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
            <Ionicons name="lock-closed-outline" size={18} color={colors.placeholder} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={colors.placeholder}
              value={password}
              onChangeText={setPassword}
              editable={!busy}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.placeholder} />
            </TouchableOpacity>
          </View>
          <FieldError message={errors.password} />

          {/* Sign in button */}
          <TouchableOpacity
            style={[styles.signInButton, (busy || waiting) && { opacity: 0.7 }]}
            onPress={handleSignIn}
            testID="form-submit"
            disabled={busy || waiting}
            activeOpacity={0.85}
            accessibilityState={{ busy, disabled: busy || waiting }}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.signInButtonText}>{waiting ? `Try again in ${Math.floor(retrySeconds / 60)}:${String(retrySeconds % 60).padStart(2, '0')}` : 'Sign In'}</Text>
                {!waiting && <Ionicons name="arrow-forward" size={18} color="#fff" />}
              </>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social button */}
          <TouchableOpacity style={styles.socialButtonFull} onPress={handleGoogleSignIn}>
            <Ionicons name="logo-google" size={18} color="#EA4335" />
            <Text style={styles.socialText}>Continue with Google</Text>
          </TouchableOpacity>
        </View>

        {/* Create account */}
        <TouchableOpacity onPress={() => router.push('/create-account')}>
          <Text style={styles.link}>
            New to Oeja? <Text style={styles.linkBold}>Create account</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity accessibilityRole="link" onPress={() => navigationRef.navigate("Care")} disabled={busy}>
          <Text style={styles.link}>Use AskDoc as a guest</Text>
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Oeja SwasthSetu</Text>
          <View style={styles.footerLinks}>
            <Text style={styles.footerLinkText}>Privacy Policy</Text>
            <Text style={styles.footerDot}>·</Text>
            <Text style={styles.footerLinkText}>Terms of Service</Text>
            <Text style={styles.footerDot}>·</Text>
            <Text style={styles.footerLinkText}>Help Center</Text>
          </View>
          <Text style={styles.footerCopyright}>© 2026 Oeja SwasthSetu. All rights reserved.</Text>
        </View>
      </ScrollView>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: colors.background, paddingBottom: 30 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10,
  },
  backRow: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 13, color: colors.text, marginLeft: 2, fontWeight: '500' },
  brand: { fontSize: 16, fontWeight: '700', color: colors.primary },

  topSection: { alignItems: 'center', marginTop: 10, marginBottom: 20 },
  logoImage: { width: 44, height: 44 },
  logoCircle: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  welcomeTitle: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 4 },
  welcomeSubtitle: { fontSize: 13, color: colors.muted },

  card: {
    backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 20,
    padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10,
    elevation: 3,
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.slate, marginBottom: 6, marginTop: 12 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  forgotText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 12, backgroundColor: colors.inputBg,
  },
  inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },

  rememberRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  checkbox: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff,
    marginRight: 8, justifyContent: 'center', alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  rememberText: { fontSize: 13, color: colors.slate },

  signInButton: {
    flexDirection: 'row', backgroundColor: colors.primary, marginTop: 22,
    paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    gap: 8,
  },
  signInButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { fontSize: 12, color: colors.placeholder, marginHorizontal: 10 },

  socialButtonFull: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 13, gap: 8,
  },
  socialText: { fontSize: 14, fontWeight: '600', color: colors.slate },

  link: { textAlign: 'center', marginTop: 22, fontSize: 13, color: colors.slate },
  linkBold: { color: colors.primary, fontWeight: '700' },

  footer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  footerBrand: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 8 },
  footerLinks: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  footerLinkText: { fontSize: 11, color: colors.muted },
  footerDot: { fontSize: 11, color: colors.trackOff, marginHorizontal: 6 },
  footerCopyright: { fontSize: 10, color: colors.placeholder, textAlign: 'center' },
});
