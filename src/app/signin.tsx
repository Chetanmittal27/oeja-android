import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Platform, KeyboardAvoidingView
} from 'react-native';
import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import SuccessModal from '@/components/SuccessModal';
import FieldError from '@/components/FieldError';
import { isRequired, isValidEmail, Errors, hasErrors } from '@/utils/validation';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    (async () => {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
    })();
  }, []);

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(email)) next.email = 'Email is required';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    if (!isRequired(password)) next.password = 'Password is required';
    return next;
  };

  const handleSignIn = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;

    // TODO: connect to your backend auth API here
    console.log('Sign in with', email, password, remember);
    setShowSuccess(true);
  };

  const handleBiometricSignIn = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Sign in to SwasthSetu',
      fallbackLabel: 'Use password instead',
    });

    if (result.success) {
      // TODO: exchange biometric success for a stored token / session with your backend
      console.log('Biometric sign-in success');
      setShowSuccess(true);
    } else {
      Alert.alert('Authentication failed', 'Please try again or use your password.');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backRow}>
            <Ionicons name="chevron-back" size={18} color="#1a1a2e" />
            <Text style={styles.backText}>Back to Home</Text>
          </TouchableOpacity>
          <Text style={styles.brand}>Swasthsetu</Text>
        </View>

        {/* Logo + Title */}
        <View style={styles.topSection}>
          <View style={styles.logoCircle}>
            <Ionicons name="medkit-outline" size={28} color="#0047AB" />
          </View>
          <Text style={styles.welcomeTitle}>Welcome Back</Text>
          <Text style={styles.welcomeSubtitle}>Sign in to your Swasthsetu account</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.label}>Email Address</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
            <Ionicons name="mail-outline" size={18} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="name@example.com"
              placeholderTextColor="#aaa"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>
          <FieldError message={errors.email} />

          <View style={styles.labelRow}>
            <Text style={styles.label}>Password</Text>
            <TouchableOpacity
              onPress={() =>
                Alert.alert('Coming soon', 'Password reset will be available soon.')
              }>
              <Text style={styles.forgotText}>Forgot?</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
            <Ionicons name="lock-closed-outline" size={18} color="#999" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor="#aaa"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#999" />
            </TouchableOpacity>
          </View>
          <FieldError message={errors.password} />

          {/* Remember me */}
          <TouchableOpacity style={styles.rememberRow} onPress={() => setRemember(!remember)}>
            <View style={[styles.checkbox, remember && styles.checkboxChecked]}>
              {remember && <Ionicons name="checkmark" size={13} color="#fff" />}
            </View>
            <Text style={styles.rememberText}>Remember for 30 days</Text>
          </TouchableOpacity>

          {/* Sign in button */}
          <TouchableOpacity style={styles.signInButton} onPress={handleSignIn} activeOpacity={0.85}>
            <Text style={styles.signInButtonText}>Sign In</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>

          {/* Biometric option */}
          {biometricAvailable && (
            <TouchableOpacity style={styles.biometricButton} onPress={handleBiometricSignIn}>
              <Ionicons name="finger-print-outline" size={20} color="#0047AB" />
              <Text style={styles.biometricText}>
                Sign in with {Platform.OS === 'ios' ? 'Face/Touch ID' : 'Fingerprint'}
              </Text>
            </TouchableOpacity>
          )}

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Social button */}
          <TouchableOpacity style={styles.socialButtonFull}>
            <Ionicons name="logo-google" size={18} color="#EA4335" />
            <Text style={styles.socialText}>Continue with Google</Text>
          </TouchableOpacity>
        </View>

        {/* Create account */}
        <TouchableOpacity onPress={() => router.push('/create-account')}>
          <Text style={styles.link}>
            New to Swasthsetu? <Text style={styles.linkBold}>Create account</Text>
          </Text>
        </TouchableOpacity>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerBrand}>Swasthsetu</Text>
          <View style={styles.footerLinks}>
            <Text style={styles.footerLinkText}>Privacy Policy</Text>
            <Text style={styles.footerDot}>·</Text>
            <Text style={styles.footerLinkText}>Terms of Service</Text>
            <Text style={styles.footerDot}>·</Text>
            <Text style={styles.footerLinkText}>Help Center</Text>
          </View>
          <Text style={styles.footerCopyright}>© 2024 Swasthsetu Healthcare. All rights reserved.</Text>
        </View>
      </ScrollView>

      <SuccessModal
        visible={showSuccess}
        title="Login Successful!"
        message="Welcome back to Swasthsetu. You're all set to continue."
        buttonText="Continue"
        onClose={() => setShowSuccess(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: '#F4F7FB', paddingBottom: 30 },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 55, paddingBottom: 10,
  },
  backRow: { flexDirection: 'row', alignItems: 'center' },
  backText: { fontSize: 13, color: '#1a1a2e', marginLeft: 2, fontWeight: '500' },
  brand: { fontSize: 16, fontWeight: '700', color: '#0047AB' },

  topSection: { alignItems: 'center', marginTop: 10, marginBottom: 20 },
  logoCircle: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff',
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  welcomeTitle: { fontSize: 24, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  welcomeSubtitle: { fontSize: 13, color: '#777' },

  card: {
    backgroundColor: '#fff', marginHorizontal: 20, borderRadius: 20,
    padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10,
    elevation: 3,
  },
  label: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 6, marginTop: 12 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  forgotText: { fontSize: 12, color: '#0047AB', fontWeight: '600' },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec',
    borderRadius: 12, paddingHorizontal: 12, backgroundColor: '#FAFBFC',
  },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  inputIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },

  rememberRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  checkbox: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc',
    marginRight: 8, justifyContent: 'center', alignItems: 'center',
  },
  checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  rememberText: { fontSize: 13, color: '#555' },

  signInButton: {
    flexDirection: 'row', backgroundColor: '#0047AB', marginTop: 22,
    paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    gap: 8,
  },
  signInButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  biometricButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: 12, paddingVertical: 13, borderRadius: 14, gap: 8,
    borderWidth: 1.5, borderColor: '#0047AB',
  },
  biometricText: { color: '#0047AB', fontSize: 14, fontWeight: '600' },

  dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 16 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#eee' },
  dividerText: { fontSize: 12, color: '#999', marginHorizontal: 10 },

  socialButtonFull: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 12, paddingVertical: 13, gap: 8,
  },
  socialText: { fontSize: 14, fontWeight: '600', color: '#333' },

  link: { textAlign: 'center', marginTop: 22, fontSize: 13, color: '#666' },
  linkBold: { color: '#0047AB', fontWeight: '700' },

  footer: { alignItems: 'center', marginTop: 40, paddingHorizontal: 20 },
  footerBrand: { fontSize: 15, fontWeight: '700', color: '#0047AB', marginBottom: 8 },
  footerLinks: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  footerLinkText: { fontSize: 11, color: '#888' },
  footerDot: { fontSize: 11, color: '#ccc', marginHorizontal: 6 },
  footerCopyright: { fontSize: 10, color: '#aaa', textAlign: 'center' },
});