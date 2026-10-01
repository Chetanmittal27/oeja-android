import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import FormFooter from '@/components/FormFooter';
import InfoCard, { InfoRow } from '@/components/partner/InfoCard';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';

export default function LabReview() {
  const { data } = usePartnerRegistration();
  const [agreed, setAgreed] = useState(false);

  const handleSubmit = () => {
    if (!agreed) {
      Alert.alert('Confirmation required', 'Please confirm the declaration before submitting.');
      return;
    }
    // TODO: send `data` to your backend lab registration endpoint
    router.replace('/signin');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={4} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Review Your Application</Text>
        <Text style={styles.subtitle}>Please verify all information before submitting. Once submitted, your registration will enter the verification queue.</Text>

        <View style={styles.timelineBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#0047AB" />
          <View style={{ flex: 1 }}>
            <Text style={styles.timelineTitle}>Verification Timeline</Text>
            <Text style={styles.timelineText}>Our team typically reviews lab applications within 3-5 business days. You will receive an email notification once your status is updated.</Text>
          </View>
        </View>

        <InfoCard title="Organization" icon="business-outline" onEdit={() => router.push('/partner/lab/organization')}>
          <InfoRow label="Lab Name" value={data.organization.name} />
          <InfoRow label="Registration Number" value={data.organization.licenseNumber} />
          <InfoRow label="Primary Location" value={data.organization.address} />
        </InfoCard>

        <View style={styles.qualityBanner}>
          <Ionicons name="ribbon-outline" size={20} color="#fff" />
          <Text style={styles.qualityText}>Your facility is registered under Tier 1 diagnostic standards.</Text>
        </View>

        <InfoCard title="Services" icon="flask-outline" onEdit={() => router.push('/partner/lab/services')}>
          <View style={styles.chipRow}>
            {data.testsOffered.length ? (
              data.testsOffered.map((t) => (
                <View key={t} style={styles.reviewChip}>
                  <Text style={styles.reviewChipText}>{t}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.value}>No tests selected</Text>
            )}
          </View>
          <View style={styles.divider} />
          <View style={styles.rowBetween}>
            <Text style={styles.capacityLabel}>Testing Stations</Text>
            <Text style={styles.capacityValue}>{data.testingStations}</Text>
          </View>
        </InfoCard>

        <InfoCard title="Documents" icon="document-text-outline" onEdit={() => router.push('/partner/lab/upload-documents')}>
          {Object.entries(data.documents).map(([key, value]) =>
            value ? (
              <View key={key} style={styles.docRow}>
                <Ionicons name="document-outline" size={16} color="#666" />
                <Text style={styles.docText} numberOfLines={1}>{value}</Text>
                <Ionicons name="checkmark-circle" size={16} color="#0F9D6C" />
              </View>
            ) : null
          )}
        </InfoCard>

        <TouchableOpacity style={styles.declarationRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
            {agreed && <Ionicons name="checkmark" size={13} color="#fff" />}
          </View>
          <Text style={styles.declarationText}>
            <Text style={styles.declarationBold}>Declaration: </Text>
            I confirm that all information and documents provided are accurate and belong to this laboratory.
          </Text>
        </TouchableOpacity>
      </ScrollView>
      <FormFooter showBack onBack={() => router.back()} onNext={handleSubmit} nextLabel="Submit Application" />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 6 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
  timelineBanner: { flexDirection: 'row', gap: 10, backgroundColor: '#EAF1FB', borderRadius: 14, padding: 16, marginBottom: 16 },
  timelineTitle: { fontSize: 13, fontWeight: '700', color: '#0047AB', marginBottom: 4 },
  timelineText: { fontSize: 12, color: '#555', lineHeight: 17 },
  qualityBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#0047AB', borderRadius: 14, padding: 16, marginBottom: 14 },
  qualityText: { flex: 1, color: '#fff', fontSize: 12.5, fontWeight: '600', lineHeight: 18 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reviewChip: { backgroundColor: '#EAF1FB', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 10 },
  reviewChipText: { fontSize: 11.5, fontWeight: '600', color: '#0047AB' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  capacityLabel: { fontSize: 12.5, color: '#888', fontWeight: '600' },
  capacityValue: { fontSize: 16, color: '#0047AB', fontWeight: '700' },
  value: { fontSize: 13, color: '#888' },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  docText: { flex: 1, fontSize: 13, color: '#333' },
  declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, borderLeftWidth: 3, borderLeftColor: '#0047AB' },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center', marginTop: 1 },
  checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  declarationText: { flex: 1, fontSize: 12, color: '#666', lineHeight: 18 },
  declarationBold: { fontWeight: '700', color: '#1a1a2e' },
});