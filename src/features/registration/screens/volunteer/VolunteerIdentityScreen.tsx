import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import FieldError from '@/features/registration/components/FieldError';
import DocumentUploadBox from '@/features/registration/components/volunteer/DocumentUploadBox';
import { useVolunteerRegistration } from '@/features/registration/context/VolunteerRegistrationContext';
import { isRequired, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

const DOCUMENT_FIELDS = [
    { key: 'governmentIdFront', title: 'Government ID (Front)', subtitle: 'JPEG, PNG or PDF (Max 5MB)', icon: 'card-outline' as const },
    { key: 'governmentIdBack', title: 'Government ID (Back)', subtitle: 'JPEG, PNG or PDF (Max 5MB)', icon: 'id-card-outline' as const },
];

export function VolunteerIdentityScreen() {
    const { data, updateData } = useVolunteerRegistration();
    const [documents, setDocuments] = useState<Record<string, string | null>>(data.documents);
    const [idNumber, setIdNumber] = useState(data.idNumber);
    const [selfie, setSelfie] = useState<string | null>(data.selfie);
    const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Errors>({});
    const [error, setError] = useState('');

    const takeSelfie = async () => {
        try {
            const permission = await ImagePicker.requestCameraPermissionsAsync();
            if (!permission.granted) {
                setError('Camera permission is required to take a selfie.');
                return;
            }
            const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], cameraType: ImagePicker.CameraType.front, quality: 0.8 });
            if (!result.canceled && result.assets?.[0]) {
                const asset = result.assets[0];
                setSelfie(asset.fileName ?? asset.uri.split('/').pop() ?? 'selfie.jpg');
                setError('');
            }
        } catch {
            setError('Something went wrong while opening the camera. Please try again.');
        }
    };

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(idNumber)) next.idNumber = 'Aadhar / ID number is required';
        else if (!/^\d{12}$/.test(idNumber.trim())) next.idNumber = 'Enter a valid 12-digit number';
        return next;
    };

    const handleNext = () => {
        const missing: Record<string, boolean> = {};
        DOCUMENT_FIELDS.forEach((f) => {
            if (!documents[f.key]) missing[f.key] = true;
        });

        const nextErrors = validate();
        setErrors(nextErrors);

        if (Object.keys(missing).length > 0 || !selfie || hasErrors(nextErrors)) {
            setFieldErrors(missing);
            if (Object.keys(missing).length > 0 || !selfie) {
                setError('Please complete document upload and selfie verification to continue');
            }
            return;
        }

        setError('');
        updateData({ documents, idNumber, selfie });
        router.push('/volunteer/review');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader title="Volunteer Registration" step={2} totalSteps={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>Identity & Verification</Text>
                <Text style={styles.subtitle}>Please provide valid identification to ensure a secure volunteer network.</Text>

                {!!error && (
                    <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle-outline" size={16} color={colors.dangerDark} />
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Document Upload</Text>

                    {DOCUMENT_FIELDS.map((f) => (
                        <DocumentUploadBox
                            key={f.key}
                            icon={f.icon}
                            title={f.title}
                            subtitle={f.subtitle}
                            value={documents[f.key] ?? null}
                            error={fieldErrors[f.key]}
                            onPicked={(name) => {
                                setDocuments((prev) => ({ ...prev, [f.key]: name }));
                                setFieldErrors((prev) => ({ ...prev, [f.key]: false }));
                                setError('');
                            }}
                            onError={setError}
                        />
                    ))}

                    <Text style={styles.label}>Aadhar / ID Number</Text>
                    <View style={[styles.inputWrapper, errors.idNumber && styles.inputWrapperError]}>
                        <Ionicons name="lock-closed-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.input}
                            placeholder="Enter your 12-digit number"
                            placeholderTextColor={colors.placeholder}
                            value={idNumber}
                            onChangeText={setIdNumber}
                            keyboardType="number-pad"
                            maxLength={12}
                        />
                    </View>
                    <FieldError message={errors.idNumber} />

                    <View style={styles.privacyBanner}>
                        <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
                        <Text style={styles.privacyText}>Your data is encrypted and used only for verification purposes in accordance with our strict privacy policies.</Text>
                    </View>
                </View>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Selfie Verification</Text>
                    <Text style={styles.cardSubtitle}>We need a quick selfie to match against your uploaded ID document. Ensure you are in a well-lit area.</Text>

                    <TouchableOpacity style={[styles.selfieBtn, selfie && styles.selfieBtnFilled]} onPress={takeSelfie} activeOpacity={0.85}>
                        <Ionicons name={selfie ? 'checkmark-circle' : 'camera-outline'} size={18} color="#fff" />
                        <Text style={styles.selfieBtnText}>{selfie ? 'Selfie Captured' : 'Take a Selfie'}</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
            <PartnerFooter onSaveDraft={() => { }} onContinue={handleNext} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 16, lineHeight: 19 },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.dangerLight, borderRadius: 10, padding: 12, marginBottom: 14 },
    errorText: { fontSize: 12, color: colors.dangerDark, flex: 1 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
    cardSubtitle: { fontSize: 12, color: colors.muted, marginBottom: 14, lineHeight: 17 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    privacyBanner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.successLight, borderRadius: 12, padding: 14, marginTop: 16 },
    privacyText: { flex: 1, fontSize: 12, color: colors.success, lineHeight: 17, fontWeight: '600' },
    selfieBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12 },
    selfieBtnFilled: { backgroundColor: colors.success },
    selfieBtnText: { color: '#fff', fontSize: 14.5, fontWeight: '700' },
});