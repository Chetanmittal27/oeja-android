import Dropdown from '@/features/registration/components/Dropdown';
import FieldError from '@/features/registration/components/FieldError';
import PasswordRequirements from '@/features/registration/components/PasswordRequirements';
import SuccessModal from '@/features/registration/components/SuccessModal';
import { useVolunteerRegistration } from '@/features/registration/context/VolunteerRegistrationContext';
import { Errors, isRequired, isValidDob, isValidEmail, isValidPassword, isValidPhone } from '@/features/registration/utils/registrationValidation';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { router } from '@/features/registration/navigation/regRouter';
import { createElement, useRef, useState, type ChangeEvent } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import type { AuthStackParamList } from '@/app/navigation/navigationTypes';
import { useRegistrationSubmit } from '@/features/registration/hooks/useRegistrationSubmit';
import { registrationService } from '@/features/registration/services/registrationService';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import { colors } from "@/theme/colors";

type Role = 'patient' | 'doctor' | 'partner' | 'volunteer';

const ROLES: { key: Role; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: 'patient', label: 'Patient', icon: 'person-outline' },
    { key: 'doctor', label: 'Doctor', icon: 'medkit-outline' },
    { key: 'partner', label: 'Partner', icon: 'business-outline' },
    { key: 'volunteer', label: 'Volunteer', icon: 'people-outline' },
];

const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

const DEFAULT_PICKER_DATE = new Date(2000, 0, 1);
const MIN_PICKER_DATE = new Date(1900, 0, 1);

