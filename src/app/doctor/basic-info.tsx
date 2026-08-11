import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import FormFooter from '@/components/FormFooter';
import FieldError from '@/components/FieldError';
import PasswordRequirements from '@/components/PasswordRequirements';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';
import { isRequired, isValidEmail, isValidPhone, isValidPassword, Errors, hasErrors } from '@/utils/validation';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];

export default function DoctorBasicInfo() {
  const { data, updateData } = useDoctorRegistration();
  const [firstName, setFirstName] = useState(data.firstName);
  const [lastName, setLastName] = useState(data.lastName);
  const [email, setEmail] = useState(data.email);
  const [phone, setPhone] = useState(data.phone);
  const [password, setPassword] = useState(data.password);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(firstName)) next.firstName = 'First name is required';
    if (!isRequired(lastName)) next.lastName = 'Last name is required';
    if (!isRequired(email)) next.email = 'Email is required';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    if (!isRequired(phone)) next.phone = 'Phone number is required';
    else if (!isValidPhone(phone)) next.phone = 'Enter a valid 10-digit mobile number';
    if (!isRequired(password)) next.password = 'Password is required';
    else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ firstName, lastName, email, phone, password });
    router.push('/doctor/professional-details');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <StepProgress steps={STEPS} currentStep={1} />
        <View style={styles.card}>
          <Text style={styles.stepLabel}>Step 1 of 4</Text>
          <Text style={styles.title}>Basic Information</Text>
          <Text style={styles.subtitle}>Tell us a little about yourself to get started</Text>

          <Text style={styles.label}>First name</Text>
          <View style={[styles.inputWrapper, errors.firstName && styles.inputWrapperError]}>
            <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="John" placeholderTextColor="#aaa" value={firstName} onChangeText={setFirstName} />
          </View>
          <FieldError message={errors.firstName} />

          <Text style={styles.label}>Last name</Text>
          <View style={[styles.inputWrapper, errors.lastName && styles.inputWrapperError]}>
            <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="Doe" placeholderTextColor="#aaa" value={lastName} onChangeText={setLastName} />
          </View>
          <FieldError message={errors.lastName} />

          <Text style={styles.label}>Email address</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
            <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="john@example.com" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </View>
          <FieldError message={errors.email} />

          <Text style={styles.label}>Phone number</Text>
          <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
            <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="9876543210" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
          </View>
          <FieldError message={errors.phone} />

          <Text style={styles.label}>Password</Text>
          <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
            <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.input}
              placeholder="Create a strong password"
              placeholderTextColor="#aaa"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#999" />
            </TouchableOpacity>
          </View>
          <FieldError message={errors.password} />
          <PasswordRequirements password={password} />

          <TouchableOpacity onPress={() => router.push('/signin')}>
            <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <FormFooter showBack onBack={() => router.back()} onNext={handleNext} nextLabel="Next step" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  subtitle: { fontSize: 12.5, color: '#888', marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  link: { textAlign: 'center', marginTop: 20, fontSize: 13, color: '#666' },
  linkBold: { color: '#0047AB', fontWeight: '700' },
});