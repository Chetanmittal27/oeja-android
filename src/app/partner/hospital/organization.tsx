import { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import SegmentedControl from '@/components/partner/SegmentedControl';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';
import { isRequired, isValidEmail, isValidOrgPhone, Errors, hasErrors } from '@/utils/validation';

const FACILITY_TYPES = ['Hospital', 'Clinic', 'Multi-specialty'] as const;

export default function HospitalOrganization() {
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
                        <TextInput style={styles.input} placeholder="Enter full legal name" placeholderTextColor="#aaa" value={name} onChangeText={setName} />
                    </View>
                    <FieldError message={errors.name} />

                    <Text style={styles.label}>License Number</Text>
                    <View style={[styles.inputWrapper, errors.licenseNumber && styles.inputWrapperError]}>
                        <TextInput style={styles.input} placeholder="Reg. No. / License ID" placeholderTextColor="#aaa" value={licenseNumber} onChangeText={setLicenseNumber} autoCapitalize="characters" />
                    </View>
                    <FieldError message={errors.licenseNumber} />

                    <Text style={styles.label}>Official Address</Text>
                    <View style={[styles.inputWrapper, errors.address && styles.inputWrapperError]}>
                        <TextInput style={[styles.input, { minHeight: 60 }]} placeholder="Building, Street, Area, City, Zip Code" placeholderTextColor="#aaa" value={address} onChangeText={setAddress} multiline />
                    </View>
                    <FieldError message={errors.address} />

                    <Text style={styles.label}>Official Phone</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="+1 000 000 000" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Official Email</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="contact@hospital.com" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <View style={styles.noticeBanner}>
                        <Ionicons name="shield-checkmark-outline" size={18} color="#0F9D6C" />
                        <Text style={styles.noticeText}>Your information is encrypted and only used for identity verification purposes.</Text>
                    </View>
                </View>
            </ScrollView>
            <PartnerFooter onSaveDraft={() => { }} onContinue={handleNext} />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#F4F7FB' },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
    subtitle: { fontSize: 13, color: '#888', marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
    inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
    noticeBanner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#EAF8F2', borderRadius: 12, padding: 14, marginTop: 20 },
    noticeText: { flex: 1, fontSize: 12, color: '#3a6b57', lineHeight: 17, fontWeight: '600' },
});
