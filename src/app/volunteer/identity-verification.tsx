import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import FieldError from '@/components/FieldError';
import DocumentUploadBox from '@/components/volunteer/DocumentUploadBox';
import { useVolunteerRegistration } from '@/context/VolunteerRegistrationContext';
import { isRequired, Errors, hasErrors } from '@/utils/validation';

const DOCUMENT_FIELDS = [
    { key: 'governmentIdFront', title: 'Government ID (Front)', subtitle: 'JPEG, PNG or PDF (Max 5MB)', icon: 'card-outline' as const },
    { key: 'governmentIdBack', title: 'Government ID (Back)', subtitle: 'JPEG, PNG or PDF (Max 5MB)', icon: 'id-card-outline' as const },
];

export default function VolunteerIdentityVerification() {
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
                        <Ionicons name="alert-circle-outline" size={16} color="#A32D2D" />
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
                        <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.input}
                            placeholder="Enter your 12-digit number"
                            placeholderTextColor="#aaa"
                            value={idNumber}
                            onChangeText={setIdNumber}
                            keyboardType="number-pad"
                            maxLength={12}
                        />
                    </View>
                    <FieldError message={errors.idNumber} />

                    <View style={styles.privacyBanner}>
                        <Ionicons name="shield-checkmark-outline" size={16} color="#3a6b57" />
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
    screen: { flex: 1, backgroundColor: '#F4F7FB' },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
    subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 14 },
    errorText: { fontSize: 12, color: '#A32D2D', flex: 1 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
    cardSubtitle: { fontSize: 12, color: '#888', marginBottom: 14, lineHeight: 17 },
    label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
    inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
    privacyBanner: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: '#EAF8F2', borderRadius: 12, padding: 14, marginTop: 16 },
    privacyText: { flex: 1, fontSize: 12, color: '#3a6b57', lineHeight: 17, fontWeight: '600' },
    selfieBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#0047AB', paddingVertical: 14, borderRadius: 12 },
    selfieBtnFilled: { backgroundColor: '#0F9D6C' },
    selfieBtnText: { color: '#fff', fontSize: 14.5, fontWeight: '700' },
});