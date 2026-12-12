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
    { key: 'vehicleRegistration', title: 'Vehicle Registration', subtitle: 'Official document from DMV confirming ownership and specs.', icon: 'car-outline' as const },
    { key: 'serviceLicense', title: 'Service License', subtitle: 'Active license to operate as a medical transport provider.', icon: 'shield-checkmark-outline' as const },
    { key: 'driverLicenseId', title: 'Driver License/ID', subtitle: 'Government-issued ID for the primary operator.', icon: 'card-outline' as const },
];

export function AmbulanceUploadDocumentsScreen() {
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
                <StepIntro icon="cloud-upload-outline" title="Upload Documents" subtitle="Please provide clear, legible copies of the following documents to verify your ambulance service eligibility." />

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

                <View style={styles.noteBanner}>
                    <Ionicons name="information-circle-outline" size={14} color={colors.slate} />
                    <Text style={styles.noteText}>Ensure all four corners of the document are visible in the photo. Blurred or cropped documents will delay your registration approval process by up to 5 business days.</Text>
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
    noteBanner: { flexDirection: 'row', gap: 8, backgroundColor: colors.surfaceMuted, borderRadius: 10, padding: 14, borderWidth: 1, borderColor: colors.primaryLight },
    noteText: { flex: 1, fontSize: 11.5, color: colors.slate, lineHeight: 16 },
});
