import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type Role = 'patient' | 'doctor' | 'partner' | 'volunteer';

const ROLES: { key: Role; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'patient', label: 'Patient', icon: 'person-outline' },
  { key: 'doctor', label: 'Doctor', icon: 'medkit-outline' },
  { key: 'partner', label: 'Partner', icon: 'business-outline' },
  { key: 'volunteer', label: 'Volunteer', icon: 'people-outline' },
];

export default function CreateAccount() {
  const [role, setRole] = useState<Role>('patient');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [password, setPassword] = useState('');

  const handleRoleSelect = (selected: Role) => {
    setRole(selected);
    if (selected === 'doctor') router.push('/doctor/basic-info');
    else if (selected === 'partner') router.push('/partner/partner-type' as any);
    else if (selected === 'volunteer') router.push('/volunteer/basic-info' as any);
    // patient stays here — no navigation
  };

  const handleCreateAccount = () => {
    // TODO: send this to your backend patient registration endpoint
    console.log({ role, firstName, lastName, email, phone, dob, gender, password });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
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

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>First name</Text>
            <TextInput style={styles.input} placeholder="First name" placeholderTextColor="#aaa" value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Last name</Text>
            <TextInput style={styles.input} placeholder="Last name" placeholderTextColor="#aaa" value={lastName} onChangeText={setLastName} />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>Email address</Text>
            <TextInput style={styles.input} placeholder="Email address" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Phone number</Text>
            <TextInput style={styles.input} placeholder="Phone number" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          </View>
        </View>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>Date of birth</Text>
            <TextInput style={styles.input} placeholder="dd-mm-yyyy" placeholderTextColor="#aaa" value={dob} onChangeText={setDob} />
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Gender</Text>
            <TextInput style={styles.input} placeholder="Select gender" placeholderTextColor="#aaa" value={gender} onChangeText={setGender} />
          </View>
        </View>

        <Text style={styles.label}>Create password</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.inputFlex} placeholder="Min. 6 characters" placeholderTextColor="#aaa" value={password} onChangeText={setPassword} secureTextEntry />
        </View>

        <TouchableOpacity style={styles.createButton} onPress={handleCreateAccount}>
          <Text style={styles.createButtonText}>Create account</Text>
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
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, backgroundColor: '#F4F7FB', paddingVertical: 40, justifyContent: 'center' },
  header: { alignItems: 'center', marginBottom: 20, paddingHorizontal: 20 },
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
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  input: { borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, color: '#1a1a2e', backgroundColor: '#FAFBFC' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#FAFBFC' },
  inputFlex: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#1a1a2e' },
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