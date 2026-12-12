import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import { pickRegistrationDocument } from '@/features/registration/utils/documentPicker';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import FormFooter from '@/features/registration/components/FormFooter';
import SuccessModal from '@/features/registration/components/SuccessModal';
import { useDoctorRegistration } from '@/features/registration/context/DoctorRegistrationContext';
import { colors } from "@/theme/colors";
import { useRegistrationSubmit } from '@/features/registration/hooks/useRegistrationSubmit';
import { registrationService } from '@/features/registration/services/registrationService';
import { showValidationFeedback } from '@/services/alerts/appAlert';

const DOCUMENT_FIELDS = [
    { key: 'medicalLicense', label: 'Medical license certificate' },
    { key: 'degreeCertificate', label: 'Degree certificate' },
    { key: 'governmentId', label: 'Government ID proof' },
] as const;

export function DoctorDocumentsScreen() {
    const { data, updateData, reset } = useDoctorRegistration();
    const { busy, submit } = useRegistrationSubmit();
    const [documents, setDocuments] = useState(data.documents);
    const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
    const [error, setError] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const pickDocument = async (key: keyof typeof documents) => {
        const result = await pickRegistrationDocument();
        if (result.status === 'cancelled') return;
        if (result.status === 'error') {
            setError(result.message);
            showValidationFeedback([result.message], 'Could not add the file');
            return;
        }
        setDocuments((prev) => ({ ...prev, [key]: result.file }));
        setFieldErrors((prev) => ({ ...prev, [key]: false }));
        setError('');
    };

    const removeDocument = (key: keyof typeof documents) => setDocuments((prev) => ({ ...prev, [key]: null }));

    const handleSubmit = async () => {
        const missing = DOCUMENT_FIELDS.filter((field) => !documents[field.key]);
        setFieldErrors(Object.fromEntries(missing.map((field) => [field.key, true])));
        setError('');
        if (showValidationFeedback(missing.map((field) => field.label), 'Upload the missing documents')) {
            return;
        }

        updateData({ documents });
        // `data` is the context state from before this update, so the documents are merged in explicitly.
        const ok = await submit(() => registrationService.registerDoctor({ ...data, documents }));
        if (ok) setShowSuccess(true);
    };

    const handleSuccessClose = () => {
        setShowSuccess(false);
        reset();
        router.replace('/signin');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader title="Doctor Registration" step={4} totalSteps={4} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="cloud-upload-outline" title="Upload Documents" subtitle="We verify every doctor before they go live on Swasthsetu" />
                <View style={styles.card}>

                    {!!error && (
                        <View style={styles.errorBanner} accessibilityRole="alert" accessibilityLiveRegion="polite">
                            <Ionicons name="alert-circle-outline" size={16} color={colors.dangerDark} />
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    <Text style={styles.helperText}>Upload all required documents. Accepted: PDF, JPG, PNG — max 5MB each.</Text>

                    {DOCUMENT_FIELDS.map((field) => (
                        <View key={field.key} style={styles.docBlock}>
                            <Text style={styles.docLabel}>{field.label} *</Text>
                            <TouchableOpacity
                                style={[
                                    styles.dropZone,
                                    documents[field.key] && styles.dropZoneFilled,
                                    fieldErrors[field.key] && styles.dropZoneError,
                                ]}
                                onPress={() => pickDocument(field.key)}
                                accessibilityRole="button"
                                accessibilityHint={field.label}
                                activeOpacity={0.75}
                            >
                                <Ionicons
                                    name={documents[field.key] ? 'checkmark-circle' : 'cloud-upload-outline'}
                                    size={22}
                                    color={documents[field.key] ? colors.success : fieldErrors[field.key] ? colors.danger : colors.placeholder}
                                />
                                <Text style={styles.dropZoneText} numberOfLines={2}>{documents[field.key]?.name || 'Tap to choose a file'}</Text>
                                {documents[field.key] ? <Text style={styles.changeText}>Tap to replace</Text> : null}
                            </TouchableOpacity>
                            {documents[field.key] ? (
                                <TouchableOpacity onPress={() => removeDocument(field.key)} style={styles.removeBtn} accessibilityRole="button" accessibilityLabel={`Remove ${field.label}`}>
                                    <Ionicons name="trash-outline" size={14} color={colors.danger} />
                                    <Text style={styles.removeText}>Remove</Text>
                                </TouchableOpacity>
                            ) : null}
                            {fieldErrors[field.key] && <Text style={styles.fieldErrorText}>This document is required</Text>}
                        </View>
                    ))}
                </View>
            </ScrollView>

            <FormFooter onNext={handleSubmit} busy={busy} nextIcon="checkmark-circle-outline" nextLabel="Submit registration" />

            <SuccessModal
                visible={showSuccess}
                title="Registration Submitted!"
                message="Your documents are under review. We'll notify you by email once your profile is verified."
                buttonText="Go to Sign In"
                onClose={handleSuccessClose}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.dangerLight, borderRadius: 10, padding: 12, marginBottom: 14 },
    errorText: { fontSize: 12, color: colors.dangerDark, flex: 1 },
    helperText: { fontSize: 12, color: colors.muted, marginBottom: 16 },
    docBlock: { marginBottom: 14 },
    docLabel: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.3 },
    dropZone: { borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 12, backgroundColor: colors.inputBg, paddingVertical: 24, alignItems: 'center', gap: 8 },
    dropZoneFilled: { borderColor: colors.success, borderStyle: 'solid', backgroundColor: colors.successLight },
    dropZoneError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    dropZoneText: { fontSize: 12, color: colors.muted, textAlign: 'center', paddingHorizontal: 12 },
    changeText: { fontSize: 11, color: colors.primary, fontWeight: '700' },
    removeBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-end', marginTop: 6 },
    removeText: { fontSize: 12, color: colors.danger, fontWeight: '700' },
    fieldErrorText: { fontSize: 11, color: colors.danger, marginTop: 4, fontWeight: '600' },
});
