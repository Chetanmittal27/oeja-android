import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/features/registration/components/StepProgress';
import FormFooter from '@/features/registration/components/FormFooter';
import FieldError from '@/features/registration/components/FieldError';
import { useDoctorRegistration } from '@/features/registration/context/DoctorRegistrationContext';
import { isRequired, isNumeric, Errors, hasErrors } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function DoctorClinicScreen() {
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
            <Ionicons name="business-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. City Medical Center" placeholderTextColor={colors.placeholder} value={clinicName} onChangeText={setClinicName} />
          </View>
          <FieldError message={errors.clinicName} />

          <Text style={styles.label}>Clinic address</Text>
          <View style={[styles.inputWrapper, errors.clinicAddress && styles.inputWrapperError]}>
            <Ionicons name="location-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. 123 Main St, City, State" placeholderTextColor={colors.placeholder} value={clinicAddress} onChangeText={setClinicAddress} />
          </View>
          <FieldError message={errors.clinicAddress} />

          <Text style={styles.label}>Consultation fee (₹)</Text>
          <View style={[styles.inputWrapper, errors.consultationFee && styles.inputWrapperError]}>
            <Ionicons name="cash-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
            <TextInput style={styles.input} placeholder="e.g. 500" placeholderTextColor={colors.placeholder} value={consultationFee} onChangeText={setConsultationFee} keyboardType="number-pad" />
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
  screen: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: colors.success, letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 12.5, color: colors.muted, marginBottom: 16 },
  label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
  inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
  input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
  dayRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, marginTop: 8, backgroundColor: colors.inputBg },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: colors.trackOff, marginRight: 10, justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 14, color: colors.slate },
});
