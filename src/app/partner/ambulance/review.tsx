import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import FormFooter from '@/components/FormFooter';
import InfoCard, { InfoRow } from '@/components/partner/InfoCard';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';

export default function AmbulanceReview() {
  const { data } = usePartnerRegistration();
  const [agreed, setAgreed] = useState(false);

  const handleSubmit = () => {
    if (!agreed) {
      Alert.alert('Confirmation required', 'Please confirm all data is accurate before submitting.');
      return;
    }
    // TODO: send `data` to your backend ambulance registration endpoint
    router.replace('/signin');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={4} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Review Your Application</Text>
        <Text style={styles.subtitle}>Please verify the information provided before final submission. This information will be used for compliance and verification purposes.</Text>

        <View style={styles.timelineBanner}>
          <Ionicons name="information-circle-outline" size={16} color="#0047AB" />
          <View style={{ flex: 1 }}>
            <Text style={styles.timelineTitle}>Submission Notice</Text>
            <Text style={styles.timelineText}>Our compliance team will review your application within 24-48 business hours. You will receive an email notification once your partner status is approved.</Text>
          </View>
        </View>

        <InfoCard title="Organization" icon="business-outline" onEdit={() => router.push('/partner/ambulance/organization')}>
          <InfoRow label="Legal Name" value={data.organization.name} />
          <InfoRow label="Registration ID" value={data.organization.licenseNumber} />
          <InfoRow label="Primary Operating Base" value={data.organization.address} />
        </InfoCard>

        <InfoCard title="Fleet Details" icon="car-outline" onEdit={() => router.push('/partner/ambulance/fleet-details')}>
          {data.vehicles.map((v, i) => (
            <View key={v.id} style={styles.fleetRow}>
              <View style={styles.fleetIcon}>
                <Ionicons name="car-outline" size={18} color="#0047AB" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fleetType}>{v.type || `Vehicle ${i + 1}`}</Text>
                <Text style={styles.fleetMeta}>{v.vehicleNumber || 'No vehicle number'} · Driver: {v.driverName || '—'}</Text>
              </View>
              <View style={styles.verifiedPill}>
                <Text style={styles.verifiedText}>Verified VDS</Text>
              </View>
            </View>
          ))}
        </InfoCard>

        <InfoCard title="Documents" icon="document-text-outline" onEdit={() => router.push('/partner/ambulance/upload-documents')}>
          {Object.entries(data.documents).map(([key, value]) =>
            value ? (
              <View key={key} style={styles.docRow}>
                <Ionicons name="document-outline" size={16} color="#D64545" />
                <Text style={styles.docText} numberOfLines={1}>{value}</Text>
              </View>
            ) : null
          )}
        </InfoCard>

        <TouchableOpacity style={styles.declarationRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.8}>
          <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
            {agreed && <Ionicons name="checkmark" size={13} color="#fff" />}
          </View>
          <Text style={styles.declarationText}>I confirm all data is accurate.</Text>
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
  fleetRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  fleetIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#EAF1FB', justifyContent: 'center', alignItems: 'center' },
  fleetType: { fontSize: 13, fontWeight: '700', color: '#1a1a2e' },
  fleetMeta: { fontSize: 11, color: '#888', marginTop: 2 },
  verifiedPill: { backgroundColor: '#EAF8F2', borderRadius: 12, paddingVertical: 4, paddingHorizontal: 8 },
  verifiedText: { fontSize: 10, fontWeight: '700', color: '#0F9D6C' },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  docText: { flex: 1, fontSize: 13, color: '#333' },
  declarationRow: { flexDirection: 'row', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 16, alignItems: 'center' },
  checkbox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: '#ccc', justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  declarationText: { flex: 1, fontSize: 13, color: '#333', fontWeight: '500' },
});