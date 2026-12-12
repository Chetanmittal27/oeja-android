import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import Dropdown from '@/features/registration/components/Dropdown';
import FormFooter from '@/features/registration/components/FormFooter';
import FieldError from '@/features/registration/components/FieldError';
import { useDoctorRegistration } from '@/features/registration/context/DoctorRegistrationContext';
import { isRequired, isNumeric, isValidYear, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const SPECIALIZATIONS = ['General Physician', 'Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic', 'Gynecologist', 'Psychiatrist', 'Dentist', 'ENT Specialist', 'Neurologist'];
const DEGREES = ['MBBS', 'MD', 'MS', 'DM', 'MCh', 'DNB', 'Other'];

export function DoctorProfessionalScreen() {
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
            else if (!isValidYear(q.year)) next[`qYear${i}`] = 'Enter a year between 1980 and now';
        });
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ specialization, registrationNumber, yearsOfExperience, qualifications });
        router.push('/doctor/clinic-information');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader title="Doctor Registration" step={2} totalSteps={4} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <StepIntro icon="ribbon-outline" title="Professional Details" subtitle="Share your qualifications and medical registration" />
                <View style={styles.card}>

                    <Text style={styles.label}>Specialization</Text>
                    <Dropdown placeholder="Select specialization" value={specialization} options={SPECIALIZATIONS} onSelect={setSpecialization} icon="medkit-outline" />
                    <FieldError message={errors.specialization} />

                    <Text style={styles.label}>Medical registration no.</Text>
                    <View style={[styles.inputWrapper, errors.registrationNumber && styles.inputWrapperError]}>
                        <Ionicons name="document-text-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="e.g. MCI123456" placeholderTextColor={colors.placeholder} value={registrationNumber} onChangeText={setRegistrationNumber} autoCapitalize="characters" />
                    </View>
                    <FieldError message={errors.registrationNumber} />

                    <Text style={styles.label}>Years of experience</Text>
                    <View style={[styles.inputWrapper, errors.yearsOfExperience && styles.inputWrapperError]}>
                        <Ionicons name="calendar-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="e.g. 10" placeholderTextColor={colors.placeholder} value={yearsOfExperience} onChangeText={setYearsOfExperience} keyboardType="number-pad" maxLength={2} />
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
                                        <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
                                    </TouchableOpacity>
                                )}
                            </View>

                            <Text style={styles.qualFieldLabel}>Degree</Text>
                            <Dropdown placeholder="Select degree" value={q.degree} options={DEGREES} onSelect={(val) => updateQualification(index, 'degree', val)} />
                            <FieldError message={errors[`qDegree${index}`]} />

                            <Text style={styles.qualFieldLabel}>Institution</Text>
                            <View style={[styles.inputWrapper, errors[`qInstitution${index}`] && styles.inputWrapperError]}>
                                <Ionicons name="school-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                                <TextInput style={styles.input} placeholder="e.g. AIIMS Delhi" placeholderTextColor={colors.placeholder} value={q.institution} onChangeText={(val) => updateQualification(index, 'institution', val)} />
                            </View>
                            <FieldError message={errors[`qInstitution${index}`]} />

                            <Text style={styles.qualFieldLabel}>Year of completion</Text>
                            <View style={[styles.inputWrapper, errors[`qYear${index}`] && styles.inputWrapperError]}>
                                <Ionicons name="time-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                                <TextInput style={styles.input} placeholder="2020" placeholderTextColor={colors.placeholder} value={q.year} onChangeText={(val) => updateQualification(index, 'year', val)} keyboardType="number-pad" maxLength={4} />
                            </View>
                            <FieldError message={errors[`qYear${index}`]} />
                        </View>
                    ))}
                </View>
            </ScrollView>

            <FormFooter onNext={handleNext} nextLabel="Next step" />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 6, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    qualHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 },
    addAnother: { fontSize: 12, fontWeight: '700', color: colors.primary },
    qualCard: { backgroundColor: colors.inputBg, borderRadius: 12, padding: 14, marginTop: 10, borderWidth: 1, borderColor: colors.line },
    qualCardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    qualCardTitle: { fontSize: 12, fontWeight: '700', color: colors.slate },
    qualFieldLabel: { fontSize: 10.5, fontWeight: '700', color: colors.muted, marginBottom: 6, marginTop: 10, textTransform: 'uppercase', letterSpacing: 0.3 },
});
