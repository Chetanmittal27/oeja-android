import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import Dropdown from '@/components/Dropdown';
import FormFooter from '@/components/FormFooter';
import FieldError from '@/components/FieldError';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';
import { isRequired, isNumeric, isValidYear, Errors, hasErrors } from '@/utils/validation';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const SPECIALIZATIONS = ['General Physician', 'Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic', 'Gynecologist', 'Psychiatrist', 'Dentist', 'ENT Specialist', 'Neurologist'];
const DEGREES = ['MBBS', 'MD', 'MS', 'DM', 'MCh', 'DNB', 'Other'];

export default function ProfessionalDetails() {
  const { data, updateData } = useDoctorRegistration();
  const [specialization, setSpecialization] = useState(data.specialization);
  const [registrationNumber, setRegistrationNumber] = useState(data.registrationNumber);
  const [yearsOfExperience, setYearsOfExperience] = useState(data.yearsOfExperience);
  const [qualifications, setQualifications] = useState(data.qualifications);
  const [errors, setErrors] = useState<Errors>({});

  const addQualification = () => setQualifications([...qualifications, { degree: '', institution: '', year: '' }]);
  const updateQualification = (index: number, field: string, value: string) => {
    const updated = [...qualifications];
    updated[index] = { ...updated[index], [field]: value };
    setQualifications(updated);
  };
  const removeQualification = (index: number) => setQualifications(qualifications.filter((_, i) => i !== index));

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(specialization)) next.specialization = 'Please select a specialization';
    if (!isRequired(registrationNumber)) next.registrationNumber = 'Registration number is required';
    if (!isRequired(yearsOfExperience)) next.yearsOfExperience = 'Years of experience is required';
    else if (!isNumeric(yearsOfExperience)) next.yearsOfExperience = 'Enter a valid number';
    else if (Number(yearsOfExperience) > 70) next.yearsOfExperience = 'Enter a realistic number of years';

    qualifications.forEach((q, i) => {
      if (!isRequired(q.degree)) next[`qDegree${i}`] = 'Select a degree';
      if (!isRequired(q.institution)) next[`qInstitution${i}`] = 'Institution is required';
      if (!isRequired(q.year)) next[`qYear${i}`] = 'Year is required';
      else if (!isValidYear(q.year)) next[`qYear${i}`] = 'Enter a valid year';
    });
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ specialization, registrationNumber, yearsOfExperience, qualifications });
    router.push('/doctor/clinic-information');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <StepProgress steps={STEPS} currentStep={2} />
        <View style={styles.card}>
          <Text style={styles.stepLabel}>Step 2 of 4</Text>
          <Text style={styles.title}>Professional Details</Text>
          <Text style={styles.subtitle}>Share your qualifications and medical registration</Text>

          <Text style={styles.label}>Specialization</Text>
          <Dropdown placeholder="Select specialization" value={specialization} options={SPECIALIZATIONS} onSelect={setSpecialization} icon="medkit-outline" />
          <FieldError message={errors.specialization} />

          <Text style={styles.label}>Medical registration no.</Text>
          <View style={[styles.inputWrapper, errors.registrationNumber && styles.inputWrapperError]}>
            <Ionicons name="document-text-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. MCI123456" placeholderTextColor="#aaa" value={registrationNumber} onChangeText={setRegistrationNumber} autoCapitalize="characters" />
          </View>
          <FieldError message={errors.registrationNumber} />

          <Text style={styles.label}>Years of experience</Text>
          <View style={[styles.inputWrapper, errors.yearsOfExperience && styles.inputWrapperError]}>
            <Ionicons name="calendar-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. 10" placeholderTextColor="#aaa" value={yearsOfExperience} onChangeText={setYearsOfExperience} keyboardType="number-pad" maxLength={2} />
          </View>
          <FieldError message={errors.yearsOfExperience} />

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

              <Text style={styles.qualFieldLabel}>Degree</Text>
              <Dropdown placeholder="Select degree" value={q.degree} options={DEGREES} onSelect={(val) => updateQualification(index, 'degree', val)} />
              <FieldError message={errors[`qDegree${index}`]} />

              <Text style={styles.qualFieldLabel}>Institution</Text>
              <View style={[styles.inputWrapper, errors[`qInstitution${index}`] && styles.inputWrapperError]}>
                <Ionicons name="school-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                <TextInput style={styles.input} placeholder="e.g. AIIMS Delhi" placeholderTextColor="#aaa" value={q.institution} onChangeText={(val) => updateQualification(index, 'institution', val)} />
              </View>
              <FieldError message={errors[`qInstitution${index}`]} />

              <Text style={styles.qualFieldLabel}>Year of completion</Text>
              <View style={[styles.inputWrapper, errors[`qYear${index}`] && styles.inputWrapperError]}>
                <Ionicons name="time-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                <TextInput style={styles.input} placeholder="2020" placeholderTextColor="#aaa" value={q.year} onChangeText={(val) => updateQualification(index, 'year', val)} keyboardType="number-pad" maxLength={4} />
              </View>
              <FieldError message={errors[`qYear${index}`]} />
            </View>
          ))}
        </View>
      </ScrollView>

      <FormFooter showBack onBack={() => router.back()} onNext={handleNext} nextLabel="Next step" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  subtitle: { fontSize: 12.5, color: '#888', marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
  qualHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
  addAnother: { fontSize: 12, fontWeight: '700', color: '#0047AB' },
  qualCard: { backgroundColor: '#FAFBFC', borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: '#eee' },
  qualCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  qualCardTitle: { fontSize: 12, fontWeight: '700', color: '#555' },
  qualFieldLabel: { fontSize: 10.5, fontWeight: '700', color: '#888', marginBottom: 6, marginTop: 10, textTransform: 'uppercase', letterSpacing: 0.3 },
});
