import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import FormFooter from '@/features/registration/components/FormFooter';
import InfoCard, { InfoRow } from '@/features/registration/components/partner/InfoCard';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { colors } from "@/theme/colors";
import { useRegistrationSubmit } from '@/features/registration/hooks/useRegistrationSubmit';
import { registrationService } from '@/features/registration/services/registrationService';

export function LabReviewScreen() {
    const { data, reset } = usePartnerRegistration();
    const { busy, submit } = useRegistrationSubmit();
    const [agreed, setAgreed] = useState(false);

    const handleSubmit = async () => {
        if (!agreed) {
            Alert.alert('Confirmation required', 'Please confirm the declaration before submitting.');
            return;
        }
        const ok = await submit(() => registrationService.registerPartner({ ...data }), { title: 'Application submitted', message: "We'll email you once your application has been reviewed. You can sign in after it is approved." });
        if (!ok) return;
        reset();
        router.replace('/signin');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={4} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="clipboard-outline" title="Review Your Application" subtitle="Please verify all information before submitting. Once submitted, your registration will enter the verification queue." />

                <View style={styles.timelineBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.timelineTitle}>Verification Timeline</Text>
                        <Text style={styles.timelineText}>Our team typically reviews lab applications within 3-5 business days. You will receive an email notification once your status is updated.</Text>
                    </View>
                </View>

                <InfoCard title="Organization" icon="business-outline" onEdit={() => router.push('/partner/lab/organization')}>
                    <InfoRow label="Lab Name" value={data.organization.name} />
                    <InfoRow label="Registration Number" value={data.organization.licenseNumber} />
                    <InfoRow label="Primary Location" value={data.organization.address} />
                </InfoCard>

                <View style={styles.qualityBanner}>
                    <Ionicons name="ribbon-outline" size={20} color="#fff" />
                    <Text style={styles.qualityText}>Your facility is registered under Tier 1 diagnostic standards.</Text>
                </View>

                <InfoCard title="Services" icon="flask-outline" onEdit={() => router.push('/partner/lab/services')}>
                    <View style={styles.chipRow}>
                        {data.testsOffered.length ? (
                            data.testsOffered.map((t) => (
                                <View key={t} style={styles.reviewChip}>
                                    <Text style={styles.reviewChipText}>{t}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.value}>No tests selected</Text>
                        )}
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.rowBetween}>
                        <Text style={styles.capacityLabel}>Testing Stations</Text>
                        <Text style={styles.capacityValue}>{data.testingStations}</Text>
                    </View>
                </InfoCard>

                <InfoCard title="Documents" icon="document-text-outline" onEdit={() => router.push('/partner/lab/upload-documents')}>
                    {Object.entries(data.documents).map(([key, value]) =>
                        value ? (
                            <View key={key} style={styles.docRow}>
                                <Ionicons name="document-outline" size={16} color={colors.slate} />
                                <Text style={styles.docText} numberOfLines={1}>{value.name}</Text>
                                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                            </View>
                        ) : null
                    )}
                </InfoCard>

                <TouchableOpacity style={styles.declarationRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
                    <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                        {agreed && <Ionicons name="checkmark" size={13} color="#fff" />}
                    </View>
                    <Text style={styles.declarationText}>
                        <Text style={styles.declarationBold}>Declaration: </Text>
                        I confirm that all information and documents provided are accurate and belong to this laboratory.
                    </Text>
                </TouchableOpacity>
            </ScrollView>
            <FormFooter onNext={handleSubmit} nextIcon="checkmark-circle-outline" busy={busy} nextLabel="Submit Application" />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    timelineBanner: { flexDirection: 'row', gap: 10, backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 16, marginBottom: 16 },
    timelineTitle: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: 4 },
    timelineText: { fontSize: 12, color: colors.slate, lineHeight: 17 },
    qualityBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.primary, borderRadius: 14, padding: 16, marginBottom: 14 },
    qualityText: { flex: 1, color: '#fff', fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    reviewChip: { backgroundColor: colors.surfaceMuted, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 10 },
    reviewChipText: { fontSize: 11.5, fontWeight: '600', color: colors.primary },
    divider: { height: 1, backgroundColor: colors.line, marginVertical: 12 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    capacityLabel: { fontSize: 12.5, color: colors.muted, fontWeight: '600' },
    capacityValue: { fontSize: 16, color: colors.primary, fontWeight: '700' },
    value: { fontSize: 13, color: colors.muted },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.line },
    docText: { flex: 1, fontSize: 13, color: colors.slate },
    declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderLeftWidth: 3, borderLeftColor: colors.primary },
    checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff, justifyContent: 'center', alignItems: 'center', marginTop: 1 },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    declarationText: { flex: 1, fontSize: 12, color: colors.slate, lineHeight: 18 },
    declarationBold: { fontWeight: '700', color: colors.text },
});