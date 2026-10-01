import { useState } from 'react';
import { View, Text, Switch, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import ChipGroup from '@/components/partner/ChipGroup';
import OperatingHoursRow, { DayHours } from '@/components/partner/OperatingHoursRow';
import FieldError from '@/components/FieldError';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';
import { Errors, hasErrors } from '@/utils/validation';

const CATEGORIES = ['Prescription Only', 'Over-the-Counter', 'Chronic Care', 'Vitamins & Supplements', 'Cold & Flu', 'Maternal Care', 'Vaccines'];

export default function PharmacyServices() {
  const { data, updateData } = usePartnerRegistration();
  const [homeDelivery, setHomeDelivery] = useState(data.homeDelivery);
  const [categories, setCategories] = useState<string[]>(data.categoriesStocked);
  const [is24Hour, setIs24Hour] = useState(data.is24Hour);
  const [hours, setHours] = useState<DayHours[]>(data.operatingHours);
  const [errors, setErrors] = useState<Errors>({});

  const toggleCategory = (value: string) =>
    setCategories((prev) => (prev.includes(value) ? prev.filter((c) => c !== value) : [...prev, value]));

  const updateHourEntry = (index: number, next: DayHours) => {
    const updated = [...hours];
    updated[index] = next;
    setHours(updated);
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (categories.length === 0) next.categories = 'Select at least one category';
    return next;
  };

  const handleNext = () => {
    const next = validate();
    setErrors(next);
    if (hasErrors(next)) return;
    updateData({ homeDelivery, categoriesStocked: categories, is24Hour, operatingHours: hours });
    router.push('/partner/pharmacy/upload-documents');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={2} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Services</Text>
        <Text style={styles.subtitle}>Define the operational capabilities and service reach of your pharmacy branch.</Text>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowStart}>
              <Ionicons name="car-outline" size={20} color="#0047AB" style={styles.rowIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Home Delivery</Text>
                <Text style={styles.rowSubtitle}>Enable prescription drop-off for patients</Text>
              </View>
            </View>
            <Switch value={homeDelivery} onValueChange={setHomeDelivery} trackColor={{ true: '#0047AB' }} />
          </View>
        </View>

        <View style={styles.card}>
          <Ionicons name="reader-outline" size={20} color="#0F9D6C" />
          <Text style={styles.rowTitle}>Categories Stocked</Text>
          <Text style={[styles.rowSubtitle, { marginBottom: 12 }]}>Select all medicine categories available in-store</Text>
          <ChipGroup options={CATEGORIES} selected={categories} onToggle={toggleCategory} />
          <FieldError message={errors.categories} />
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowStart}>
              <Ionicons name="time-outline" size={20} color="#666" style={styles.rowIcon} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Operating Hours</Text>
                <Text style={styles.rowSubtitle}>Set your weekly schedule</Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.smallLabel}>24-Hour Pharmacy</Text>
              <Switch value={is24Hour} onValueChange={setIs24Hour} trackColor={{ true: '#0047AB' }} />
            </View>
          </View>

          {!is24Hour &&
            hours.map((entry, index) => (
              <OperatingHoursRow key={entry.day} entry={entry} onChange={(next) => updateHourEntry(index, next)} />
            ))}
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
  subtitle: { fontSize: 13, color: '#888', marginBottom: 18 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 14, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowStart: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10 },
  rowIcon: {},
  rowTitle: { fontSize: 14.5, fontWeight: '700', color: '#1a1a2e', marginTop: 8 },
  rowSubtitle: { fontSize: 12, color: '#888', marginTop: 2 },
  smallLabel: { fontSize: 10, color: '#888', marginBottom: 4, fontWeight: '600' },
});