import { useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import ChipGroup from '@/features/registration/components/partner/ChipGroup';
import OperatingHoursRow, { DayHours } from '@/features/registration/components/partner/OperatingHoursRow';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { parseClockTime, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const CATEGORIES = ['Prescription Only', 'Over-the-Counter', 'Chronic Care', 'Vitamins & Supplements', 'Cold & Flu', 'Maternal Care', 'Vaccines'];

export function PharmacyServicesScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [homeDelivery, setHomeDelivery] = useState(data.homeDelivery);
    const [categories, setCategories] = useState<string[]>(data.categoriesStocked);
    const [is24Hour, setIs24Hour] = useState(data.is24Hour);
    const [hours, setHours] = useState<DayHours[]>(data.operatingHours);
    const [errors, setErrors] = useState<Errors>({});

    const toggleCategory = (value: string) => {
        setCategories((prev) => (prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]));
        if (errors.categories) setErrors((prev) => ({ ...prev, categories: '' }));
    };

    const clearHoursError = () => {
        if (errors.hours) setErrors((prev) => ({ ...prev, hours: '', hoursDay: '' }));
    };

    const updateHourEntry = (index: number, next: DayHours) => {
        const updated = [...hours];
        updated[index] = next;
        setHours(updated);
        clearHoursError();
    };

    /** `hoursDay` names the row to highlight; it is only ever set together with `hours`. */
    const validate = (): Errors => {
        const next: Errors = {};
        if (categories.length === 0) next.categories = 'Select at least one category';
        if (!is24Hour) {
            const open = hours.filter((h) => !h.closed);
            if (open.length === 0) next.hours = 'Keep at least one day open, or switch on 24-Hour Pharmacy';
            for (const h of open) {
                const a = parseClockTime(h.open);
                const b = parseClockTime(h.close);
                if (a === null || b === null) { next.hours = `${h.day}: use times like 08:00 AM`; next.hoursDay = h.day; break; }
                if (a >= b) { next.hours = `${h.day}: closing time must be after opening time`; next.hoursDay = h.day; break; }
            }
        }
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ homeDelivery, categoriesStocked: categories, is24Hour, operatingHours: hours });
        router.push('/partner/pharmacy/upload-documents');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={2} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="medkit-outline" title="Services" subtitle="Define the operational capabilities and service reach of your pharmacy branch." />

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="car-outline" size={20} color={colors.primary} style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>Home Delivery</Text>
                                <Text style={styles.rowSubtitle}>Enable prescription drop-off for patients</Text>
                            </View>
                        </View>
                        <Switch value={homeDelivery} onValueChange={setHomeDelivery} trackColor={{ true: colors.primary }} />
                    </View>
                </View>

                <View style={styles.card}>
                    <Ionicons name="reader-outline" size={20} color={colors.success} />
                    <Text style={styles.rowTitle}>Categories Stocked</Text>
                    <Text style={[styles.rowSubtitle, { marginBottom: 12 }]}>Select all medicine categories available in-store</Text>
                    <ChipGroup options={CATEGORIES} selected={categories} onToggle={toggleCategory} />
                    <FieldError message={errors.categories} />
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="time-outline" size={20} color={colors.slate} style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>Operating Hours</Text>
                                <Text style={styles.rowSubtitle}>Set your weekly schedule</Text>
                            </View>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.smallLabel}>24-Hour Pharmacy</Text>
                            <Switch value={is24Hour} onValueChange={(v) => { setIs24Hour(v); clearHoursError(); }} trackColor={{ true: colors.primary }} />
                        </View>
                    </View>

                    {!is24Hour &&
                        hours.map((entry, index) => (
                            <OperatingHoursRow key={entry.day} entry={entry} error={errors.hoursDay === entry.day} onChange={(next) => updateHourEntry(index, next)} />
                        ))}
                    <FieldError message={errors.hours} />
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
    rowIcon: {},
    rowTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text, marginTop: 8 },
    rowSubtitle: { fontSize: 12, color: colors.muted, marginTop: 2 },
    smallLabel: { fontSize: 10, color: colors.muted, marginBottom: 4, fontWeight: '600' },
});
