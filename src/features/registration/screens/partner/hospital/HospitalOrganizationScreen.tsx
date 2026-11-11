import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import SegmentedControl from '@/features/registration/components/partner/SegmentedControl';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgPhone, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

const FACILITY_TYPES = ['Hospital', 'Clinic', 'Multi-specialty'] as const;

export function HospitalOrganizationScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [facilityType, setFacilityType] = useState<typeof FACILITY_TYPES[number]>(data.facilityType);
    const [name, setName] = useState(data.organization.name);
    const [licenseNumber, setLicenseNumber] = useState(data.organization.licenseNumber);
    const [address, setAddress] = useState(data.organization.address);
    const [phone, setPhone] = useState(data.organization.phone);
    const [email, setEmail] = useState(data.organization.email);
    const [errors, setErrors] = useState<Errors>({});

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(name)) next.name = 'Hospital/Clinic name is required';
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
        updateData({ facilityType, organization: { name, licenseNumber, address, phone, email } });
        router.push('/partner/hospital/facilities');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <PartnerHeader step={1} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>Organization Details</Text>
                <Text style={styles.subtitle}>Please provide the primary legal and contact information for your medical facility to begin the verification process.</Text>

                <View style={styles.card}>
                    <Text style={styles.label}>Facility Type</Text>
                    <SegmentedControl options={[...FACILITY_TYPES]} value={facilityType} onChange={(v) => setFacilityType(v as typeof FACILITY_TYPES[number])} />

                    <Text style={styles.label}>Hospital/Clinic Name</Text>
                    <View style={[styles.inputWrapper, errors.name && styles.inputWrapperError]}>
                        <TextInput style={styles.input} placeholder="Enter full legal name" placeholderTextColor={colors.placeholder} value={name} onChangeText={setName} />
                    </View>
                    <FieldError message={errors.name} />

                    <Text style={styles.label}>License Number</Text>
                    <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
                        <TextInput style={styles.input} placeholder="Reg. No. / License ID" placeholderTextColor={colors.placeholder} value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
                    </View>
                    <FieldError message={errors.licenseNumber} />

                    <Text style={styles.label}>Official Address</Text>
                    <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
                        <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Building, Street, Area, City, Zip Code" placeholderTextColor={colors.placeholder} value={address} onChangeText={setAddress} multiline />
                    </View>
                    <FieldError message={errors.address} />

                    <Text style={styles.label}>Official Phone</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="+1 000 000 000" placeholderTextColor={colors.placeholder} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Official Email</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="contact@hospital.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <View style={styles.noticeBanner}>
                        <Ionicons name="shield-checkmark-outline" size={18} color={colors.success} />
                        <Text style={styles.noticeText}>Your information is encrypted and only used for identity verification purposes.</Text>
                    </View>
                </View>
            </ScrollView>
            <PartnerFooter onSaveDraft={() => { }} onContinue={handleNext} />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    noticeBanner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.successLight, borderRadius: 12, padding: 14, marginTop: 20 },
    noticeText: { flex: 1, fontSize: 12, color: colors.success, lineHeight: 17, fontWeight: '600' },
});