import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import UploadCard from '@/features/registration/components/partner/UploadCard';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { colors } from "@/theme/colors";
import type { PickedDocument } from '@/features/registration/types';
import { showValidationFeedback } from '@/services/alerts/appAlert';

const FIELDS = [
    { key: 'labRegistration', title: 'Lab Registration', subtitle: 'Official certificate issued by the health department.', icon: 'document-text-outline' as const },
    { key: 'gstCertificate', title: 'GST Certificate', subtitle: 'Proof of tax registration for your medical business.', icon: 'newspaper-outline' as const },
    { key: 'ownerId', title: 'Owner ID', subtitle: 'Government-issued ID of the primary license holder.', icon: 'card-outline' as const },
];

export function LabUploadDocumentsScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [documents, setDocuments] = useState<Record<string, PickedDocument | null>>(data.documents);
    const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
    const [error, setError] = useState('');

    const handleNext = () => {
        const missing = FIELDS.filter((field) => !documents[field.key]);
        setFieldErrors(Object.fromEntries(missing.map((field) => [field.key, true])));
        setError('');
        if (showValidationFeedback(missing.map((field) => field.title), 'Upload the missing documents')) {
            return;
        }
        updateData({ documents });
        router.push('/partner/account');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="cloud-upload-outline" title="Upload Documents" subtitle="Please provide digital copies of your laboratory certifications and identity documents to verify your facility and complete the partnership." />

                {!!error && (
                    <View style={styles.errorBanner} accessibilityRole="alert" accessibilityLiveRegion="polite">
                        <Ionicons name="alert-circle-outline" size={16} color={colors.dangerDark} />
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                {FIELDS.map((f) => (
                    <UploadCard
                        key={f.key}
                        icon={f.icon}
                        title={f.title}
                        subtitle={f.subtitle}
                        value={documents[f.key]?.name ?? null}
                        error={fieldErrors[f.key]}
                        onPicked={(_name, file) => {
                            setDocuments((prev) => ({ ...prev, [f.key]: file }));
                            setFieldErrors((prev) => ({ ...prev, [f.key]: false }));
                            setError('');
                        }}
                        onError={setError}
                    />
                ))}

                <View style={styles.guidelinesCard}>
                    <Text style={styles.guidelinesTitle}>Upload Guidelines</Text>
                    {['Max file size: 5MB per file', 'Formats: PDF, JPG, PNG', 'Ensure documents are clearly legible'].map((g) => (
                        <View key={g} style={styles.guidelineRow}>
                            <Ionicons name="checkmark-circle-outline" size={14} color="#fff" />
                            <Text style={styles.guidelineText}>{g}</Text>
                        </View>
                    ))}
                    <View style={styles.guidelinesNote}>
                        <Text style={styles.guidelinesNoteText}>Your documents are stored securely in compliance with healthcare privacy regulations.</Text>
                    </View>
                </View>
            </ScrollView>
            <PartnerFooter onContinue={handleNext} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.dangerLight, borderRadius: 10, padding: 12, marginBottom: 14 },
    errorText: { fontSize: 12, color: colors.dangerDark, flex: 1 },
    guidelinesCard: { backgroundColor: colors.primary, borderRadius: 16, padding: 18, marginTop: 4 },
    guidelinesTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 10 },
    guidelineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
    guidelineText: { fontSize: 12.5, color: colors.surfaceMuted },
    guidelinesNote: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 10, padding: 10, marginTop: 8 },
    guidelinesNoteText: { fontSize: 11.5, color: colors.surfaceMuted, lineHeight: 16 },
});
