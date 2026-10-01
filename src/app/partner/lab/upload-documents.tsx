import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import PartnerHeader from '@/components/partner/PartnerHeader';
import PartnerFooter from '@/components/partner/PartnerFooter';
import UploadCard from '@/components/partner/UploadCard';
import { usePartnerRegistration } from '@/context/PartnerRegistrationContext';

const FIELDS = [
  { key: 'labRegistration', title: 'Lab Registration', subtitle: 'Official certificate issued by the health department.', icon: 'document-text-outline' as const },
  { key: 'gstCertificate', title: 'GST Certificate', subtitle: 'Proof of tax registration for your medical business.', icon: 'newspaper-outline' as const },
  { key: 'ownerId', title: 'Owner ID', subtitle: 'Government-issued ID of the primary license holder.', icon: 'card-outline' as const },
];

export default function LabUploadDocuments() {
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
    router.push('/partner/lab/review');
  };

  return (
    <View style={styles.screen}>
      <PartnerHeader step={3} />
      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Text style={styles.title}>Upload Documents</Text>
        <Text style={styles.subtitle}>Please provide digital copies of your laboratory certifications and identity documents to verify your facility and complete the partnership.</Text>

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

        <View style={styles.guidelinesCard}>
          <Text style={styles.guidelinesTitle}>Upload Guidelines</Text>
          {['Max file size: 5MB per file', 'Formats: PDF, JPG, PNG', 'Ensure documents are clearly legible'].map((g) => (
            <View key={g} style={styles.guidelineRow}>
              <Ionicons name="checkmark-circle-outline" size={14} color="#fff" />
              <Text style={styles.guidelineText}>{g}</Text>
            </View>
          ))}
          <View style={styles.guidelinesNote}>
            <Text style={styles.guidelinesNoteText}>Your documents are stored securely in compliance with healthcare privacy regulations.</Text>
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
  subtitle: { fontSize: 13, color: '#888', marginBottom: 16, lineHeight: 19 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 12, color: '#A32D2D', flex: 1 },
  guidelinesCard: { backgroundColor: '#0047AB', borderRadius: 16, padding: 18, marginTop: 4 },
  guidelinesTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 10 },
  guidelineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  guidelineText: { fontSize: 12.5, color: '#EAF1FB' },
  guidelinesNote: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 10, padding: 10, marginTop: 8 },
  guidelinesNoteText: { fontSize: 11.5, color: '#EAF1FB', lineHeight: 16 },
});