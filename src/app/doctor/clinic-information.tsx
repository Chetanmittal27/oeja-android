import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import FormFooter from '@/components/FormFooter';
import FieldError from '@/components/FieldError';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';
import { isRequired, isNumeric, Errors, hasErrors } from '@/utils/validation';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function ClinicInformation() {
  const { data, updateData } = useDoctorRegistration();
  const [clinicName, setClinicName] = useState(data.clinicName);
  const [clinicAddress, setClinicAddress] = useState(data.clinicAddress);
  const [consultationFee, setConsultationFee] = useState(data.consultationFee);
  const [availability, setAvailability] = useState<string[]>(data.availability);
  const [errors, setErrors] = useState<Errors>({});

  const toggleDay = (day: string) => {
    setAvailability((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!isRequired(clinicName)) next.clinicName = 'Clinic / hospital name is required';
    if (!isRequired(clinicAddress)) next.clinicAddress = 'Clinic address is required';
    if (!isRequired(consultationFee)) next.consultationFee = 'Consultation fee is required';
    else if (!isNumeric(consultationFee)) next.consultationFee = 'Enter a valid amount';
    if (availability.length === 0) next.availability = 'Select at least one available day';
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ clinicName, clinicAddress, consultationFee, availability });
    router.push('/doctor/upload-documents');
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <StepProgress steps={STEPS} currentStep={3} />
        <View style={styles.card}>
          <Text style={styles.stepLabel}>Step 3 of 4</Text>
          <Text style={styles.title}>Clinic Information</Text>
          <Text style={styles.subtitle}>Where and when patients can find you</Text>

          <Text style={styles.label}>Clinic / hospital name</Text>
          <View style={[styles.inputWrapper, errors.clinicName && styles.inputWrapperError]}>
            <Ionicons name="business-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. City Medical Center" placeholderTextColor="#aaa" value={clinicName} onChangeText={setClinicName} />
          </View>
          <FieldError message={errors.clinicName} />

          <Text style={styles.label}>Clinic address</Text>
          <View style={[styles.inputWrapper, errors.clinicAddress && styles.inputWrapperError]}>
            <Ionicons name="location-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. 123 Main St, City, State" placeholderTextColor="#aaa" value={clinicAddress} onChangeText={setClinicAddress} />
          </View>
          <FieldError message={errors.clinicAddress} />

          <Text style={styles.label}>Consultation fee (₹)</Text>
          <View style={[styles.inputWrapper, errors.consultationFee && styles.inputWrapperError]}>
            <Ionicons name="cash-outline" size={16} color="#999" style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. 500" placeholderTextColor="#aaa" value={consultationFee} onChangeText={setConsultationFee} keyboardType="number-pad" />
          </View>
          <FieldError message={errors.consultationFee} />

          <Text style={styles.label}>Availability</Text>
          {DAYS.map((day) => {
            const checked = availability.includes(day);
            return (
              <TouchableOpacity key={day} style={styles.dayRow} onPress={() => toggleDay(day)} activeOpacity={0.7}>
                <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                  {checked && <Ionicons name="checkmark" size={13} color="#fff" />}
                </View>
                <Text style={styles.dayText}>{day}</Text>
              </TouchableOpacity>
            );
          })}
          <FieldError message={errors.availability} />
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
  dayRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginTop: 8, backgroundColor: '#FAFBFC' },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc', marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  dayText: { fontSize: 14, color: '#333' },
});
