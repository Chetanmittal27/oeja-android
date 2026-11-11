import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import FormFooter from '@/features/registration/components/FormFooter';
import InfoCard, { InfoRow } from '@/features/registration/components/partner/InfoCard';
import { useVolunteerRegistration } from '@/features/registration/context/VolunteerRegistrationContext';
import { colors } from "@/theme/colors";
import { useAuthStore } from '@/features/auth/store/authStore';
import { useRegistrationSubmit } from '@/features/registration/hooks/useRegistrationSubmit';
import { registrationService } from '@/features/registration/services/registrationService';

export function VolunteerReviewScreen() {
    const { data, reset } = useVolunteerRegistration();
    const { busy, submit } = useRegistrationSubmit();
    const signInAfterRegistration = useAuthStore((state) => state.signInAfterRegistration);
    const [agreed, setAgreed] = useState(false);

    const documentsReady = Object.values(data.documents).filter(Boolean).length >= 2 && !!data.selfie;

    const handleSubmit = async () => {
        if (!agreed) {
            Alert.alert('Confirmation required', 'Please agree to the Volunteer Code of Conduct and Privacy Policy before submitting.');
            return;
        }
        const ok = await submit(() => registrationService.registerVolunteer(data));
        if (!ok) return;
        const fullName = `${data.firstName} ${data.lastName}`.trim();
        reset();
        // Registered volunteers land straight on the operations dashboard: the navigator switches to the
        // signed-in app by itself once the store is updated. (With a real backend, store the returned session here.)
        const opened = signInAfterRegistration('volunteer', fullName);
        if (!opened) router.replace('/signin');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader title="Volunteer Registration" step={3} totalSteps={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={styles.title}>Review & Submit</Text>
                <Text style={styles.subtitle}>Please review your information below before finalizing your registration. Accuracy is crucial for effective emergency response.</Text>

                <InfoCard title="Basic Information" icon="person-outline" onEdit={() => router.push('/create-account', { role: 'volunteer' })}>
                    <InfoRow label="Full Name" value={`${data.firstName} ${data.lastName}`.trim()} />
                    <InfoRow label="Email Address" value={data.email} />
                    <InfoRow label="Phone Number" value={data.phone} />
                    <InfoRow label="Primary Location" value={data.primaryLocation} />
                </InfoCard>

                <InfoCard title="Skills & Availability" icon="ribbon-outline" onEdit={() => router.push('/volunteer/skills-availability')}>
                    <Text style={styles.rowLabel}>Registered Skills</Text>
                    <View style={styles.chipRow}>
                        {data.skills.length ? (
                            data.skills.map((s) => (
                                <View key={s} style={styles.reviewChip}>
                                    <Text style={styles.reviewChipText}>{s}</Text>
                                </View>
                            ))
                        ) : (
                            <Text style={styles.value}>No skills selected</Text>
                        )}
                    </View>
                    <InfoRow
                        label="Availability Schedule"
                        value={
                            data.availableDays.length
                                ? `${data.availableDays.join(', ')}${data.timePreferences.length ? ` — ${data.timePreferences.join(', ')}` : ''}`
                                : ''
                        }
                    />
                </InfoCard>

                <View style={styles.statusCard}>
                    <Text style={styles.cardTitle}>Verification Status</Text>
                    <View style={styles.statusRow}>
                        <Ionicons name={documentsReady ? 'checkmark-circle' : 'time-outline'} size={22} color={documentsReady ? colors.success : colors.warning} />
                        <View style={{ flex: 1 }}>
                            <Text style={styles.statusTitle}>{documentsReady ? 'Documents Uploaded & Verified' : 'Documents Incomplete'}</Text>
                            <Text style={styles.statusSubtitle}>
                                {documentsReady
                                    ? 'Government ID and selfie successfully processed.'
                                    : 'Go back to Identity & Verification to finish uploading your documents.'}
                            </Text>
                        </View>
                    </View>
                </View>

                <TouchableOpacity style={styles.declarationRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
                    <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                        {agreed && <Ionicons name="checkmark" size={13} color="#fff" />}
                    </View>
                    <Text style={styles.declarationText}>
                        I agree to the <Text style={styles.link}>Volunteer Code of Conduct</Text> and <Text style={styles.link}>Privacy Policy</Text>. I confirm that the information provided is accurate to the best of my knowledge.
                    </Text>
                </TouchableOpacity>

                <Text style={styles.footnote}>By joining, you agree to respond to nearby emergencies to the best of your ability.</Text>
            </ScrollView>
            <FormFooter showBack onBack={() => router.back()} onNext={handleSubmit} busy={busy} nextLabel="Create Account" />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 16, lineHeight: 19 },
    rowLabel: { fontSize: 10, fontWeight: '700', color: colors.placeholder, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    reviewChip: { backgroundColor: colors.surfaceMuted, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 },
    reviewChipText: { fontSize: 11.5, fontWeight: '600', color: colors.primary },
    value: { fontSize: 13, color: colors.muted },
    statusCard: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: colors.line },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 },
    statusRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    statusTitle: { fontSize: 13.5, fontWeight: '700', color: colors.text, marginBottom: 3 },
    statusSubtitle: { fontSize: 12, color: colors.muted, lineHeight: 17 },
    declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderLeftWidth: 3, borderLeftColor: colors.primary, marginBottom: 12 },
    checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff, justifyContent: 'center', alignItems: 'center', marginTop: 1 },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    declarationText: { flex: 1, fontSize: 12, color: colors.slate, lineHeight: 18 },
    link: { color: colors.primary, fontWeight: '700' },
    footnote: { fontSize: 11.5, color: colors.placeholder, textAlign: 'center', lineHeight: 16 },
});