// Date -> "dd-mm-yyyy" (the format isValidDob expects)
const formatDob = (d: Date): string => {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${d.getFullYear()}`;
};

// "dd-mm-yyyy" -> Date (falls back to a sensible default when empty/invalid)
const parseDob = (value: string): Date => {
    const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
    if (!m) return DEFAULT_PICKER_DATE;
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return isNaN(d.getTime()) ? DEFAULT_PICKER_DATE : d;
};

// "dd-mm-yyyy" <-> "yyyy-mm-dd" (web's <input type="date"> uses the ISO form)
const dobToIso = (value: string): string => {
    const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
    return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
const isoToDob = (iso: string): string => {
    const [y, m, d] = iso.split('-');
    return `${d}-${m}-${y}`;
};

const formatTypedDob = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('-');
};

export function CreateAccountScreen() {

    const route = useRoute<RouteProp<AuthStackParamList, 'CreateAccount'>>();
    const { data: volunteerData, updateData: updateVolunteerData } = useVolunteerRegistration();
    const { busy, submit } = useRegistrationSubmit();
    // "Edit" on the volunteer review opens this screen again with the answers already filled in.
    const editingVolunteer = route.params?.role === 'volunteer';
    const prefill = editingVolunteer ? volunteerData : null;
    const [role, setRole] = useState<Role>(editingVolunteer ? 'volunteer' : 'patient');
    const [firstName, setFirstName] = useState(prefill?.firstName ?? '');
    const [lastName, setLastName] = useState(prefill?.lastName ?? '');
    const [email, setEmail] = useState(prefill?.email ?? '');
    const [phone, setPhone] = useState(prefill?.phone ?? '');
    const [dob, setDob] = useState(prefill?.dob ?? '');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const webDateInput = useRef<HTMLInputElement>(null);
    const [gender, setGender] = useState(prefill?.gender ?? '');
    const [primaryLocation, setPrimaryLocation] = useState(prefill?.primaryLocation ?? '');
    const [password, setPassword] = useState(prefill?.password ?? '');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
    const [showSuccess, setShowSuccess] = useState(false);
    const pickerDob = isValidDob(dob) ? dob : '';

    const handleRoleSelect = (selected: Role) => {
        // Doctor and partner have their own multi-step registration: open it, and keep this form on the
        // role the person had, so coming back does not show a "Doctor" chip over the patient form.
        if (selected === 'doctor') { router.push('/doctor/basic-info'); return; }
        if (selected === 'partner') { router.push('/partner/partner-type'); return; }
        // patient and volunteer both fill out this same form — no redirect
        if (selected !== role) setShowDatePicker(false);
        setRole(selected);
    };

    const updateDob = (value: string) => {
        setDob(value);
        setErrors((prev) => { const { dob: _dob, ...rest } = prev; return rest; });
    };

    const openDatePicker = () => {
        if (Platform.OS === 'web') {
            const input = webDateInput.current;
            try {
                if (input?.showPicker) {
                    input.showPicker();
                    return;
                }
            } catch {
                // The visible date input lets users open the calendar directly if the browser blocks showPicker.
            }
        } else {
            Keyboard.dismiss();
        }
        setShowDatePicker(true);
    };

    const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
        // Android shows a dialog that closes itself after any choice
        if (Platform.OS === 'android') setShowDatePicker(false);
        if (event.type === 'dismissed' || !selected) return;
        updateDob(formatDob(selected));
    };

    const validate = (): Errors => {
        const next: Errors = {};
        if (!isRequired(firstName)) next.firstName = 'First name is required';
        if (!isRequired(lastName)) next.lastName = 'Last name is required';
        if (!isRequired(email)) next.email = 'Email is required';
        else if (!isValidEmail(email)) next.email = 'Enter a valid email address';
        if (!isRequired(phone)) next.phone = 'Phone number is required';
        else if (!isValidPhone(phone)) next.phone = 'Enter a valid 10-digit mobile number';
        if (!isRequired(dob)) next.dob = 'Date of birth is required';
        else if (!isValidDob(dob)) next.dob = 'Enter a valid date as DD-MM-YYYY';
        if (!isRequired(gender)) next.gender = 'Please select a gender';
        if (role === 'volunteer' && !isRequired(primaryLocation)) next.primaryLocation = 'Primary location is required';
        if (!isRequired(password)) next.password = 'Password is required';
        else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
        return next;
    };

    const handleCreateAccount = async () => {
        const next = validate();
        setErrors(next);
        if (showValidationFeedback(Object.values(next))) return;

        if (role === 'volunteer') {
            // Basic account details are captured here; the volunteer-specific wizard
            // (Skills & Availability → Identity & Verification → Review) picks up next
            // and the account + volunteer profile are created together on final submit.
            updateVolunteerData({ firstName, lastName, email, phone, password, dob, gender, primaryLocation });
            router.push('/volunteer/skills-availability');
            return;
        }

        const ok = await submit(() => registrationService.registerPatient({ firstName, lastName, email, phone, dob, gender, password }));
        if (ok) setShowSuccess(true);
    };

    const handleSuccessClose = () => {
        setShowSuccess(false);
        router.replace('/signin');
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
            <PartnerHeader title="Registration" />
            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <View style={styles.header}>
                    <Text style={styles.getStarted}>Get started</Text>
                    <Text style={styles.title}>Create Account</Text>
                    <Text style={styles.subtitle}>Join Oeja SwasthSetu to manage your healthcare journey</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.label}>I am registering as</Text>
                    <View style={styles.roleGrid}>
                        {ROLES.map((r) => {
                            const active = role === r.key;
                            return (
                                <TouchableOpacity key={r.key} style={[styles.roleCard, active && styles.roleCardActive]} onPress={() => handleRoleSelect(r.key)}>
                                    <Ionicons name={r.icon} size={20} color={active ? colors.primary : colors.muted} />
                                    <Text style={[styles.roleText, active && styles.roleTextActive]}>{r.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>First name</Text>
                    <View style={[styles.inputWrapper, errors.firstName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="First name" placeholderTextColor={colors.placeholder} value={firstName} onChangeText={setFirstName} />
                    </View>
                    <FieldError message={errors.firstName} />

                    <Text style={styles.label}>Last name</Text>
                    <View style={[styles.inputWrapper, errors.lastName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="Last name" placeholderTextColor={colors.placeholder} value={lastName} onChangeText={setLastName} />
                    </View>
                    <FieldError message={errors.lastName} />

                    <Text style={styles.label}>Email address</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="Email address" placeholderTextColor={colors.placeholder} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <Text style={styles.label}>Phone number</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="9876543210" placeholderTextColor={colors.placeholder} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Date of birth</Text>
                    <View style={[styles.inputWrapper, errors.dob && styles.inputWrapperError]}>
                        <TextInput
                            style={styles.inputFlex}
                            accessibilityLabel="Date of birth"
                            placeholder="DD-MM-YYYY"
                            placeholderTextColor={colors.placeholder}
                            keyboardType="number-pad"
                            value={dob}
                            onChangeText={(value) => updateDob(formatTypedDob(value))}
                        />
                        <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel="Open date of birth calendar"
                            style={styles.calendarButton}
                            onPress={openDatePicker}
                        >
                            <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                        </TouchableOpacity>
                    </View>
                    {Platform.OS === 'web' ? (
                        // Browsers have their own calendar via <input type="date">
                        <View style={showDatePicker ? styles.inputWrapper : styles.hiddenWebDateInput}>
                            {createElement('input', {
                                type: 'date',
                                ref: webDateInput,
                                'aria-label': 'Select date of birth',
                                'aria-hidden': !showDatePicker,
                                tabIndex: showDatePicker ? undefined : -1,
                                value: dobToIso(pickerDob),
                                min: dobToIso(formatDob(MIN_PICKER_DATE)),
                                max: dobToIso(formatDob(new Date())),
                                onChange: (e: ChangeEvent<HTMLInputElement>) => {
                                    updateDob(e.target.value ? isoToDob(e.target.value) : '');
                                    setShowDatePicker(false);
                                },
                                style: showDatePicker
                                    ? { flex: 1, padding: '12px 0', fontSize: 14, color: colors.text, border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit' }
                                    : { width: '100%', height: '100%' },
                            })}
                        </View>
                    ) : showDatePicker && (
                        <>
                            <DateTimePicker
                                value={parseDob(pickerDob)}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                                maximumDate={new Date()}
                                minimumDate={MIN_PICKER_DATE}
                                onChange={handleDateChange}
                            />
                            {Platform.OS === 'ios' && (
                                <TouchableOpacity style={styles.pickerDone} onPress={() => setShowDatePicker(false)}>
                                    <Text style={styles.pickerDoneText}>Done</Text>
                                </TouchableOpacity>
                            )}
                        </>
                    )}
                    <FieldError message={errors.dob} />

                    <Text style={styles.label}>Gender</Text>
                    <Dropdown placeholder="Select gender" value={gender} options={GENDERS} onSelect={setGender} icon="male-female-outline" />
                    <FieldError message={errors.gender} />

                    {role === 'volunteer' && (
                        <>
                            <Text style={styles.label}>Primary Location</Text>
                            <View style={[styles.inputWrapper, errors.primaryLocation && styles.inputWrapperError]}>
                                <Ionicons name="location-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                                <TextInput style={styles.inputFlex} placeholder="Area or district you'll operate in" placeholderTextColor={colors.placeholder} value={primaryLocation} onChangeText={setPrimaryLocation} />
                            </View>
                            <FieldError message={errors.primaryLocation} />
                        </>
                    )}

                    <Text style={styles.label}>Create password</Text>
                    <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                        <Ionicons name="lock-closed-outline" size={16} color={colors.placeholder} style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.inputFlex}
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

                    <TouchableOpacity style={[styles.createButton, busy && { opacity: 0.6 }]} onPress={handleCreateAccount} disabled={busy} testID="form-submit" activeOpacity={0.85}>
                        <Text style={styles.createButtonText}>{busy ? 'Please wait…' : role === 'volunteer' ? 'Continue to volunteer setup' : 'Create account'}</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push('/signin')}>
                        <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <View style={styles.trustRow}>
                        <Ionicons name="shield-checkmark-outline" size={16} color={colors.success} />
                        <Text style={styles.trustText}>Your data is encrypted and secure</Text>
                    </View>
                    <Text style={styles.footerBrand}>Oeja SwasthSetu</Text>
                    <View style={styles.footerLinks}>
                        <Text style={styles.footerLinkText}>Privacy Policy</Text>
                        <Text style={styles.footerDot}>·</Text>
                        <Text style={styles.footerLinkText}>Terms of Service</Text>
                        <Text style={styles.footerDot}>·</Text>
                        <Text style={styles.footerLinkText}>Help Center</Text>
                    </View>
                    <Text style={styles.footerCopyright}>© 2026 Oeja SwasthSetu. All rights reserved.</Text>
                </View>
            </ScrollView>

            <SuccessModal
                visible={showSuccess}
                title="Signup Successful!"
                message="Your Oeja SwasthSetu account has been created. You can now sign in to continue."
                buttonText="Go to Sign In"
                onClose={handleSuccessClose}
            />

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({

    scroll: { flexGrow: 1, backgroundColor: colors.background, paddingTop: 12, paddingBottom: 40 },
    header: { alignItems: 'center', marginTop: 14, marginBottom: 20, paddingHorizontal: 20 },
    getStarted: { fontSize: 11, fontWeight: '700', color: colors.success, letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' },
    title: { fontSize: 26, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, textAlign: 'center' },
    card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: colors.slate, marginBottom: 8, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    roleCard: { width: '47%', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: 16, backgroundColor: colors.inputBg },
    roleCardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted, shadowColor: colors.primary, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
    roleText: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.3 },
    roleTextActive: { color: colors.primary },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, backgroundColor: colors.inputBg },
    inputWrapperError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    inputFlex: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
    calendarButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', marginRight: -8 },
    hiddenWebDateInput: { height: 1, width: 44, opacity: 0, alignSelf: 'flex-end' },
    pickerDone: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 14, marginTop: 4 },
    pickerDoneText: { fontSize: 14, fontWeight: '700', color: colors.primary },
    createButton: { flexDirection: 'row', backgroundColor: colors.primary, marginTop: 26, paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
    createButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    link: { textAlign: 'center', marginTop: 18, fontSize: 13, color: colors.slate },
    linkBold: { color: colors.primary, fontWeight: '700' },
    footer: { alignItems: 'center', marginTop: 32, paddingHorizontal: 20, paddingBottom: 20 },
    trustRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
    trustText: { fontSize: 12, color: colors.success, fontWeight: '600' },
    footerBrand: { fontSize: 15, fontWeight: '700', color: colors.primary, marginBottom: 8 },
    footerLinks: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    footerLinkText: { fontSize: 11, color: colors.muted },
    footerDot: { fontSize: 11, color: colors.trackOff, marginHorizontal: 6 },
    footerCopyright: { fontSize: 10, color: colors.placeholder, textAlign: 'center' },
});
