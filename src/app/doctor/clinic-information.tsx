import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function ClinicInformation() {
  const { data, updateData } = useDoctorRegistration();
  const [clinicName, setClinicName] = useState(data.clinicName);
  const [clinicAddress, setClinicAddress] = useState(data.clinicAddress);
  const [consultationFee, setConsultationFee] = useState(data.consultationFee);
  const [availability, setAvailability] = useState<string[]>(data.availability);

  const toggleDay = (day: string) => {
    setAvailability((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleNext = () => {
    updateData({ clinicName, clinicAddress, consultationFee, availability });
    router.push('/doctor/upload-documents');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <StepProgress steps={STEPS} currentStep={3} />
      <View style={styles.card}>
        <Text style={styles.stepLabel}>Step 3 of 4</Text>
        <Text style={styles.title}>Clinic Information</Text>

        <Text style={styles.label}>Clinic / hospital name</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="business-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.input} placeholder="e.g. City Medical Center" placeholderTextColor="#aaa" value={clinicName} onChangeText={setClinicName} />
        </View>

        <Text style={styles.label}>Clinic address</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="location-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.input} placeholder="e.g. 123 Main St, City, State" placeholderTextColor="#aaa" value={clinicAddress} onChangeText={setClinicAddress} />
        </View>

        <Text style={styles.label}>Consultation fee (₹)</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="cash-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.input} placeholder="e.g. 500" placeholderTextColor="#aaa" value={consultationFee} onChangeText={setConsultationFee} keyboardType="number-pad" />
        </View>

        <Text style={styles.label}>Availability</Text>
        {DAYS.map((day) => {
          const checked = availability.includes(day);
          return (
            <TouchableOpacity key={day} style={styles.dayRow} onPress={() => toggleDay(day)}>
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Ionicons name="checkmark" size={13} color="#fff" />}
              </View>
              <Text style={styles.dayText}>{day}</Text>
            </TouchableOpacity>
          );
        })}

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={16} color="#333" />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.nextButtonFlex} onPress={handleNext}>
            <Text style={styles.nextButtonText}>Next step</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FB' },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 20 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  dayRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginTop: 8, backgroundColor: '#FAFBFC' },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  dayText: { fontSize: 14, color: '#333' },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 26 },
  backButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: '#ddd', borderRadius: 14, paddingVertical: 15, paddingHorizontal: 20 },
  backButtonText: { fontSize: 14, fontWeight: '600', color: '#333' },
  nextButtonFlex: { flex: 1, flexDirection: 'row', backgroundColor: '#0047AB', paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});