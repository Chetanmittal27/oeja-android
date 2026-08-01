import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import Dropdown from '@/components/Dropdown';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const SPECIALIZATIONS = ['General Physician', 'Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic', 'Gynecologist', 'Psychiatrist', 'Dentist', 'ENT Specialist', 'Neurologist'];
const DEGREES = ['MBBS', 'MD', 'MS', 'DM', 'MCh', 'DNB', 'Other'];

export default function ProfessionalDetails() {
  const { data, updateData } = useDoctorRegistration();
  const [specialization, setSpecialization] = useState(data.specialization);
  const [registrationNumber, setRegistrationNumber] = useState(data.registrationNumber);
  const [yearsOfExperience, setYearsOfExperience] = useState(data.yearsOfExperience);
  const [qualifications, setQualifications] = useState(data.qualifications);

  const addQualification = () => setQualifications([...qualifications, { degree: '', institution: '', year: '' }]);
  const updateQualification = (index: number, field: string, value: string) => {
    const updated = [...qualifications];
    updated[index] = { ...updated[index], [field]: value };
    setQualifications(updated);
  };
  const removeQualification = (index: number) => setQualifications(qualifications.filter((_, i) => i !== index));

  const handleNext = () => {
    updateData({ specialization, registrationNumber, yearsOfExperience, qualifications });
    router.push('/doctor/clinic-information');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <StepProgress steps={STEPS} currentStep={2} />
      <View style={styles.card}>
        <Text style={styles.stepLabel}>Step 2 of 4</Text>
        <Text style={styles.title}>Professional Details</Text>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>Specialization</Text>
            <Dropdown placeholder="Select specialization" value={specialization} options={SPECIALIZATIONS} onSelect={setSpecialization} icon="medkit-outline" />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Medical registration no.</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="document-text-outline" size={16} color="#999" style={{ marginRight: 8 }} />
              <TextInput style={styles.input} placeholder="e.g. MCI123456" placeholderTextColor="#aaa" value={registrationNumber} onChangeText={setRegistrationNumber} />
            </View>
          </View>
        </View>

        <Text style={styles.label}>Years of experience</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="calendar-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.input} placeholder="e.g. 10" placeholderTextColor="#aaa" value={yearsOfExperience} onChangeText={setYearsOfExperience} keyboardType="number-pad" />
        </View>

        <View style={styles.qualHeaderRow}>
          <Text style={styles.label}>Qualifications</Text>
          <TouchableOpacity onPress={addQualification}>
            <Text style={styles.addAnother}>+ Add another</Text>
          </TouchableOpacity>
        </View>

        {qualifications.map((q, index) => (
          <View key={index} style={styles.qualCard}>
            <View style={styles.qualCardHeader}>
              <Text style={styles.qualCardTitle}>Qualification {index + 1}</Text>
              {qualifications.length > 1 && (
                <TouchableOpacity onPress={() => removeQualification(index)}>
                  <Ionicons name="close-circle-outline" size={18} color="#E24B4A" />
                </TouchableOpacity>
              )}
            </View>
            <View style={styles.qualRow}>
              <View style={{ flex: 1 }}>
                <Dropdown placeholder="Degree" value={q.degree} options={DEGREES} onSelect={(val) => updateQualification(index, 'degree', val)} />
              </View>
              <TextInput style={[styles.qualInput, { flex: 1.2 }]} placeholder="Institution" placeholderTextColor="#aaa" value={q.institution} onChangeText={(val) => updateQualification(index, 'institution', val)} />
              <TextInput style={[styles.qualInput, { flex: 0.7 }]} placeholder="2026" placeholderTextColor="#aaa" value={q.year} onChangeText={(val) => updateQualification(index, 'year', val)} keyboardType="number-pad" maxLength={4} />
            </View>
          </View>
        ))}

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
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 12, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  qualHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  addAnother: { fontSize: 12, fontWeight: '700', color: '#0047AB' },
  qualCard: { backgroundColor: '#FAFBFC', borderRadius: 12, padding: 12, marginTop: 10, borderWidth: 1, borderColor: '#eee' },
  qualCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  qualCardTitle: { fontSize: 12, fontWeight: '700', color: '#555' },
  qualRow: { flexDirection: 'row', gap: 8 },
  qualInput: { borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 11, fontSize: 13, color: '#1a1a2e', backgroundColor: '#fff' },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 26 },
  backButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: '#ddd', borderRadius: 14, paddingVertical: 15, paddingHorizontal: 20 },
  backButtonText: { fontSize: 14, fontWeight: '600', color: '#333' },
  nextButtonFlex: { flex: 1, flexDirection: 'row', backgroundColor: '#0047AB', paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});