import { useState } from 'react';
import { View, Text, TextInput, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import ChipGroup from '@/components/partner/ChipGroup';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration, BedCapacity } from '@/context/PartnerRegistrationContext';
import { Errors, hasErrors } from '@/utils/validation';

const SERVICES = ['Emergency', 'Surgery', 'Maternity', 'Pediatrics', 'Cardiology', 'Diagnostic Imaging', 'Pharmacy'];

const toNumber = (v: string) => {
    const n = parseInt(v.replace(/[^0-9]/g, ''), 10);
    return Number.isNaN(n) ? 0 : n;
};

export default function HospitalFacilities() {
    const { data, updateData } = usePartnerRegistration();
    const [bedCapacity, setBedCapacity] = useState<BedCapacity>(data.bedCapacity);
    const [services, setServices] = useState<string[]>(data.servicesOffered);
    const [ambulanceService, setAmbulanceService] = useState(data.ambulanceService);
    const [inHouseLab, setInHouseLab] = useState(data.inHouseLab);
    const [errors, setErrors] = useState<Errors>({});

    const toggleService = (value: string) =>
        setServices((prev) => (prev.includes(value) ? prev.filter((s) => s !== value) : [...prev, value]));

    const validate = (): Errors => {
        const next: Errors = {};
        if (services.length === 0) next.services = 'Select at least one service';
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (hasErrors(next)) return;
        updateData({ bedCapacity, servicesOffered: services, ambulanceService, inHouseLab });
        router.push('/partner/hospital/upload-documents');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={2} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <Text style={styles.title}>Facilities & Services</Text>
                <Text style={styles.subtitle}>Configure your medical capacity and available healthcare specialized units.</Text>

                <View style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="bed-outline" size={20} color="#0047AB" />
                        <Text style={styles.cardHeaderTitle}>Bed Capacity</Text>
                    </View>

                    <Text style={styles.label}>Total Rooms</Text>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor="#aaa"
                            keyboardType="number-pad"
                            value={bedCapacity.totalRooms ? String(bedCapacity.totalRooms) : ''}
                            onChangeText={(v) => setBedCapacity((prev) => ({ ...prev, totalRooms: toNumber(v) }))}
                        />
                    </View>

                    <Text style={styles.label}>ICU Beds</Text>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor="#aaa"
                            keyboardType="number-pad"
                            value={bedCapacity.icuBeds ? String(bedCapacity.icuBeds) : ''}
                            onChangeText={(v) => setBedCapacity((prev) => ({ ...prev, icuBeds: toNumber(v) }))}
                        />
                    </View>

                    <Text style={styles.label}>General Beds</Text>
                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={styles.input}
                            placeholder="0"
                            placeholderTextColor="#aaa"
                            keyboardType="number-pad"
                            value={bedCapacity.generalBeds ? String(bedCapacity.generalBeds) : ''}
                            onChangeText={(v) => setBedCapacity((prev) => ({ ...prev, generalBeds: toNumber(v) }))}
                        />
                    </View>
                </View>

                <View style={styles.card}>
                    <View style={styles.cardHeaderRow}>
                        <Ionicons name="medkit-outline" size={20} color="#0047AB" />
                        <Text style={styles.cardHeaderTitle}>Services Offered</Text>
                    </View>
                    <ChipGroup options={SERVICES} selected={services} onToggle={toggleService} showIcon />
                    <FieldError message={errors.services} />
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="car-sport-outline" size={20} color="#0047AB" style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>Ambulance Service</Text>
                                <Text style={styles.rowSubtitle}>Emergency transport available 24/7</Text>
                            </View>
                        </View>
                        <Switch value={ambulanceService} onValueChange={setAmbulanceService} trackColor={{ true: '#0047AB' }} />
                    </View>
                </View>

                <View style={styles.card}>
                    <View style={styles.rowBetween}>
                        <View style={styles.rowStart}>
                            <Ionicons name="flask-outline" size={20} color="#0047AB" style={styles.rowIcon} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.rowTitle}>In-house Testing Lab</Text>
                                <Text style={styles.rowSubtitle}>On-site clinical laboratory facility</Text>
                            </View>
                        </View>
                        <Switch value={inHouseLab} onValueChange={setInHouseLab} trackColor={{ true: '#0047AB' }} />
                    </View>
                </View>

                <View style={styles.promoCard}>
                    <Text style={styles.promoWatermark}>EXCELLENCE</Text>
                    <Text style={styles.promoText}>Providing accurate data helps us connect patients with the right level of care at your facility.</Text>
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
    subtitle: { fontSize: 13, color: '#888', marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    cardHeaderTitle: { fontSize: 15, fontWeight: '700', color: '#1a1a2e' },
    label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rowStart: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
    rowIcon: {},
    rowTitle: { fontSize: 14.5, fontWeight: '700', color: '#1a1a2e' },
    rowSubtitle: { fontSize: 12, color: '#888', marginTop: 2 },
    promoCard: {
        backgroundColor: '#0047AB', borderRadius: 16, padding: 20, marginBottom: 4,
        minHeight: 130, justifyContent: 'flex-end', overflow: 'hidden',
    },
    promoWatermark: {
        position: 'absolute', top: 8, left: 12, fontSize: 40, fontWeight: '800',
        color: 'rgba(255,255,255,0.12)', letterSpacing: 2,
    },
    promoText: { color: '#fff', fontSize: 14.5, fontWeight: '700', lineHeight: 20 },
});
