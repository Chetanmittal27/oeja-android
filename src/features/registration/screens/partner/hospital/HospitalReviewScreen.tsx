import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import FormFooter from '@/features/registration/components/FormFooter';
import InfoCard, { InfoRow } from '@/features/registration/components/partner/InfoCard';
import ProgressRing from '@/features/registration/components/partner/ProgressRing';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { colors } from "@/theme/colors";
import { useRegistrationSubmit } from '@/features/registration/hooks/useRegistrationSubmit';
import { registrationService } from '@/features/registration/services/registrationService';

export function HospitalReviewScreen() {
    const { data, reset } = usePartnerRegistration();
  const { busy, submit } = useRegistrationSubmit();
    const [agreed, setAgreed] = useState(false);

    const strength = useMemo(() => {
        let score = 0;
        const org = data.organization;
        if (org.name && org.licenseNumber && org.address && org.phone && org.email) score += 40;
        if (data.servicesOffered.length > 0) score += 25;
        const docsUploaded = Object.values(data.documents).filter(Boolean).length;
        score += Math.min(3, docsUploaded) * 10;
        return Math.min(100, score || 10);
    }, [data]);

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
                <Text style={styles.title}>Review Your Application</Text>
                <Text style={styles.subtitle}>Please confirm all details before submitting. You can go back to any step to make corrections.</Text>

                <View style={styles.timelineBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.timelineTitle}>Review Process Timeline</Text>
                        <Text style={styles.timelineText}>Our compliance team typically reviews healthcare partner applications within 3-5 business days. You will receive an email notification once your status is updated.</Text>
                    </View>
                </View>

                <InfoCard title="Organization" icon="business-outline" onEdit={() => router.push('/partner/hospital/organization')}>
                    <InfoRow label="Facility Type" value={data.facilityType} />
                    <InfoRow label="Hospital/Clinic Name" value={data.organization.name} />
                    <InfoRow label="License Number" value={data.organization.licenseNumber} />
                    <InfoRow label="Official Address" value={data.organization.address} />
                    <InfoRow label="Official Phone" value={data.organization.phone} />
                    <InfoRow label="Official Email" value={data.organization.email} />
                </InfoCard>

                <View style={styles.strengthCard}>
                    <Text style={styles.strengthLabel}>Application Strength</Text>
                    <ProgressRing percentage={strength} />
                    <Text style={styles.strengthCaption}>
                        {strength >= 80 ? 'Your application is highly complete and ready for submission.' : 'Add a few more details to strengthen your application.'}
                    </Text>
                </View>

                <InfoCard title="Facilities & Services" icon="medkit-outline" onEdit={() => router.push('/partner/hospital/facilities')}>
                    <InfoRow label="Total Rooms" value={String(data.bedCapacity.totalRooms)} />
                    <InfoRow label="ICU Beds" value={String(data.bedCapacity.icuBeds)} />
                    <InfoRow label="General Beds" value={String(data.bedCapacity.generalBeds)} />
                    <View style={styles.chipRow}>
                        {data.servicesOffered.length ? (
                            data.servicesOffered.map((s) => (
                                <View key={s} style={styles.reviewChip}>
                                    <Ionicons name="checkmark-circle-outline" size={12} color={colors.primary} />
                                    <Text style={styles.reviewChipText}>{s}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.value}>No services selected</Text>
                        )}
                    </View>
                    <InfoRow label="Ambulance Service" value={data.ambulanceService ? 'Available' : 'Not available'} />
                    <InfoRow label="In-house Testing Lab" value={data.inHouseLab ? 'Available' : 'Not available'} />
                </InfoCard>

                <InfoCard title="Documents" icon="document-text-outline" onEdit={() => router.push('/partner/hospital/upload-documents')}>
                    {Object.entries(data.documents).map(([key, value]) =>
                        value ? (
                            <View key={key} style={styles.docRow}>
                                <Ionicons name="document-outline" size={16} color={colors.slate} />
                                <Text style={styles.docText} numberOfLines={1}>{value}</Text>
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
                        I hereby certify that the information provided in this application is true and accurate to the best of my knowledge. I understand that any false statements may lead to the rejection of this registration.
                    </Text>
                </TouchableOpacity>
            </ScrollView>
            <FormFooter showBack onBack={() => router.back()} onNext={handleSubmit} busy={busy} nextLabel="Submit Application" />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 16 },
    timelineBanner: { flexDirection: 'row', gap: 10, backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 16, marginBottom: 16 },
    timelineTitle: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: 4 },
    timelineText: { fontSize: 12, color: colors.slate, lineHeight: 17 },
    strengthCard: { backgroundColor: '#fff', borderRadius: 16, padding: 20, alignItems: 'center', marginBottom: 14 },
    strengthLabel: { fontSize: 10, fontWeight: '700', color: colors.placeholder, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 14 },
    strengthCaption: { fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 12 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
    reviewChip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.surfaceMuted, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 10 },
    reviewChipText: { fontSize: 11.5, fontWeight: '600', color: colors.primary },
    value: { fontSize: 13, color: colors.muted },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: colors.line },
    docText: { flex: 1, fontSize: 13, color: colors.slate },
    declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderLeftWidth: 3, borderLeftColor: colors.primary },
    checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff, justifyContent: 'center', alignItems: 'center', marginTop: 1 },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    declarationText: { flex: 1, fontSize: 12, color: colors.slate, lineHeight: 18 },
    declarationBold: { fontWeight: '700', color: colors.text },
});