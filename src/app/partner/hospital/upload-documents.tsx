import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import UploadCard from '@/components/partner/UploadCard';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';

const FIELDS = [
    { key: 'registrationLicense', title: 'Registration License', subtitle: 'Medical facility registration certificate', icon: 'document-text-outline' as const },
    { key: 'gstCertificate', title: 'GST Certificate', subtitle: 'GSTIN registration proof', icon: 'newspaper-outline' as const },
    { key: 'ownerId', title: 'Owner ID', subtitle: 'Aadhar, PAN or Passport', icon: 'card-outline' as const },
];

export default function HospitalUploadDocuments() {
    const { data, updateData } = usePartnerRegistration();
    const [documents, setDocuments] = useState<Record<string, string | null>>(data.documents);
    const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
    const [error, setError] = useState('');

    const handleNext = () => {
        const missing: Record<string, boolean> = {};
        FIELDS.forEach((f) => {
            if (!documents[f.key]) missing[f.key] = true;
        });
        if (Object.keys(missing).length > 0) {
            setFieldErrors(missing);
            setError('Please upload all required documents to continue');
            return;
        }
        setError('');
        updateData({ documents });
        router.push('/partner/hospital/review');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={styles.title}>Upload Documents</Text>
                <Text style={styles.subtitle}>Please provide clear scans of your official medical and tax documents to proceed with verification.</Text>

                {!!error && (
                    <View style={styles.errorBanner}>
                        <Ionicons name="alert-circle-outline" size={16} color="#A32D2D" />
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                {FIELDS.map((f) => (
                    <UploadCard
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

                <View style={styles.infoBanner}>
                    <Ionicons name="information-circle-outline" size={16} color="#0047AB" />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoTitle}>Why we need this?</Text>
                        <Text style={styles.infoText}>We are legally required to verify the medical standing of our partner clinics to ensure patient safety and maintain our healthcare standard compliance.</Text>
                    </View>
                </View>

                <View style={styles.privacyBanner}>
                    <Ionicons name="shield-checkmark-outline" size={16} color="#3a6b57" />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.privacyTitle}>Data Privacy</Text>
                        <Text style={styles.privacyText}>All documents are encrypted and stored in HIPAA-compliant servers. Your data will only be used for verification purposes.</Text>
                    </View>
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
    infoBanner: { flexDirection: 'row', gap: 10, backgroundColor: '#EAF1FB', borderRadius: 14, padding: 16, marginTop: 4, marginBottom: 12 },
    infoTitle: { fontSize: 13, fontWeight: '700', color: '#0047AB', marginBottom: 4 },
    infoText: { fontSize: 12, color: '#555', lineHeight: 17 },
    privacyBanner: { flexDirection: 'row', gap: 10, backgroundColor: '#EAF8F2', borderRadius: 14, padding: 16 },
    privacyTitle: { fontSize: 13, fontWeight: '700', color: '#237A55', marginBottom: 4 },
    privacyText: { fontSize: 12, color: '#3a6b57', lineHeight: 17 },
});
