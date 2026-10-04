import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import FormFooter from '@/components/FormFooter';
import InfoCard, { InfoRow } from '@/components/partner/InfoCard';
import { useVolunteerRegistration } from '@/context/VolunteerRegistrationContext';

export default function VolunteerReview() {
    const { data } = useVolunteerRegistration();
    const [agreed, setAgreed] = useState(false);

    const documentsReady = Object.values(data.documents).filter(Boolean).length >= 2 && !!data.selfie;

    const handleSubmit = () => {
        if (!agreed) {
            Alert.alert('Confirmation required', 'Please agree to the Volunteer Code of Conduct and Privacy Policy before submitting.');
            return;
        }
        // TODO: send `data` (basic info + skills/availability + documents) to your
        // backend volunteer registration endpoint, then land on the operations dashboard
        router.replace('/(volunteer-app)/dashboard');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader title="Volunteer Registration" step={3} totalSteps={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={styles.title}>Review & Submit</Text>
                <Text style={styles.subtitle}>Please review your information below before finalizing your registration. Accuracy is crucial for effective emergency response.</Text>

                <InfoCard title="Basic Information" icon="person-outline" onEdit={() => router.push('/create-account')}>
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
                        <Ionicons name={documentsReady ? 'checkmark-circle' : 'time-outline'} size={22} color={documentsReady ? '#0F9D6C' : '#D98A1B'} />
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
            <FormFooter showBack onBack={() => router.back()} onNext={handleSubmit} nextLabel="Create Account" />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#F4F7FB' },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
    subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
    rowLabel: { fontSize: 10, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 8 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    reviewChip: { backgroundColor: '#EAF1FB', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12 },
    reviewChipText: { fontSize: 11.5, fontWeight: '600', color: '#0047AB' },
    value: { fontSize: 13, color: '#888' },
    statusCard: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#eef0f3' },
    cardTitle: { fontSize: 15, fontWeight: '700', color: '#1a1a2e', marginBottom: 12 },
    statusRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    statusTitle: { fontSize: 13.5, fontWeight: '700', color: '#1a1a2e', marginBottom: 3 },
    statusSubtitle: { fontSize: 12, color: '#888', lineHeight: 17 },
    declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderLeftWidth: 3, borderLeftColor: '#0047AB', marginBottom: 12 },
    checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center', marginTop: 1 },
    checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
    declarationText: { flex: 1, fontSize: 12, color: '#666', lineHeight: 18 },
    link: { color: '#0047AB', fontWeight: '700' },
    footnote: { fontSize: 11.5, color: '#999', textAlign: 'center', lineHeight: 16 },
});