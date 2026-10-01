import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgPhone, Errors, hasErrors } from '@/utils/validation';

export default function PharmacyOrganization() {
  const { data, updateData } = usePartnerRegistration();
  const [name, setName] = useState(data.organization.name);
  const [licenseNumber, setLicenseNumber] = useState(data.organization.licenseNumber);
  const [address, setAddress] = useState(data.organization.address);
  const [phone, setPhone] = useState(data.organization.phone);
  const [email, setEmail] = useState(data.organization.email);
  const [errors, setErrors] = useState<Errors>({});

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(name)) next.name = 'Pharmacy name is required';
    if (!isRequired(licenseNumber)) next.licenseNumber = 'Drug license number is required';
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
    router.push('/partner/pharmacy/services');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <PartnerHeader step={1} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>Pharmacy Registration</Text>
          <Text style={styles.introText}>
            Welcome to our healthcare network. Registering your pharmacy allows you to sync prescriptions, manage
            inventory digitally, and serve patients more efficiently through our integrated platform.
          </Text>

          <View style={styles.benefitRow}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#0047AB" />
            <View style={{ flex: 1 }}>
              <Text style={styles.benefitTitle}>Secure Verification</Text>
              <Text style={styles.benefitText}>We verify all drug licenses for compliance.</Text>
            </View>
          </View>
          <View style={styles.benefitRow}>
            <Ionicons name="flash-outline" size={20} color="#0F9D6C" />
            <View style={{ flex: 1 }}>
              <Text style={styles.benefitTitle}>Quick Approval</Text>
              <Text style={styles.benefitText}>Most applications are processed within 48 hours.</Text>
            </View>
          </View>

          <View style={styles.heroImage}>
            <Text style={styles.heroText}>Digital Care for Every Patient</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Organization Details</Text>

          <Text style={styles.label}>Pharmacy Name</Text>
          <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
            <TextInput style={styles.input} placeholder="Enter legal business name" placeholderTextColor="#aaa" value={name} onChangeText={setName} />
          </View>
          <FieldError message={errors.name} />

          <Text style={styles.label}>Drug License Number</Text>
          <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
            <TextInput style={styles.input} placeholder="DL-XXXX-XXXXXX" placeholderTextColor="#aaa" value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
          </View>
          <FieldError message={errors.licenseNumber} />

          <Text style={styles.label}>Official Address</Text>
          <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
            <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Street name, Building, Area, City" placeholderTextColor="#aaa" value={address} onChangeText={setAddress} multiline />
          </View>
          <FieldError message={errors.address} />

          <Text style={styles.label}>Phone</Text>
          <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
            <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="+1 000 000 0000" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          </View>
          <FieldError message={errors.phone} />

          <Text style={styles.label}>Email</Text>
          <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
            <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="contact@pharmacy.com" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </View>
          <FieldError message={errors.email} />

          <View style={styles.noticeBanner}>
            <Ionicons name="information-circle-outline" size={14} color="#666" />
            <Text style={styles.noticeText}>Please ensure all details match your official registration documents to avoid delays.</Text>
          </View>
        </View>
      </ScrollView>
      <PartnerFooter onSaveDraft={() => {}} onContinue={handleNext} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  introCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  introTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 8 },
  introText: { fontSize: 13, color: '#666', lineHeight: 19, marginBottom: 16 },
  benefitRow: { flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'flex-start' },
  benefitTitle: { fontSize: 13, fontWeight: '700', color: '#1a1a2e' },
  benefitText: { fontSize: 12, color: '#888' },
  heroImage: { height: 130, borderRadius: 14, backgroundColor: '#0047AB', marginTop: 8, justifyContent: 'flex-end', padding: 14 },
  heroText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  title: { fontSize: 18, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  noticeBanner: { flexDirection: 'row', gap: 8, backgroundColor: '#F4F7FB', borderRadius: 10, padding: 12, marginTop: 18 },
  noticeText: { flex: 1, fontSize: 11.5, color: '#777', lineHeight: 16, fontStyle: 'italic' },
});