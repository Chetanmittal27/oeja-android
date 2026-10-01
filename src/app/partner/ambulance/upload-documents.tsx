import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import UploadCard from '@/components/partner/UploadCard';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';

const FIELDS = [
  { key: 'vehicleRegistration', title: 'Vehicle Registration', subtitle: 'Official document from DMV confirming ownership and specs.', icon: 'car-outline' as const },
  { key: 'serviceLicense', title: 'Service License', subtitle: 'Active license to operate as a medical transport provider.', icon: 'shield-checkmark-outline' as const },
  { key: 'driverLicenseId', title: 'Driver License/ID', subtitle: 'Government-issued ID for the primary operator.', icon: 'card-outline' as const },
];

export default function AmbulanceUploadDocuments() {
  const { data, updateData } = usePartnerRegistration();
  const [documents, setDocuments] = useState<Record<string, string | null>>(data.documents);
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');

  const handleNext = () => {
    const missing: Record<string, boolean> = {};
    FIELDS.forEach((f) => {
      if (!documents[f.key]) missing[f.key] = true;
    });
    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setError('Please upload all required documents to continue');
      return;
    }
    setError('');
    updateData({ documents });
    router.push('/partner/ambulance/review');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={3} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Upload Documents</Text>
        <Text style={styles.subtitle}>Please provide clear, legible copies of the following documents to verify your ambulance service eligibility.</Text>

        {!!error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color="#A32D2D" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {FIELDS.map((f) => (
          <UploadCard
            key={f.key}
            icon={f.icon}
            title={f.title}
            subtitle={f.subtitle}
            value={documents[f.key] ?? null}
            error={fieldErrors[f.key]}
            onPicked={(name) => {
              setDocuments((prev) => ({ ...prev, [f.key]: name }));
              setFieldErrors((prev) => ({ ...prev, [f.key]: false }));
              setError('');
            }}
            onError={setError}
          />
        ))}

        <View style={styles.noteBanner}>
          <Ionicons name="information-circle-outline" size={14} color="#666" />
          <Text style={styles.noteText}>Ensure all four corners of the document are visible in the photo. Blurred or cropped documents will delay your registration approval process by up to 5 business days.</Text>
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
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 12, color: '#A32D2D', flex: 1 },
  noteBanner: { flexDirection: 'row', gap: 8, backgroundColor: '#EAF1FB', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#DCE7F8' },
  noteText: { flex: 1, fontSize: 11.5, color: '#333', lineHeight: 16 },
});