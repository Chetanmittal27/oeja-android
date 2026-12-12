import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgMobile, isValidOrgName, isValidLicenseNumber, isValidAddress, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

export function AmbulanceOrganizationScreen() {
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
        else if (!isValidOrgName(name)) next.name = 'Enter a valid name (2-150 characters)';
        if (!isRequired(licenseNumber)) next.licenseNumber = 'License number is required';
        else if (!isValidLicenseNumber(licenseNumber)) next.licenseNumber = 'Use 3-60 letters, digits, spaces or - / . #';
        if (!isRequired(address)) next.address = 'Official address is required';
        else if (!isValidAddress(address)) next.address = 'Address must be 3-300 characters';
        if (!isRequired(phone)) next.phone = 'Phone number is required';
        else if (!isValidOrgMobile(phone)) next.phone = 'Enter a valid 10-digit mobile number (starting 6-9)';
        if (!isRequired(email)) next.email = 'Email is required';
        else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
        return next;
    };

    /** Check one field when the user leaves it; typing clears its message. */
    const blur = (key: string) => setErrors((prev) => ({ ...prev, [key]: validate()[key] ?? '' }));
    const edit = (key: string, set: (v: string) => void) => (v: string) => {
        set(v);
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ organization: { name: name.trim(), licenseNumber: licenseNumber.trim(), address: address.trim(), phone: phone.trim(), email: email.trim() } });
        router.push('/partner/ambulance/fleet-details');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader step={1} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <Text style={styles.eyebrow}>Registration Process</Text>
                <StepIntro icon="business-outline" title="Organization/Owner Details" subtitle="Please provide the legal documentation and contact information for your ambulance service provider to begin the verification process." />

                <View style={styles.card}>
                    <Text style={styles.label}>Service Name</Text>
                    <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
                        <Ionicons name="medkit-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="e.g. RapidCare Medics" placeholderTextColor={colors.placeholder} value={name} onChangeText={edit("name", setName)} onBlur={() => blur("name")} maxLength={150} autoCapitalize="words" />
                    </View>
                    <FieldError message={errors.name} />

                    <Text style={styles.label}>License Number</Text>
                    <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
                        <Ionicons name="briefcase-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="State Issued ID" placeholderTextColor={colors.placeholder} value={licenseNumber} onChangeText={edit("licenseNumber", setLicenseNumber)} onBlur={() => blur("licenseNumber")} maxLength={60} autoCapitalize="characters" />
                    </View>
                    <FieldError message={errors.licenseNumber} />

                    <Text style={styles.label}>Official Address</Text>
                    <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
                        <Ionicons name="location-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Street, Building, City, State, ZIP" placeholderTextColor={colors.placeholder} value={address} onChangeText={edit("address", setAddress)} onBlur={() => blur("address")} maxLength={300} multiline />
                    </View>
                    <FieldError message={errors.address} />

                    <Text style={styles.label}>Phone Number</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="98110 00047" placeholderTextColor={colors.placeholder} value={phone} onChangeText={edit("phone", (v) => setPhone(v.replace(/[^0-9+\s\-()]/g, "")))} onBlur={() => blur("phone")} maxLength={18} keyboardType="phone-pad" />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Official Email</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="contact@service.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={edit("email", setEmail)} onBlur={() => blur("email")} maxLength={254} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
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
                    <Ionicons name="headset-outline" size={22} color={colors.primary} />
                    <Text style={styles.supportTitle}>Need assistance?</Text>
                    <Text style={styles.supportText}>Our partner onboarding team is available 24/7.</Text>
                    <TouchableOpacity style={styles.supportButton}>
                        <Text style={styles.supportButtonText}>Contact Support</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
            <PartnerFooter onContinue={handleNext} />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    eyebrow: { fontSize: 11, fontWeight: '700', color: colors.success, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3, marginBottom: 14 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    whyBanner: { backgroundColor: colors.primary, borderRadius: 16, padding: 18, marginBottom: 14 },
    whyTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 6 },
    whyText: { fontSize: 12, color: colors.surfaceMuted, lineHeight: 17, marginBottom: 10 },
    whyRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    whyRowText: { fontSize: 11.5, color: colors.surfaceMuted },
    supportCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, alignItems: 'center' },
    supportTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 8 },
    supportText: { fontSize: 12, color: colors.muted, marginTop: 4, marginBottom: 14 },
    supportButton: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 22 },
    supportButtonText: { fontSize: 13, fontWeight: '700', color: colors.primary },
});
