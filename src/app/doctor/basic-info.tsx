import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import StepProgress from '@/components/StepProgress';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];

export default function DoctorBasicInfo() {
  const { data, updateData } = useDoctorRegistration();
  const [firstName, setFirstName] = useState(data.firstName);
  const [lastName, setLastName] = useState(data.lastName);
  const [email, setEmail] = useState(data.email);
  const [phone, setPhone] = useState(data.phone);
  const [password, setPassword] = useState(data.password);

  const handleNext = () => {
    updateData({ firstName, lastName, email, phone, password });
    router.push('/doctor/professional-details');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <StepProgress steps={STEPS} currentStep={1} />
      <View style={styles.card}>
        <Text style={styles.stepLabel}>Step 1 of 4</Text>
        <Text style={styles.title}>Basic Information</Text>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>First name</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
              <TextInput style={styles.input} placeholder="John" placeholderTextColor="#aaa" value={firstName} onChangeText={setFirstName} />
            </View>
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Last name</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="person-outline" size={16} color="#999" style={{ marginRight: 8 }} />
              <TextInput style={styles.input} placeholder="Doe" placeholderTextColor="#aaa" value={lastName} onChangeText={setLastName} />
            </View>
          </View>
        </View>

        <Text style={styles.label}>Email address</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="mail-outline" size={16} color="#999" style={{ marginRight: 8 }} />
          <TextInput style={styles.input} placeholder="john@example.com" placeholderTextColor="#aaa" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        </View>

        <View style={styles.row}>
          <View style={styles.halfField}>
            <Text style={styles.label}>Phone number</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="call-outline" size={16} color="#999" style={{ marginRight: 8 }} />
              <TextInput style={styles.input} placeholder="9876543210" placeholderTextColor="#aaa" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            </View>
          </View>
          <View style={styles.halfField}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={16} color="#999" style={{ marginRight: 8 }} />
              <TextInput style={styles.input} placeholder="Min. 6 characters" placeholderTextColor="#aaa" value={password} onChangeText={setPassword} secureTextEntry />
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
          <Text style={styles.nextButtonText}>Next step</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/signin')}>
          <Text style={styles.link}>Already have an account? <Text style={styles.linkBold}>Sign in</Text></Text>
        </TouchableOpacity>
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
  nextButton: { flexDirection: 'row', backgroundColor: '#0047AB', marginTop: 26, paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  link: { textAlign: 'center', marginTop: 18, fontSize: 13, color: '#666' },
  linkBold: { color: '#0047AB', fontWeight: '700' },
  tipCard: { flexDirection: 'row', gap: 10, backgroundColor: '#EAF1FB', marginHorizontal: 16, marginTop: 16, borderRadius: 14, padding: 14, alignItems: 'flex-start' },
  tipText: { flex: 1, fontSize: 12, color: '#3a5a8c', lineHeight: 18 },
});