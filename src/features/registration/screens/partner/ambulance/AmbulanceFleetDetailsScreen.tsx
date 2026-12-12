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
import { isRequired, isValidAddress, isValidDrivingLicense, isValidOrgMobile, isValidPersonName, isValidVehicleNumber, MAX_VEHICLES, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const VEHICLE_TYPES = ['Basic Life Support (BLS)', 'Advanced Life Support (ALS)', 'Mobile ICU', 'Patient Transport'];

export function AmbulanceFleetDetailsScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [vehicles, setVehicles] = useState<Vehicle[]>(data.vehicles);
    const [baseLocation, setBaseLocation] = useState(data.baseLocation);
    const [serviceRadius, setServiceRadius] = useState(data.serviceRadius);
    const [available247, setAvailable247] = useState(data.available247);
    const [errors, setErrors] = useState<Errors>({});

    const addVehicle = () => {
        if (vehicles.length >= MAX_VEHICLES) {
            setErrors((prev) => ({ ...prev, vehicles: `You can add up to ${MAX_VEHICLES} vehicles` }));
            return;
        }
        const id = `${Date.now()}-${Math.round(Math.random() * 1e6)}`; // list key only, not security-relevant
        setVehicles((prev) => [...prev, { id, vehicleNumber: '', type: '', driverName: '', driverPhone: '', licenseNumber: '' }]);
        clear('vehicles');
    };

    const removeVehicle = (id: string) => {
        setVehicles((prev) => prev.filter((v) => v.id !== id));
        setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.endsWith(id) && k !== 'vehicles')));
    };

    const updateVehicle = (id: string, field: keyof Vehicle, value: string) =>
        setVehicles((prev) => prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)));

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(baseLocation)) next.baseLocation = 'Base location is required';
        else if (!isValidAddress(baseLocation)) next.baseLocation = 'Base location must be 3-300 characters';
        if (vehicles.length === 0) next.vehicles = 'Add at least one vehicle';
        else if (vehicles.length > MAX_VEHICLES) next.vehicles = `You can add up to ${MAX_VEHICLES} vehicles`;
        if (!Number.isInteger(serviceRadius) || serviceRadius < 1 || serviceRadius > 100) next.serviceRadius = 'Service radius must be 1-100 km';
        const seen = new Set<string>();
        vehicles.forEach((v) => {
            const plate = v.vehicleNumber.trim().toUpperCase().replace(/[\s-]/g, '');
            if (!isRequired(v.vehicleNumber)) next[`vNumber${v.id}`] = 'Vehicle number is required';
            else if (!isValidVehicleNumber(v.vehicleNumber)) next[`vNumber${v.id}`] = 'Use 4-20 letters, digits or -';
            else if (seen.has(plate)) next[`vNumber${v.id}`] = 'This vehicle number is already added';
            seen.add(plate);
            if (!VEHICLE_TYPES.includes(v.type)) next[`vType${v.id}`] = 'Select a vehicle type';
            if (!isRequired(v.driverPhone)) next[`vPhone${v.id}`] = 'Driver phone number is required';
            else if (!isValidOrgMobile(v.driverPhone)) next[`vPhone${v.id}`] = 'Enter a valid 10-digit mobile number (starting 6-9)';
            if (!isRequired(v.driverName)) next[`vDriver${v.id}`] = 'Driver name is required';
            else if (!isValidPersonName(v.driverName)) next[`vDriver${v.id}`] = 'Use letters only (2-100 characters)';
            if (!isRequired(v.licenseNumber)) next[`vLicense${v.id}`] = 'Licence number is required';
            else if (!isValidDrivingLicense(v.licenseNumber)) next[`vLicense${v.id}`] = 'Use 6-20 letters, digits or -';
        });
        return next;
    };

    const blur = (key: string) => setErrors((prev) => ({ ...prev, [key]: validate()[key] ?? '' }));
    const clear = (key: string) => { if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' })); };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ vehicles: vehicles.map((v) => ({ ...v, vehicleNumber: v.vehicleNumber.trim().toUpperCase(), driverName: v.driverName.trim(), driverPhone: v.driverPhone.trim(), licenseNumber: v.licenseNumber.trim().toUpperCase() })), baseLocation: baseLocation.trim(), serviceRadius, available247 });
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
                            <TextInput style={styles.input} placeholder="e.g. AMB-2024-001" placeholderTextColor={colors.placeholder} value={v.vehicleNumber} onChangeText={(val) => { clear(`vNumber${v.id}`); updateVehicle(v.id, 'vehicleNumber', val); }} onBlur={() => blur(`vNumber${v.id}`)} maxLength={20} autoCapitalize="characters" autoCorrect={false} />
                        </View>
                        <FieldError message={errors[`vNumber${v.id}`]} />

                        <Text style={styles.label}>Type</Text>
                        <Dropdown placeholder="Select type" value={v.type} options={VEHICLE_TYPES} onSelect={(val) => { clear(`vType${v.id}`); updateVehicle(v.id, 'type', val); }} />
                        <FieldError message={errors[`vType${v.id}`]} />

                        <Text style={styles.label}>Driver Name</Text>
                        <View style={[styles.inputWrapper, errors[`vDriver${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="Full Legal Name" placeholderTextColor={colors.placeholder} value={v.driverName} onChangeText={(val) => { clear(`vDriver${v.id}`); updateVehicle(v.id, 'driverName', val); }} onBlur={() => blur(`vDriver${v.id}`)} maxLength={100} autoCapitalize="words" />
                        </View>
                        <FieldError message={errors[`vDriver${v.id}`]} />

                        <Text style={styles.label}>Driver Phone Number</Text>
                        <View style={[styles.inputWrapper, errors[`vPhone${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="98110 00047" placeholderTextColor={colors.placeholder} value={v.driverPhone} onChangeText={(val) => { clear(`vPhone${v.id}`); updateVehicle(v.id, 'driverPhone', val.replace(/[^0-9+\s\-()]/g, '')); }} onBlur={() => blur(`vPhone${v.id}`)} maxLength={18} keyboardType="phone-pad" />
                        </View>
                        <FieldError message={errors[`vPhone${v.id}`]} />

                        <Text style={styles.label}>License Number</Text>
                        <View style={[styles.inputWrapper, errors[`vLicense${v.id}`] && styles.inputWrapperError]}>
                            <TextInput style={styles.input} placeholder="DL-XXXX-XXXXXX" placeholderTextColor={colors.placeholder} value={v.licenseNumber} onChangeText={(val) => { clear(`vLicense${v.id}`); updateVehicle(v.id, 'licenseNumber', val); }} onBlur={() => blur(`vLicense${v.id}`)} maxLength={20} autoCapitalize="characters" autoCorrect={false} />
                        </View>
                        <FieldError message={errors[`vLicense${v.id}`]} />
                    </View>
                ))}

                <FieldError message={errors.vehicles} />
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
                        <TextInput style={styles.input} placeholder="Enter base address" placeholderTextColor={colors.placeholder} value={baseLocation} onChangeText={(val) => { clear('baseLocation'); setBaseLocation(val); }} onBlur={() => blur('baseLocation')} maxLength={300} />
                    </View>
                    <FieldError message={errors.baseLocation} />

                    <Text style={styles.label}>Service Radius (km)</Text>
                    <Counter value={serviceRadius} onChange={(v) => { setServiceRadius(v); clear('serviceRadius'); }} min={1} max={100} />
                    <FieldError message={errors.serviceRadius} />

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
