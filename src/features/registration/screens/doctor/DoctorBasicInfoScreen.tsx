import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import FormFooter from '@/features/registration/components/FormFooter';
import FieldError from '@/features/registration/components/FieldError';
import PasswordRequirements from '@/features/registration/components/PasswordRequirements';
import { useDoctorRegistration } from '@/features/registration/context/DoctorRegistrationContext';
import { isRequired, isValidEmail, isValidPhone, isValidPassword, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";


export function DoctorBasicInfoScreen() {
    const { data, updateData } = useDoctorRegistration();
    const [firstName, setFirstName] = useState(data.firstName);
    const [lastName, setLastName] = useState(data.lastName);
    const [email, setEmail] = useState(data.email);
    const [phone, setPhone] = useState(data.phone);
    const [password, setPassword] = useState(data.password);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Errors>({});

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(firstName)) next.firstName = 'First name is required';
        if (!isRequired(lastName)) next.lastName = 'Last name is required';
        if (!isRequired(email)) next.email = 'Email is required';
        else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
        if (!isRequired(phone)) next.phone = 'Phone number is required';
        else if (!isValidPhone(phone)) next.phone = 'Enter a valid 10-digit mobile number';
        if (!isRequired(password)) next.password = 'Password is required';
        else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
        return next;
    };

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ firstName, lastName, email, phone, password });
        router.push('/doctor/professional-details');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader title="Doctor Registration" step={1} totalSteps={4} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <StepIntro icon="person-outline" title="Basic Information" subtitle="Tell us a little about yourself to get started" />
                <View style={styles.card}>

                    <Text style={styles.label}>First name</Text>
                    <View style={[styles.inputWrapper, errors.firstName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="John" placeholderTextColor={colors.placeholder} value={firstName} onChangeText={setFirstName} />
                    </View>
                    <FieldError message={errors.firstName} />

                    <Text style={styles.label}>Last name</Text>
                    <View style={[styles.inputWrapper, errors.lastName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="Doe" placeholderTextColor={colors.placeholder} value={lastName} onChangeText={setLastName} />
                    </View>
                    <FieldError message={errors.lastName} />

                    <Text style={styles.label}>Email address</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="john@example.com" placeholderTextColor={colors.placeholder} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <Text style={styles.label}>Phone number</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="9876543210" placeholderTextColor={colors.placeholder} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Password</Text>
                    <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                        <Ionicons name="lock-closed-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.input}
                            placeholder="Create a strong password"
                            placeholderTextColor={colors.placeholder}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.placeholder} />
                        </TouchableOpacity>
                    </View>
                    <FieldError message={errors.password} />
                    <PasswordRequirements password={password} />

                    <TouchableOpacity onPress={() => router.push('/signin')}>
                        <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
                    </TouchableOpacity>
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
    link: { textAlign: 'center', marginTop: 20, fontSize: 13, color: colors.slate },
    linkBold: { color: colors.primary, fontWeight: '700' },
});
