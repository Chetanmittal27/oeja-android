import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import StepIntro from '@/features/registration/components/StepIntro';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import SegmentedControl from '@/features/registration/components/partner/SegmentedControl';
import FieldError from '@/features/registration/components/FieldError';
import PasswordRequirements from '@/features/registration/components/PasswordRequirements';
import { usePartnerRegistration } from '@/features/registration/context/PartnerRegistrationContext';
import { isRequired, isValidPassword, isValidPersonName, fitsPasswordBytes, PASSWORD_MAX_LENGTH, Errors } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";

const ROLES = ['Owner', 'Manager'] as const;

/**
 * Account step shared by every partner type: who is applying, and the password for signing in.
 * The backend creates the partner's login from the organization email entered earlier, so no second email is asked for.
 */
export function PartnerAccountScreen() {
    const { data, updateData } = usePartnerRegistration();
    const [contactFullName, setContactFullName] = useState(data.contactFullName);
    const [contactRole, setContactRole] = useState<typeof ROLES[number]>(data.contactRole || 'Owner');
    const [password, setPassword] = useState(data.password);
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Errors>({});

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(contactFullName)) next.contactFullName = 'Contact person name is required';
        else if (!isValidPersonName(contactFullName)) next.contactFullName = 'Use letters only (2-100 characters)';
        if (!isRequired(password)) next.password = 'Password is required';
        else if (password.length > PASSWORD_MAX_LENGTH || !fitsPasswordBytes(password)) next.password = `Password is too long (at most ${PASSWORD_MAX_LENGTH} English letters, digits or symbols)`;
        else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
        return next;
    };

    const blur = (key: string) => setErrors((prev) => ({ ...prev, [key]: validate()[key] ?? '' }));

    const handleNext = () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;
        updateData({ contactFullName: contactFullName.trim(), contactRole, password });
        const review = { hospital: '/partner/hospital/review', pharmacy: '/partner/pharmacy/review', lab: '/partner/lab/review', ambulance: '/partner/ambulance/review' } as const;
        router.push(data.partnerType ? review[data.partnerType] : '/partner/partner-type');
    };

    return (
        <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader step={3} />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                <StepIntro icon="person-circle-outline" title="Your Account" subtitle="Tell us who is applying and choose a password. You will sign in with your organization email." />

                <View style={styles.card}>
                    <Text style={styles.label}>Contact Person Name</Text>
                    <View style={[styles.inputWrapper, errors.contactFullName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.placeholder} value={contactFullName} onChangeText={(v) => { setContactFullName(v); if (errors.contactFullName) setErrors((p) => ({ ...p, contactFullName: '' })); }} onBlur={() => blur('contactFullName')} maxLength={100} autoCapitalize="words" />
                    </View>
                    <FieldError message={errors.contactFullName} />

                    <Text style={styles.label}>Your Role</Text>
                    <SegmentedControl options={[...ROLES]} value={contactRole} onChange={(v) => setContactRole(v as typeof ROLES[number])} />

                    <Text style={styles.label}>Sign-in Email</Text>
                    <View style={styles.readonly}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <Text style={styles.readonlyText}>{data.organization.email || '—'}</Text>
                    </View>

                    <Text style={styles.label}>Password</Text>
                    <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                        <Ionicons name="lock-closed-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.input} placeholder="Create a password" placeholderTextColor={colors.placeholder} value={password} onChangeText={(v) => { setPassword(v); if (errors.password) setErrors((p) => ({ ...p, password: '' })); }} onBlur={() => blur('password')} maxLength={PASSWORD_MAX_LENGTH + 1} autoCorrect={false} secureTextEntry={!showPassword} autoCapitalize="none" />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color={colors.placeholder} />
                        </TouchableOpacity>
                    </View>
                    <FieldError message={errors.password} />
                    <PasswordRequirements password={password} />
                </View>
            </ScrollView>
            <PartnerFooter onContinue={handleNext} />
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 8, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.3 },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    input: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    readonly: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: colors.surfaceMuted },
    readonlyText: { flex: 1, fontSize: 14, color: colors.slate },
});
