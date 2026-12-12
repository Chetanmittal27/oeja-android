import { useState } from 'react';
import { View, Text, TextInput, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import ChipGroup from '@/features/registration/components/partner/ChipGroup';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration, BedCapacity } from '@/features/registration/context/PartnerRegistrationContext';
import { Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const SERVICES = ['Emergency', 'Surgery', 'Maternity', 'Pediatrics', 'Cardiology', 'Diagnostic Imaging', 'Pharmacy'];

const toNumber = (v: string) => {
    const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
    return Number.isNaN(n) ? 0 : n;
};

export function HospitalFacilitiesScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [bedCapacity, setBedCapacity] = useState<BedCapacity>(data.bedCapacity);
    const [services, setServices] = useState<string[]>(data.servicesOffered);
    const [ambulanceService, setAmbulanceService] = useState(data.ambulanceService);
    const [inHouseLab, setInHouseLab] = useState(data.inHouseLab);
    const [errors, setErrors] = useState<Errors>({});

    const toggleService = (value: string) => {
        setServices((prev) => (prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value]));
        if (errors.services) setErrors((prev) => ({ ...prev, services: '' }));
    };

    /** Typing in a bed field clears its message; the bed total message lives on generalBeds, so ICU edits clear it too. */
    const editBeds = (key: keyof BedCapacity) => (v: string) => {
        setBedCapacity((prev) => ({ ...prev, [key]: toNumber(v) }));
        if (errors[key] || (key === 'icuBeds' && errors.generalBeds)) {
            setErrors((prev) => ({ ...prev, [key]: '', ...(key === 'icuBeds' ? { generalBeds: '' } : {}) }));
        }
    };

    const validate = (): Errors => {
        const next: Errors = {};
        if (bedCapacity.totalRooms < 1) next.totalRooms = 'Enter the total number of rooms (at least 1)';
        else if (bedCapacity.totalRooms > 10000) next.totalRooms = 'Enter a realistic number (up to 10,000)';
        if (bedCapacity.icuBeds > 10000) next.icuBeds = 'Enter a realistic number (up to 10,000)';
        if (bedCapacity.generalBeds > 10000) next.generalBeds = 'Enter a realistic number (up to 10,000)';
        if (bedCapacity.icuBeds + bedCapacity.generalBeds < 1) next.generalBeds = 'Enter at least one ICU or general bed';
        if (services.length === 0) next.services = 'Select at least one service';
        return next;
    };

    const blur = (key: string) => setErrors((prev) => ({ ...prev, [key]: validate()[key] ?? '' }));

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ bedCapacity, servicesOffered: services, ambulanceService, inHouseLab });
        router.push('/partner/hospital/upload-documents');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={2} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <StepIntro icon="medkit-outline" title="Facilities & Services" subtitle="Configure your medical capacity and available healthcare specialized units." />

                <View style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="bed-outline" size={20} color={colors.primary} />
                        <Text style={styles.cardHeaderTitle}>Bed Capacity</Text>
                    </View>

                    <Text style={styles.label}>Total Rooms</Text>
                    <View style={[styles.inputWrapper, errors.totalRooms && styles.inputWrapperError]}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="number-pad"
                            maxLength={5}
                            value={bedCapacity.totalRooms ? String(bedCapacity.totalRooms) : ''}
                            onChangeText={editBeds('totalRooms')}
                            onBlur={() => blur('totalRooms')}
                        />
                    </View>
                    <FieldError message={errors.totalRooms} />

                    <Text style={styles.label}>ICU Beds</Text>
                    <View style={[styles.inputWrapper, errors.icuBeds && styles.inputWrapperError]}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="number-pad"
                            maxLength={5}
                            value={bedCapacity.icuBeds ? String(bedCapacity.icuBeds) : ''}
                            onChangeText={editBeds('icuBeds')}
                            onBlur={() => blur('icuBeds')}
                        />
                    </View>
                    <FieldError message={errors.icuBeds} />

                    <Text style={styles.label}>General Beds</Text>
                    <View style={[styles.inputWrapper, errors.generalBeds && styles.inputWrapperError]}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="number-pad"
                            maxLength={5}
                            value={bedCapacity.generalBeds ? String(bedCapacity.generalBeds) : ''}
                            onChangeText={editBeds('generalBeds')}
                            onBlur={() => blur('generalBeds')}
                        />
                    </View>
                    <FieldError message={errors.generalBeds} />
                </View>

                <View style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="medkit-outline" size={20} color={colors.primary} />
                        <Text style={styles.cardHeaderTitle}>Services Offered</Text>
                    </View>
                    <ChipGroup options={SERVICES} selected={services} onToggle={toggleService} showIcon />
                    <FieldError message={errors.services} />
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="car-sport-outline" size={20} color={colors.primary} style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>Ambulance Service</Text>
                                <Text style={styles.rowSubtitle}>Emergency transport available 24/7</Text>
                            </View>
                        </View>
                        <Switch value={ambulanceService} onValueChange={setAmbulanceService} trackColor={{ true: colors.primary }} />
                    </View>
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="flask-outline" size={20} color={colors.primary} style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>In-house Testing Lab</Text>
                                <Text style={styles.rowSubtitle}>On-site clinical laboratory facility</Text>
                            </View>
                        </View>
                        <Switch value={inHouseLab} onValueChange={setInHouseLab} trackColor={{ true: colors.primary }} />
                    </View>
                </View>

                <View style={styles.promoCard}>
                    <Text style={styles.promoWatermark}>EXCELLENCE</Text>
                    <Text style={styles.promoText}>Providing accurate data helps us connect patients with the right level of care at your facility.</Text>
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
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    cardHeaderTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rowStart: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
    rowIcon: {},
    rowTitle: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    rowSubtitle: { fontSize: 12, color: colors.muted, marginTop: 2 },
    promoCard: {
        backgroundColor: colors.primary, borderRadius: 16, padding: 20, marginBottom: 4,
        minHeight: 130, justifyContent: 'flex-end', overflow: 'hidden',
    },
    promoWatermark: {
        position: 'absolute', top: 8, left: 12, fontSize: 40, fontWeight: '800',
        color: 'rgba(255,255,255,0.12)', letterSpacing: 2,
    },
    promoText: { color: '#fff', fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
});
