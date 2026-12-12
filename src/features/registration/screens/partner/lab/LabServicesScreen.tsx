import { useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import ChipGroup from '@/features/registration/components/partner/ChipGroup';
import Counter from '@/features/registration/components/partner/Counter';
import Dropdown from '@/features/registration/components/Dropdown';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const TESTS = ['Blood', 'X-Ray', 'Pathology', 'Cardiology', 'Genetic', 'Microbiology'];
const TURNAROUND_OPTIONS = ['Same Day', '12 - 24 Hours', '24 - 48 Hours', '3 - 5 Days'];

export function LabServicesScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [testsOffered, setTestsOffered] = useState<string[]>(data.testsOffered);
    const [testingStations, setTestingStations] = useState(data.testingStations);
    const [turnaroundTime, setTurnaroundTime] = useState(data.turnaroundTime);
    const [homeCollection, setHomeCollection] = useState(data.homeCollection);
    const [errors, setErrors] = useState<Errors>({});

    const clear = (key: string) => { if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' })); };

    const toggleTest = (value: string) => {
        setTestsOffered((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));
        clear('testsOffered');
    };

    const validate = (): Errors => {
        const next: Errors = {};
        if (testsOffered.length === 0) next.testsOffered = 'Select at least one test type';
        if (!Number.isInteger(testingStations) || testingStations < 1 || testingStations > 50) next.testingStations = 'Testing stations must be between 1 and 50';
        if (!TURNAROUND_OPTIONS.includes(turnaroundTime)) next.turnaroundTime = 'Select a turnaround time';
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ testsOffered, testingStations, turnaroundTime, homeCollection });
        router.push('/partner/lab/upload-documents');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={2} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="flask-outline" title="Services & Capacity" subtitle="Configure your diagnostic capabilities and operational limits to help patients find the right services." />

                <View style={styles.card}>
                    <Text style={styles.rowTitle}>Tests Offered</Text>
                    <View style={{ marginTop: 10 }}>
                        <ChipGroup options={TESTS} selected={testsOffered} onToggle={toggleTest} />
                    </View>
                    <FieldError message={errors.testsOffered} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.rowTitle}>Testing Stations</Text>
                    <View style={{ marginTop: 12 }}>
                        <Counter value={testingStations} onChange={(v) => { setTestingStations(v); clear('testingStations'); }} min={1} max={50} />
                    </View>
                    <FieldError message={errors.testingStations} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.rowTitle}>Turnaround Time</Text>
                    <View style={{ marginTop: 10 }}>
                        <Dropdown placeholder="Select turnaround time" value={turnaroundTime} options={TURNAROUND_OPTIONS} onSelect={(v) => { setTurnaroundTime(v); clear('turnaroundTime'); }} icon="time-outline" />
                    </View>
                    <FieldError message={errors.turnaroundTime} />
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="cube-outline" size={20} color={colors.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>Home Collection</Text>
                                <Text style={styles.rowSubtitle}>Offer sample pickup at patient location</Text>
                            </View>
                        </View>
                        <Switch value={homeCollection} onValueChange={setHomeCollection} trackColor={{ true: colors.primary }} />
                    </View>
                </View>

                <View style={styles.infoBanner}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={styles.infoTitle}>Why this matters?</Text>
                        <Text style={styles.infoText}>Accurate service listing ensures you only receive leads for tests you actually perform. Home collection increases patient reach by up to 40% in suburban areas.</Text>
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
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rowStart: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
    rowTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    rowSubtitle: { fontSize: 12, color: colors.muted, marginTop: 2 },
    infoBanner: { flexDirection: 'row', gap: 10, backgroundColor: colors.surfaceMuted, borderRadius: 14, padding: 16 },
    infoTitle: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: 4 },
    infoText: { fontSize: 12, color: colors.slate, lineHeight: 17 },
});
