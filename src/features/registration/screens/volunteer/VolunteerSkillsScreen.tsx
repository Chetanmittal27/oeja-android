import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import ChipGroup from '@/features/registration/components/partner/ChipGroup';
import FieldError from '@/features/registration/components/FieldError';
import WeekDaySelector from '@/features/registration/components/volunteer/WeekDaySelector';
import TimePreferenceRow from '@/features/registration/components/volunteer/TimePreferenceRow';
import { useVolunteerRegistration } from '@/features/registration/context/VolunteerRegistrationContext';
import { Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

const SKILLS = ['First Aid', 'CPR Certified', 'Patient Transport', 'Elderly Care', 'Mental Health Support', 'Disaster Relief'];

const TIME_PREFERENCES: { key: string; label: string; icon: 'sunny-outline' | 'partly-sunny-outline' | 'moon-outline' | 'medkit-outline' }[] = [
    { key: 'Morning', label: 'Morning', icon: 'sunny-outline' },
    { key: 'Afternoon', label: 'Afternoon', icon: 'partly-sunny-outline' },
    { key: 'Night', label: 'Night', icon: 'moon-outline' },
    { key: '24/7 Emergency Only', label: '24/7 Emergency Only', icon: 'medkit-outline' },
];

export function VolunteerSkillsScreen() {
    const { data, updateData } = useVolunteerRegistration();
    const [skills, setSkills] = useState<string[]>(data.skills);
    const [availableDays, setAvailableDays] = useState<string[]>(data.availableDays);
    const [timePreferences, setTimePreferences] = useState<string[]>(data.timePreferences);
    const [errors, setErrors] = useState<Errors>({});

    const toggleSkill = (value: string) =>
        setSkills((prev) => (prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value]));

    const toggleDay = (day: string) =>
        setAvailableDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));

    const toggleTimePreference = (key: string) =>
        setTimePreferences((prev) => (prev.includes(key) ? prev.filter((t) => t !== key) : [...prev, key]));

    const validate = (): Errors => {
        const next: Errors = {};
        if (skills.length === 0) next.skills = 'Select at least one skill';
        if (availableDays.length === 0) next.availableDays = 'Select at least one available day';
        if (timePreferences.length === 0) next.timePreferences = 'Select at least one time preference';
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (hasErrors(next)) return;
        updateData({ skills, availableDays, timePreferences });
        router.push('/volunteer/identity-verification');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader title="Volunteer Registration" step={1} totalSteps={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>Skills & Availability</Text>
                <Text style={styles.subtitle}>Let us know what you're trained in and when you're able to help.</Text>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Medical & Support Skills</Text>
                    <Text style={styles.cardSubtitle}>Select all that apply to your current certifications and experience.</Text>
                    <ChipGroup options={SKILLS} selected={skills} onToggle={toggleSkill} showIcon />
                    <FieldError message={errors.skills} />
                </View>

                <View style={styles.card}>
                    <Text style={styles.cardTitle}>General Availability</Text>
                    <WeekDaySelector selected={availableDays} onToggle={toggleDay} />
                    <FieldError message={errors.availableDays} />

                    <Text style={[styles.cardTitle, { marginTop: 20 }]}>Time Preferences</Text>
                    {TIME_PREFERENCES.map((t) => (
                        <TimePreferenceRow
                            key={t.key}
                            icon={t.icon}
                            label={t.label}
                            active={timePreferences.includes(t.key)}
                            onPress={() => toggleTimePreference(t.key)}
                            emphasis={t.key === '24/7 Emergency Only'}
                        />
                    ))}
                    <FieldError message={errors.timePreferences} />
                </View>

                <Text style={styles.footnote}>You can update these preferences at any time from your profile.</Text>
            </ScrollView>
            <PartnerFooter onSaveDraft={() => { }} onContinue={handleNext} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 4 },
    cardSubtitle: { fontSize: 12, color: colors.muted, marginBottom: 14, lineHeight: 17 },
    footnote: { fontSize: 12, color: colors.placeholder, textAlign: 'center', marginTop: 4, marginBottom: 8, lineHeight: 17 },
});