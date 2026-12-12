import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Image, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgMobile, isValidOrgName, isValidLicenseNumber, isValidAddress, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

export function PharmacyOrganizationScreen() {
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
        else if (!isValidOrgName(name)) next.name = 'Enter a valid name (2-150 characters)';
        if (!isRequired(licenseNumber)) next.licenseNumber = 'Drug license number is required';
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
        router.push('/partner/pharmacy/services');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader step={1} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <View style={styles.introCard}>
                    <Text style={styles.introTitle}>Pharmacy Registration</Text>
                    <Text style={styles.introText}>
                        Welcome to our healthcare network. Registering your pharmacy allows you to sync prescriptions, manage
                        inventory digitally, and serve patients more efficiently through our integrated platform.
                    </Text>

                    <View style={styles.benefitRow}>
                        <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.benefitTitle}>Secure Verification</Text>
                            <Text style={styles.benefitText}>We verify all drug licenses for compliance.</Text>
                        </View>
                    </View>
                    <View style={styles.benefitRow}>
                        <Ionicons name="flash-outline" size={20} color={colors.success} />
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
                        <TextInput style={styles.input} placeholder="Enter legal business name" placeholderTextColor={colors.placeholder} value={name} onChangeText={edit("name", setName)} onBlur={() => blur("name")} maxLength={150} autoCapitalize="words" />
                    </View>
                    <FieldError message={errors.name} />

                    <Text style={styles.label}>Drug License Number</Text>
                    <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
                        <TextInput style={styles.input} placeholder="DL-XXXX-XXXXXX" placeholderTextColor={colors.placeholder} value={licenseNumber} onChangeText={edit("licenseNumber", setLicenseNumber)} onBlur={() => blur("licenseNumber")} maxLength={60} autoCapitalize="characters" autoCorrect={false} />
                    </View>
                    <FieldError message={errors.licenseNumber} />

                    <Text style={styles.label}>Official Address</Text>
                    <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
                        <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Street name, Building, Area, City" placeholderTextColor={colors.placeholder} value={address} onChangeText={edit("address", setAddress)} onBlur={() => blur("address")} maxLength={300} multiline />
                    </View>
                    <FieldError message={errors.address} />

                    <Text style={styles.label}>Phone</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="98110 00047" placeholderTextColor={colors.placeholder} value={phone} onChangeText={edit("phone", (v) => setPhone(v.replace(/[^0-9+\s\-()]/g, "")))} onBlur={() => blur("phone")} maxLength={18} keyboardType="phone-pad" />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Email</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="contact@pharmacy.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={edit("email", setEmail)} onBlur={() => blur("email")} maxLength={254} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <View style={styles.noticeBanner}>
                        <Ionicons name="information-circle-outline" size={14} color={colors.slate} />
                        <Text style={styles.noticeText}>Please ensure all details match your official registration documents to avoid delays.</Text>
                    </View>
                </View>
            </ScrollView>
            <PartnerFooter onContinue={handleNext} />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    introCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    introTitle: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: 8 },
    introText: { fontSize: 13, color: colors.slate, lineHeight: 19, marginBottom: 16 },
    benefitRow: { flexDirection: 'row', gap: 10, marginBottom: 12, alignItems: 'flex-start' },
    benefitTitle: { fontSize: 13, fontWeight: '700', color: colors.text },
    benefitText: { fontSize: 12, color: colors.muted },
    heroImage: { height: 130, borderRadius: 14, backgroundColor: colors.primary, marginTop: 8, justifyContent: 'flex-end', padding: 14 },
    heroText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 6 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    noticeBanner: { flexDirection: 'row', gap: 8, backgroundColor: colors.background, borderRadius: 10, padding: 12, marginTop: 18 },
    noticeText: { flex: 1, fontSize: 11.5, color: colors.muted, lineHeight: 16, fontStyle: 'italic' },
});
