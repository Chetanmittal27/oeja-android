import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgPhone, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

export function LabOrganizationScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [name, setName] = useState(data.organization.name);
    const [licenseNumber, setLicenseNumber] = useState(data.organization.licenseNumber);
    const [address, setAddress] = useState(data.organization.address);
    const [phone, setPhone] = useState(data.organization.phone);
    const [email, setEmail] = useState(data.organization.email);
    const [errors, setErrors] = useState<Errors>({});

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(name)) next.name = 'Lab name is required';
        if (!isRequired(licenseNumber)) next.licenseNumber = 'License/accreditation number is required';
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
        router.push('/partner/lab/services');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <PartnerHeader step={1} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <StepIntro icon="business-outline" title="Organization Details" subtitle="To begin your partnership with our healthcare network, please provide the legal details of your laboratory. This information will be used for verification and compliance checks." />

                <View style={styles.card}>
                    <Text style={styles.label}>Lab Name</Text>
                    <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
                        <Ionicons name="flask-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="e.g. Central Diagnostics Lab" placeholderTextColor={colors.placeholder} value={name} onChangeText={setName} />
                    </View>
                    <FieldError message={errors.name} />

                    <Text style={styles.label}>License/Accreditation Number</Text>
                    <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
                        <Ionicons name="shield-checkmark-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="Enter registration ID" placeholderTextColor={colors.placeholder} value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
                    </View>
                    <FieldError message={errors.licenseNumber} />

                    <Text style={styles.label}>Official Address</Text>
                    <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
                        <Ionicons name="location-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Street, Building, City, ZIP Code" placeholderTextColor={colors.placeholder} value={address} onChangeText={setAddress} multiline />
                    </View>
                    <FieldError message={errors.address} />

                    <Text style={styles.label}>Phone</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="+1 (555) 000-0000" placeholderTextColor={colors.placeholder} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Email</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="contact@labname.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <View style={styles.noticeBanner}>
                        <Ionicons name="information-circle-outline" size={14} color={colors.slate} />
                        <Text style={styles.noticeText}>All information provided will be encrypted and used only for the purpose of the laboratory registration process.</Text>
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
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    noticeBanner: { flexDirection: 'row', gap: 8, backgroundColor: colors.background, borderRadius: 10, padding: 12, marginTop: 18 },
    noticeText: { flex: 1, fontSize: 11.5, color: colors.muted, lineHeight: 16 },
});