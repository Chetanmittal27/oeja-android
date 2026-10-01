import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import Dropdown from '@/components/Dropdown';
import Counter from '@/components/partner/Counter';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration, Vehicle } from '@/context/PartnerRegistrationContext';
import { isRequired, Errors, hasErrors } from '@/utils/validation';

const VEHICLE_TYPES = ['Basic Life Support (BLS)', 'Advanced Life Support (ALS)', 'Mobile ICU', 'Patient Transport'];

export default function AmbulanceFleetDetails() {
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
        <Text style={styles.title}>Fleet Details</Text>
        <Text style={styles.subtitle}>Configure your ambulance fleet and operational service areas to help us route emergencies efficiently.</Text>

        {vehicles.map((v, index) => (
          <View key={v.id} style={styles.vehicleCard}>
            <View style={styles.vehicleHeader}>
              <View style={styles.vehicleHeaderLeft}>
                <Ionicons name="car-outline" size={16} color="#0047AB" />
                <Text style={styles.vehicleTitle}>Vehicle #{index + 1}</Text>
              </View>
              {vehicles.length > 1 && (
                <TouchableOpacity onPress={() => removeVehicle(v.id)}>
                  <Ionicons name="trash-outline" size={18} color="#D64545" />
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.label}>Vehicle Number</Text>
            <View style={[styles.inputWrapper, errors[`vNumber${v.id}`] && styles.inputWrapperError]}>
              <TextInput style={styles.input} placeholder="e.g. AMB-2024-001" placeholderTextColor="#aaa" value={v.vehicleNumber} onChangeText={(val) => updateVehicle(v.id, 'vehicleNumber', val)} autoCapitalize="characters" />
            </View>
            <FieldError message={errors[`vNumber${v.id}`]} />

            <Text style={styles.label}>Type</Text>
            <Dropdown placeholder="Select type" value={v.type} options={VEHICLE_TYPES} onSelect={(val) => updateVehicle(v.id, 'type', val)} />
            <FieldError message={errors[`vType${v.id}`]} />

            <Text style={styles.label}>Driver Name</Text>
            <View style={[styles.inputWrapper, errors[`vDriver${v.id}`] && styles.inputWrapperError]}>
              <TextInput style={styles.input} placeholder="Full Legal Name" placeholderTextColor="#aaa" value={v.driverName} onChangeText={(val) => updateVehicle(v.id, 'driverName', val)} />
            </View>
            <FieldError message={errors[`vDriver${v.id}`]} />

            <Text style={styles.label}>License Number</Text>
            <View style={[styles.inputWrapper, errors[`vLicense${v.id}`] && styles.inputWrapperError]}>
              <TextInput style={styles.input} placeholder="DL-XXXX-XXXXXX" placeholderTextColor="#aaa" value={v.licenseNumber} onChangeText={(val) => updateVehicle(v.id, 'licenseNumber', val)} autoCapitalize="characters" />
            </View>
            <FieldError message={errors[`vLicense${v.id}`]} />
          </View>
        ))}

        <TouchableOpacity style={styles.addVehicleBtn} onPress={addVehicle} activeOpacity={0.75}>
          <Ionicons name="add-circle-outline" size={18} color="#0047AB" />
          <Text style={styles.addVehicleText}>Add Another Vehicle</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <View style={styles.rowStart}>
            <Ionicons name="location-outline" size={16} color="#0047AB" />
            <Text style={styles.sectionTitle}>Service Coverage</Text>
          </View>

          <Text style={styles.label}>Base Location</Text>
          <View style={[styles.inputWrapper, errors.baseLocation && styles.inputWrapperError]}>
            <Ionicons name="navigate-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="Enter base address" placeholderTextColor="#aaa" value={baseLocation} onChangeText={setBaseLocation} />
          </View>
          <FieldError message={errors.baseLocation} />

          <Text style={styles.label}>Service Radius (km)</Text>
          <Counter value={serviceRadius} onChange={setServiceRadius} min={1} max={100} />

          <View style={[styles.rowBetween, { marginTop: 18 }]}>
            <View>
              <Text style={styles.rowTitle}>24/7 Availability</Text>
              <Text style={styles.rowSubtitle}>Toggle if fleet operates round the clock</Text>
            </View>
            <Switch value={available247} onValueChange={setAvailable247} trackColor={{ true: '#0047AB' }} />
          </View>

          <View style={styles.capacityBanner}>
            <Ionicons name="stats-chart-outline" size={16} color="#0047AB" />
            <Text style={styles.capacityText}>Fleet Capacity: {vehicles.length} Active Vehicles</Text>
          </View>
        </View>
      </ScrollView>
      <PartnerFooter onSaveDraft={() => {}} onContinue={handleNext} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
  vehicleCard: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, borderLeftWidth: 3, borderLeftColor: '#0047AB', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  vehicleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  vehicleHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  vehicleTitle: { fontSize: 13.5, fontWeight: '700', color: '#1a1a2e' },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  addVehicleBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: '#0047AB', borderStyle: 'dashed', borderRadius: 12, paddingVertical: 14, marginBottom: 16 },
  addVehicleText: { fontSize: 13, fontWeight: '700', color: '#0047AB' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#0047AB', textTransform: 'uppercase', letterSpacing: 0.5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '700', color: '#1a1a2e' },
  rowSubtitle: { fontSize: 11.5, color: '#888', marginTop: 2 },
  capacityBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F4F7FB', borderRadius: 10, padding: 12, marginTop: 18 },
  capacityText: { fontSize: 12.5, fontWeight: '600', color: '#333' },
});