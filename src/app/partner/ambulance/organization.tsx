import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgPhone, Errors, hasErrors } from '@/utils/validation';

export default function AmbulanceOrganization() {
  const { data, updateData } = usePartnerRegistration();
  const [name, setName] = useState(data.organization.name);
  const [licenseNumber, setLicenseNumber] = useState(data.organization.licenseNumber);
  const [address, setAddress] = useState(data.organization.address);
  const [phone, setPhone] = useState(data.organization.phone);
  const [email, setEmail] = useState(data.organization.email);
  const [errors, setErrors] = useState<Errors>({});

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(name)) next.name = 'Service name is required';
    if (!isRequired(licenseNumber)) next.licenseNumber = 'License number is required';
    if (!isRequired(address)) next.address = 'Official address is required';
    if (!isRequired(phone)) next.phone = 'Phone number is required';
    else if (!isValidOrgPhone(phone)) next.phone = 'Enter a valid phone number';
    if (!isRequired(email)) next.email = 'Email is required';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ organization: { name, licenseNumber, address, phone, email } });
    router.push('/partner/ambulance/fleet-details');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PartnerHeader step={1} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>Registration Process</Text>
        <Text style={styles.title}>Organization/Owner Details</Text>
        <Text style={styles.subtitle}>Please provide the legal documentation and contact information for your ambulance service provider to begin the verification process.</Text>

        <View style={styles.card}>
          <Text style={styles.label}>Service Name</Text>
          <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
            <Ionicons name="medkit-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. RapidCare Medics" placeholderTextColor="#aaa" value={name} onChangeText={setName} />
          </View>
          <FieldError message={errors.name} />

          <Text style={styles.label}>License Number</Text>
          <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
            <Ionicons name="briefcase-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="State Issued ID" placeholderTextColor="#aaa" value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
          </View>
          <FieldError message={errors.licenseNumber} />

          <Text style={styles.label}>Official Address</Text>
          <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
            <Ionicons name="location-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Street, Building, City, State, ZIP" placeholderTextColor="#aaa" value={address} onChangeText={setAddress} multiline />
          </View>
          <FieldError message={errors.address} />

          <Text style={styles.label}>Phone Number</Text>
          <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
            <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="+1 (555) 000-0000" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          </View>
          <FieldError message={errors.phone} />

          <Text style={styles.label}>Official Email</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
            <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="contact@service.com" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </View>
          <FieldError message={errors.email} />
        </View>

        <View style={styles.whyBanner}>
          <Text style={styles.whyTitle}>Why this info?</Text>
          <Text style={styles.whyText}>Verification ensures all ambulance partners meet regional healthcare standards. Your details are encrypted and only used for accreditation.</Text>
          {['ISO 27001 Secure Data', 'HIPAA Compliant Records'].map((line) => (
            <View key={line} style={styles.whyRow}>
              <Ionicons name="checkmark-circle-outline" size={13} color="#fff" />
              <Text style={styles.whyRowText}>{line}</Text>
            </View>
          ))}
        </View>

        <View style={styles.supportCard}>
          <Ionicons name="headset-outline" size={22} color="#0047AB" />
          <Text style={styles.supportTitle}>Need assistance?</Text>
          <Text style={styles.supportText}>Our partner onboarding team is available 24/7.</Text>
          <TouchableOpacity style={styles.supportButton}>
            <Text style={styles.supportButtonText}>Contact Support</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <PartnerFooter onSaveDraft={() => {}} onContinue={handleNext} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  eyebrow: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, marginBottom: 14 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  whyBanner: { backgroundColor: '#0047AB', borderRadius: 16, padding: 18, marginBottom: 14 },
  whyTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 6 },
  whyText: { fontSize: 12, color: '#EAF1FB', lineHeight: 17, marginBottom: 10 },
  whyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  whyRowText: { fontSize: 11.5, color: '#EAF1FB' },
  supportCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, alignItems: 'center' },
  supportTitle: { fontSize: 14, fontWeight: '700', color: '#1a1a2e', marginTop: 8 },
  supportText: { fontSize: 12, color: '#888', marginTop: 4, marginBottom: 14 },
  supportButton: { borderWidth: 1.5, borderColor: '#0047AB', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 22 },
  supportButtonText: { fontSize: 13, fontWeight: '700', color: '#0047AB' },
});