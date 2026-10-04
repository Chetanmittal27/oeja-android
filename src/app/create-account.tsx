import Dropdown from '@/components/Dropdown';
import FieldError from '@/components/FieldError';
import PasswordRequirements from '@/components/PasswordRequirements';
import SuccessModal from '@/components/SuccessModal';
import { useVolunteerRegistration } from '@/context/VolunteerRegistrationContext';
import { Errors, hasErrors, isRequired, isValidDob, isValidEmail, isValidPassword, isValidPhone } from '@/utils/validation';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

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

export default function CreateAccount() {

    const { updateData: updateVolunteerData } = useVolunteerRegistration();
    const [role, setRole] = useState<Role>('patient');
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [dob, setDob] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [gender, setGender] = useState('');
    const [primaryLocation, setPrimaryLocation] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<Errors>({});
    const [showSuccess, setShowSuccess] = useState(false);

    const handleRoleSelect = (selected: Role) => {
        setRole(selected);
        if (selected === 'doctor') router.push('/doctor/basic-info');
        else if (selected === 'partner') router.push('/partner/partner-type');
        // patient and volunteer both fill out this same form — no redirect
    };

    const handleDateChange = (event: DateTimePickerEvent, selected?: Date) => {
        // Android shows a dialog that closes itself after any choice
        if (Platform.OS === 'android') setShowDatePicker(false);
        if (event.type === 'dismissed' || !selected) return;
        setDob(formatDob(selected));
        setErrors((prev) => ({ ...prev, dob: undefined }));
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
        else if (!isValidDob(dob)) next.dob = 'Enter a valid date as dd-mm-yyyy';
        if (!isRequired(gender)) next.gender = 'Please select a gender';
        if (role === 'volunteer' && !isRequired(primaryLocation)) next.primaryLocation = 'Primary location is required';
        if (!isRequired(password)) next.password = 'Password is required';
        else if (!isValidPassword(password)) next.password = 'Password does not meet all the requirements below';
        return next;
    };

    const handleCreateAccount = () => {
        const next = validate();
        setErrors(next);
        if (hasErrors(next)) return;

        if (role === 'volunteer') {
            // Basic account details are captured here; the volunteer-specific wizard
            // (Skills & Availability → Identity & Verification → Review) picks up next
            // and the account + volunteer profile are created together on final submit.
            updateVolunteerData({ firstName, lastName, email, phone, password, dob, gender, primaryLocation });
            router.push('/volunteer/skills-availability');
            return;
        }

        // TODO: send this to your backend patient registration endpoint
        console.log({ role, firstName, lastName, email, phone, dob, gender, password });
        setShowSuccess(true);
    };

    const handleSuccessClose = () => {
        setShowSuccess(false);
        router.replace('/signin');
    };

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <TouchableOpacity onPress={() => router.back()} style={styles.backRow}>
                    <Ionicons name="chevron-back" size={18} color="#1a1a2e" />
                    <Text style={styles.backText}>Back</Text>
                </TouchableOpacity>


                <View style={styles.header}>
                    <Text style={styles.getStarted}>Get started</Text>
                    <Text style={styles.title}>Create Account</Text>
                    <Text style={styles.subtitle}>Join Swasthsetu to manage your healthcare journey</Text>
                </View>

                <View style={styles.card}>
                    <Text style={styles.label}>I am registering as</Text>
                    <View style={styles.roleGrid}>
                        {ROLES.map((r) => {
                            const active = role === r.key;
                            return (
                                <TouchableOpacity key={r.key} style={[styles.roleCard, active && styles.roleCardActive]} onPress={() => handleRoleSelect(r.key)}>
                                    <Ionicons name={r.icon} size={20} color={active ? '#0047AB' : '#888'} />
                                    <Text style={[styles.roleText, active && styles.roleTextActive]}>{r.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>First name</Text>
                    <View style={[styles.inputWrapper, errors.firstName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="First name" placeholderTextColor="#aaa" value={firstName} onChangeText={setFirstName} />
                    </View>
                    <FieldError message={errors.firstName} />

                    <Text style={styles.label}>Last name</Text>
                    <View style={[styles.inputWrapper, errors.lastName && styles.inputWrapperError]}>
                        <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="Last name" placeholderTextColor="#aaa" value={lastName} onChangeText={setLastName} />
                    </View>
                    <FieldError message={errors.lastName} />

                    <Text style={styles.label}>Email address</Text>
                    <View style={[styles.inputWrapper, errors.email && styles.inputWrapperError]}>
                        <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="Email address" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                    </View>
                    <FieldError message={errors.email} />

                    <Text style={styles.label}>Phone number</Text>
                    <View style={[styles.inputWrapper, errors.phone && styles.inputWrapperError]}>
                        <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput style={styles.inputFlex} placeholder="9876543210" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
                    </View>
                    <FieldError message={errors.phone} />

                    <Text style={styles.label}>Date of birth</Text>
                    {Platform.OS === 'web' ? (
                        // Browsers have their own calendar via <input type="date">
                        <View style={[styles.inputWrapper, errors.dob && styles.inputWrapperError]}>
                            <Ionicons name="calendar-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                            {createElement('input', {
                                type: 'date',
                                value: dobToIso(dob),
                                onClick: (e: any) => { try { e.currentTarget.showPicker?.(); } catch { } },
                                min: '1900-01-01',
                                max: new Date().toISOString().slice(0, 10),
                                onChange: (e: any) => {
                                    const v = e.target.value as string;
                                    setDob(v ? isoToDob(v) : '');
                                    setErrors((prev) => ({ ...prev, dob: undefined }));
                                },
                                style: { flex: 1, padding: '12px 0', fontSize: 14, color: '#1a1a2e', border: 'none', outline: 'none', background: 'transparent', fontFamily: 'inherit' },
                            })}
                        </View>
                    ) : (
                        <>
                            <TouchableOpacity
                                activeOpacity={0.7}
                                style={[styles.inputWrapper, errors.dob && styles.inputWrapperError]}
                                onPress={() => setShowDatePicker(true)}
                            >
                                <Ionicons name="calendar-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                                <Text style={[styles.dobText, !dob && styles.dobPlaceholder]}>{dob || 'Select date of birth'}</Text>
                                <Ionicons name="chevron-down" size={16} color="#999" />
                            </TouchableOpacity>

                            {showDatePicker && (
                                <>
                                    <DateTimePicker
                                        value={parseDob(dob)}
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
                                <Ionicons name="location-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                                <TextInput style={styles.inputFlex} placeholder="Area or district you'll operate in" placeholderTextColor="#aaa" value={primaryLocation} onChangeText={setPrimaryLocation} />
                            </View>
                            <FieldError message={errors.primaryLocation} />
                        </>
                    )}

                    <Text style={styles.label}>Create password</Text>
                    <View style={[styles.inputWrapper, errors.password && styles.inputWrapperError]}>
                        <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
                        <TextInput
                            style={styles.inputFlex}
                            placeholder="Create a strong password"
                            placeholderTextColor="#aaa"
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={18} color="#999" />
                        </TouchableOpacity>
                    </View>
                    <FieldError message={errors.password} />
                    <PasswordRequirements password={password} />

                    <TouchableOpacity style={styles.createButton} onPress={handleCreateAccount} activeOpacity={0.85}>
                        <Text style={styles.createButtonText}>{role === 'volunteer' ? 'Continue to volunteer setup' : 'Create account'}</Text>
                        <Ionicons name="arrow-forward" size={18} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push('/signin')}>
                        <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.footer}>
                    <View style={styles.trustRow}>
                        <Ionicons name="shield-checkmark-outline" size={16} color="#0F9D6C" />
                        <Text style={styles.trustText}>Your data is encrypted and secure</Text>
                    </View>
                    <Text style={styles.footerBrand}>Swasthsetu</Text>
                    <View style={styles.footerLinks}>
                        <Text style={styles.footerLinkText}>Privacy Policy</Text>
                        <Text style={styles.footerDot}>·</Text>
                        <Text style={styles.footerLinkText}>Terms of Service</Text>
                        <Text style={styles.footerDot}>·</Text>
                        <Text style={styles.footerLinkText}>Help Center</Text>
                    </View>
                    <Text style={styles.footerCopyright}>© 2024 Swasthsetu Healthcare. All rights reserved.</Text>
                </View>
            </ScrollView>

            <SuccessModal
                visible={showSuccess}
                title="Signup Successful!"
                message="Your Swasthsetu account has been created. You can now sign in to continue."
                buttonText="Go to Sign In"
                onClose={handleSuccessClose}
            />

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({

    scroll: { flexGrow: 1, backgroundColor: '#F4F7FB', paddingTop: 55, paddingBottom: 40 },
    backRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 6 },
    backText: { fontSize: 13, color: '#1a1a2e', marginLeft: 2, fontWeight: '500' },
    header: { alignItems: 'center', marginTop: 14, marginBottom: 20, paddingHorizontal: 20 },
    getStarted: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 1, marginBottom: 8, textTransform: 'uppercase' },
    title: { fontSize: 26, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
    subtitle: { fontSize: 13, color: '#777', textAlign: 'center' },
    card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    label: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 8, marginTop: 14, textTransform: 'uppercase', letterSpacing: 0.3 },
    roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    roleCard: { width: '47%', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: '#e5e8ec', borderRadius: 12, paddingVertical: 16, backgroundColor: '#FAFBFC' },
    roleCardActive: { borderColor: '#0047AB', backgroundColor: '#EAF1FB' },
    roleText: { fontSize: 12, fontWeight: '700', color: '#888', textTransform: 'uppercase', letterSpacing: 0.3 },
    roleTextActive: { color: '#0047AB' },
    inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
    inputWrapperError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
    inputFlex: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
    dobText: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
    dobPlaceholder: { color: '#aaa' },
    pickerDone: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 14, marginTop: 4 },
    pickerDoneText: { fontSize: 14, fontWeight: '700', color: '#0047AB' },
    createButton: { flexDirection: 'row', backgroundColor: '#0047AB', marginTop: 26, paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
    createButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
    link: { textAlign: 'center', marginTop: 18, fontSize: 13, color: '#666' },
    linkBold: { color: '#0047AB', fontWeight: '700' },
    footer: { alignItems: 'center', marginTop: 32, paddingHorizontal: 20, paddingBottom: 20 },
    trustRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 20 },
    trustText: { fontSize: 12, color: '#0F9D6C', fontWeight: '600' },
    footerBrand: { fontSize: 15, fontWeight: '700', color: '#0047AB', marginBottom: 8 },
    footerLinks: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    footerLinkText: { fontSize: 11, color: '#888' },
    footerDot: { fontSize: 11, color: '#ccc', marginHorizontal: 6 },
    footerCopyright: { fontSize: 10, color: '#aaa', textAlign: 'center' },
});