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

export function AmbulanceReviewScreen() {
    const { data, reset } = usePartnerRegistration();
    const { busy, submit } = useRegistrationSubmit();
    const [agreed, setAgreed] = useState(false);

    const handleSubmit = async () => {
        if (!agreed) {
            Alert.alert('Confirmation required', 'Please confirm all data is accurate before submitting.');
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
                <StepIntro icon="clipboard-outline" title="Review Your Application" subtitle="Please verify the information provided before final submission. This information will be used for compliance and verification purposes." />

                <View style={styles.timelineBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.timelineTitle}>Submission Notice</Text>
                        <Text style={styles.timelineText}>Our compliance team will review your application within 24-48 business hours. You will receive an email notification once your partner status is approved.</Text>
                    </View>
                </View>

                <InfoCard title="Organization" icon="business-outline" onEdit={() => router.push('/partner/ambulance/organization')}>
                    <InfoRow label="Legal Name" value={data.organization.name} />
                    <InfoRow label="Registration ID" value={data.organization.licenseNumber} />
                    <InfoRow label="Primary Operating Base" value={data.organization.address} />
                </InfoCard>

                <InfoCard title="Fleet Details" icon="car-outline" onEdit={() => router.push('/partner/ambulance/fleet-details')}>
                    {data.vehicles.map((v, i) => (
                        <View key={v.id} style={styles.fleetRow}>
                            <View style={styles.fleetIcon}>
                                <Ionicons name="car-outline" size={18} color={colors.primary} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.fleetType}>{v.type || `Vehicle ${i + 1}`}</Text>
                                <Text style={styles.fleetMeta}>{v.vehicleNumber || 'No vehicle number'} · Driver: {v.driverName || '—'}{v.driverPhone ? ` (${v.driverPhone})` : ''}</Text>
                            </View>
                            <View style={styles.verifiedPill}>
                                <Text style={styles.verifiedText}>Verified VDS</Text>
                            </View>
                        </View>
                    ))}
                </InfoCard>

                <InfoCard title="Documents" icon="document-text-outline" onEdit={() => router.push('/partner/ambulance/upload-documents')}>
                    {Object.entries(data.documents).map(([key, value]) =>
                        value ? (
                            <View key={key} style={styles.docRow}>
                                <Ionicons name="document-outline" size={16} color={colors.danger} />
                                <Text style={styles.docText} numberOfLines={1}>{value.name}</Text>
                            </View>
                        ) : null
                    )}
                </InfoCard>

                <TouchableOpacity style={styles.declarationRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
                    <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                        {agreed && <Ionicons name="checkmark" size={13} color="#fff" />}
                    </View>
                    <Text style={styles.declarationText}>I confirm all data is accurate.</Text>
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
    fleetRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.line },
    fleetIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.surfaceMuted, justifyContent: 'center', alignItems: 'center' },
    fleetType: { fontSize: 13, fontWeight: '700', color: colors.text },
    fleetMeta: { fontSize: 11, color: colors.muted, marginTop: 2 },
    verifiedPill: { backgroundColor: colors.successLight, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 8 },
    verifiedText: { fontSize: 10, fontWeight: '700', color: colors.success },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.line },
    docText: { flex: 1, fontSize: 13, color: colors.slate },
    declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, alignItems: 'center' },
    checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff, justifyContent: 'center', alignItems: 'center' },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    declarationText: { flex: 1, fontSize: 13, color: colors.slate, fontWeight: '500' },
});