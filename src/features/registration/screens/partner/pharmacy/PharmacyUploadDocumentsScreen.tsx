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
    { key: 'drugLicense', title: 'Drug License', subtitle: 'Mandatory Form 20 or 21', icon: 'document-text-outline' as const },
    { key: 'gstCertificate', title: 'GST Certificate', subtitle: 'GSTIN registration proof', icon: 'newspaper-outline' as const },
    { key: 'ownerId', title: 'Owner ID', subtitle: 'Aadhar, PAN or Passport', icon: 'card-outline' as const },
];

export function PharmacyUploadDocumentsScreen() {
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
                <StepIntro icon="cloud-upload-outline" title="Upload Documents" subtitle="To verify your pharmacy, please provide clear scans or photos of the following legal documents. Files should be in PDF, JPG, or PNG format." />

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

                <View style={styles.infoBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoTitle}>Why do we need these?</Text>
                        <Text style={styles.infoText}>Verification ensures compliance with pharmaceutical regulations and builds trust within the healthcare ecosystem. Your documents are stored securely with end-to-end encryption.</Text>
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
    infoBanner: { flexDirection: 'row', gap: 10, backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 16, marginTop: 4 },
    infoTitle: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: 4 },
    infoText: { fontSize: 12, color: colors.slate, lineHeight: 17 },
});
