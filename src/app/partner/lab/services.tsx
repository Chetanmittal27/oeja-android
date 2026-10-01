import { useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import ChipGroup from '@/components/partner/ChipGroup';
import Counter from '@/components/partner/Counter';
import Dropdown from '@/components/Dropdown';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';
import { Errors, hasErrors } from '@/utils/validation';

const TESTS = ['Blood', 'X-Ray', 'Pathology', 'Cardiology', 'Genetic', 'Microbiology'];
const TURNAROUND_OPTIONS = ['Same Day', '12 - 24 Hours', '24 - 48 Hours', '3 - 5 Days'];

export default function LabServices() {
  const { data, updateData } = usePartnerRegistration();
  const [testsOffered, setTestsOffered] = useState<string[]>(data.testsOffered);
  const [testingStations, setTestingStations] = useState(data.testingStations);
  const [turnaroundTime, setTurnaroundTime] = useState(data.turnaroundTime);
  const [homeCollection, setHomeCollection] = useState(data.homeCollection);
  const [errors, setErrors] = useState<Errors>({});

  const toggleTest = (value: string) =>
    setTestsOffered((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));

  const validate = (): Errors => {
    const next: Errors = {};
    if (testsOffered.length === 0) next.testsOffered = 'Select at least one test type';
    if (!turnaroundTime) next.turnaroundTime = 'Select a turnaround time';
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ testsOffered, testingStations, turnaroundTime, homeCollection });
    router.push('/partner/lab/upload-documents');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={2} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Services & Capacity</Text>
        <Text style={styles.subtitle}>Configure your diagnostic capabilities and operational limits to help patients find the right services.</Text>

        <View style={styles.card}>
          <Text style={styles.rowTitle}>Tests Offered</Text>
          <View style={{ marginTop: 10 }}>
            <ChipGroup options={TESTS} selected={testsOffered} onToggle={toggleTest} />
          </View>
          <FieldError message={errors.testsOffered} />
        </View>

        <View style={styles.card}>
          <Text style={styles.rowTitle}>Testing Stations</Text>
          <View style={{ marginTop: 12 }}>
            <Counter value={testingStations} onChange={setTestingStations} min={1} max={50} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.rowTitle}>Turnaround Time</Text>
          <View style={{ marginTop: 10 }}>
            <Dropdown placeholder="Select turnaround time" value={turnaroundTime} options={TURNAROUND_OPTIONS} onSelect={setTurnaroundTime} icon="time-outline" />
          </View>
          <FieldError message={errors.turnaroundTime} />
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowStart}>
              <Ionicons name="cube-outline" size={20} color="#0047AB" />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Home Collection</Text>
                <Text style={styles.rowSubtitle}>Offer sample pickup at patient location</Text>
              </View>
            </View>
            <Switch value={homeCollection} onValueChange={setHomeCollection} trackColor={{ true: '#0047AB' }} />
          </View>
        </View>

        <View style={styles.infoBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#0047AB" />
          <View style={{ flex: 1 }}>
            <Text style={styles.infoTitle}>Why this matters?</Text>
            <Text style={styles.infoText}>Accurate service listing ensures you only receive leads for tests you actually perform. Home collection increases patient reach by up to 40% in suburban areas.</Text>
          </View>
        </View>
      </ScrollView>
      <PartnerFooter onSaveDraft={() => {}} onContinue={handleNext} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 18, lineHeight: 19 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowStart: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  rowTitle: { fontSize: 14.5, fontWeight: '700', color: '#1a1a2e' },
  rowSubtitle: { fontSize: 12, color: '#888', marginTop: 2 },
  infoBanner: { flexDirection: 'row', gap: 10, backgroundColor: '#EAF1FB', borderRadius: 14, padding: 16 },
  infoTitle: { fontSize: 13, fontWeight: '700', color: '#0047AB', marginBottom: 4 },
  infoText: { fontSize: 12, color: '#555', lineHeight: 17 },
});