import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import Dropdown from '@/features/registration/components/Dropdown';
import Counter from '@/features/registration/components/partner/Counter';
import FieldError from '@/features/registration/components/FieldError';
import { usePartnerRegistration, Vehicle } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

const VEHICLE_TYPES = ['Basic Life Support (BLS)', 'Advanced Life Support (ALS)', 'Mobile ICU', 'Patient Transport'];

export function AmbulanceFleetDetailsScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [vehicles, setVehicles] = useState<Vehicle[]>(data.vehicles);
    const [baseLocation, setBaseLocation] = useState(data.baseLocation);
    const [serviceRadius, setServiceRadius] = useState(data.serviceRadius);
    const [available247, setAvailable247] = useState(data.available247);
    const [errors, setErrors] = useState<Errors>({});

    const addVehicle = () =>
        setVehicles((prev) => [...prev, { id: String(Date.now()), vehicleNumber: '', type: '', driverName: '', licenseNumber: '' }]);

    const removeVehicle = (id: string) => setVehicles((prev) => prev.filter((v) => v.id !== id));

    const updateVehicle = (id: string, field: keyof Vehicle, value: string) =>
        setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)));

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(baseLocation)) next.baseLocation = 'Base location is required';
        vehicles.forEach((v) => {
            if (!isRequired(v.vehicleNumber)) next[`vNumber${v.id}`] = 'Required';
            if (!isRequired(v.type)) next[`vType${v.id}`] = 'Required';
            if (!isRequired(v.driverName)) next[`vDriver${v.id}`] = 'Required';
            if (!isRequired(v.licenseNumber)) next[`vLicense${v.id}`] = 'Required';
        });
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (hasErrors(next)) return;
        updateData({ vehicles, baseLocation, serviceRadius, available247 });
        router.push('/partner/ambulance/upload-documents');
    };

    return (
        <View style={styles.screen}>
            <PartnerHeader step={2} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <StepIntro icon="car-outline" title="Fleet Details" subtitle="Configure your ambulance fleet and operational service areas to help us route emergencies efficiently." />

                {vehicles.map((v, index) => (
                    <View key={v.id} style={styles.vehicleCard}>
                        <View style={styles.vehicleHeader}>
                            <View style={styles.vehicleHeaderLeft}>
                                <Ionicons name="car-outline" size={16} color={colors.primary} />
                                <Text style={styles.vehicleTitle}>Vehicle #{index + 1}</Text>
                            </View>
                            {vehicles.length > 1 && (
                                <TouchableOpacity onPress={() => removeVehicle(v.id)}>
                                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                                </TouchableOpacity>
                            )}
                        </View>

                        <Text style={styles.label}>Vehicle Number</Text>
                        <View style={[styles.inputWrapper, errors[`vNumber${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="e.g. AMB-2024-001" placeholderTextColor={colors.placeholder} value={v.vehicleNumber} onChangeText={(val) => updateVehicle(v.id, 'vehicleNumber', val)} autoCapitalize="characters" />
                        </View>
                        <FieldError message={errors[`vNumber${v.id}`]} />

                        <Text style={styles.label}>Type</Text>
                        <Dropdown placeholder="Select type" value={v.type} options={VEHICLE_TYPES} onSelect={(val) => updateVehicle(v.id, 'type', val)} />
                        <FieldError message={errors[`vType${v.id}`]} />

                        <Text style={styles.label}>Driver Name</Text>
                        <View style={[styles.inputWrapper, errors[`vDriver${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="Full Legal Name" placeholderTextColor={colors.placeholder} value={v.driverName} onChangeText={(val) => updateVehicle(v.id, 'driverName', val)} />
                        </View>
                        <FieldError message={errors[`vDriver${v.id}`]} />

                        <Text style={styles.label}>License Number</Text>
                        <View style={[styles.inputWrapper, errors[`vLicense${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="DL-XXXX-XXXXXX" placeholderTextColor={colors.placeholder} value={v.licenseNumber} onChangeText={(val) => updateVehicle(v.id, 'licenseNumber', val)} autoCapitalize="characters" />
                        </View>
                        <FieldError message={errors[`vLicense${v.id}`]} />
                    </View>
                ))}

                <TouchableOpacity style={styles.addVehicleBtn} onPress={addVehicle} activeOpacity={0.75}>
                    <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                    <Text style={styles.addVehicleText}>Add Another Vehicle</Text>
                </TouchableOpacity>

                <View style={styles.card}>
                    <View style={styles.rowStart}>
                        <Ionicons name="location-outline" size={16} color={colors.primary} />
                        <Text style={styles.sectionTitle}>Service Coverage</Text>
                    </View>

                    <Text style={styles.label}>Base Location</Text>
                    <View style={[styles.inputWrapper, errors.baseLocation && styles.inputWrapperError]}>
                        <Ionicons name="navigate-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="Enter base address" placeholderTextColor={colors.placeholder} value={baseLocation} onChangeText={setBaseLocation} />
                    </View>
                    <FieldError message={errors.baseLocation} />

                    <Text style={styles.label}>Service Radius (km)</Text>
                    <Counter value={serviceRadius} onChange={setServiceRadius} min={1} max={100} />

                    <View style={[styles.rowBetween, { marginTop: 18 }]}>
                        <View>
                            <Text style={styles.rowTitle}>24/7 Availability</Text>
                            <Text style={styles.rowSubtitle}>Toggle if fleet operates round the clock</Text>
                        </View>
                        <Switch value={available247} onValueChange={setAvailable247} trackColor={{ true: colors.primary }} />
                    </View>

                    <View style={styles.capacityBanner}>
                        <Ionicons name="stats-chart-outline" size={16} color={colors.primary} />
                        <Text style={styles.capacityText}>Fleet Capacity: {vehicles.length} Active Vehicles</Text>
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
    vehicleCard: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: colors.primary, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    vehicleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    vehicleHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    vehicleTitle: { fontSize: 13.5, fontWeight: '700', color: colors.text },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    addVehicleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: colors.primary, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 14, marginBottom: 16 },
    addVehicleText: { fontSize: 13, fontWeight: '700', color: colors.primary },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    rowStart: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sectionTitle: { fontSize: 11, fontWeight: '700', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    rowTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
    rowSubtitle: { fontSize: 11.5, color: colors.muted, marginTop: 2 },
    capacityBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.background, borderRadius: 10, padding: 12, marginTop: 18 },
    capacityText: { fontSize: 12.5, fontWeight: '600', color: colors.slate },
});