import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import StepProgress from '@/components/StepProgress';
import { useDoctorRegistration } from '@/context/DoctorRegistrationContext';

const STEPS = ['Basic information', 'Professional details', 'Clinic information', 'Upload documents'];
const DOCUMENT_FIELDS = [
  { key: 'medicalLicense', label: 'Medical license certificate' },
  { key: 'degreeCertificate', label: 'Degree certificate' },
  { key: 'governmentId', label: 'Government ID proof' },
] as const;

export default function UploadDocuments() {
  const { data, updateData } = useDoctorRegistration();
  const [documents, setDocuments] = useState(data.documents);
  const [error, setError] = useState('');

  const pickDocument = async (key: keyof typeof documents) => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'] });
    if (!result.canceled && result.assets?.[0]) {
      setDocuments((prev) => ({ ...prev, [key]: result.assets[0].name }));
      setError('');
    }
  };

  const handleSubmit = () => {
    const missing = DOCUMENT_FIELDS.some((f) => !documents[f.key]);
    if (missing) {
      setError('Please upload all required documents');
      return;
    }
    updateData({ documents });
    // TODO: send `data` (from context) to your backend registration endpoint here
    router.replace('/under-review' as any);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <StepProgress steps={STEPS} currentStep={4} />
      <View style={styles.card}>
        <Text style={styles.stepLabel}>Step 4 of 4</Text>
        <Text style={styles.title}>Upload Documents</Text>

        {!!error && (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color="#A32D2D" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Text style={styles.helperText}>Upload all required documents. Accepted: PDF, JPG, PNG — max 5MB each.</Text>

        {DOCUMENT_FIELDS.map((field) => (
          <View key={field.key} style={styles.docBlock}>
            <Text style={styles.docLabel}>{field.label} *</Text>
            <TouchableOpacity style={[styles.dropZone, documents[field.key] && styles.dropZoneFilled]} onPress={() => pickDocument(field.key)}>
              <Ionicons name={documents[field.key] ? 'checkmark-circle' : 'cloud-upload-outline'} size={22} color={documents[field.key] ? '#0F9D6C' : '#999'} />
              <Text style={styles.dropZoneText}>{documents[field.key] || 'Click to upload or drag and drop'}</Text>
            </TouchableOpacity>
          </View>
        ))}

        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={16} color="#333" />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.nextButtonFlex} onPress={handleSubmit}>
            <Text style={styles.nextButtonText}>Submit registration</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FB' },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 14 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 12, color: '#A32D2D', flex: 1 },
  helperText: { fontSize: 12, color: '#888', marginBottom: 16 },
  docBlock: { marginBottom: 14 },
  docLabel: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.3 },
  dropZone: { borderWidth: 1.5, borderColor: '#dde3ea', borderStyle: 'dashed', borderRadius: 12, backgroundColor: '#FAFBFC', paddingVertical: 24, alignItems: 'center', gap: 8 },
  dropZoneFilled: { borderColor: '#0F9D6C', borderStyle: 'solid', backgroundColor: '#EAF8F2' },
  dropZoneText: { fontSize: 12, color: '#777', textAlign: 'center', paddingHorizontal: 12 },
  buttonRow: { flexDirection: 'row', gap: 12, marginTop: 10 },
  backButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderColor: '#ddd', borderRadius: 14, paddingVertical: 15, paddingHorizontal: 20 },
  backButtonText: { fontSize: 14, fontWeight: '600', color: '#333' },
  nextButtonFlex: { flex: 1, flexDirection: 'row', backgroundColor: '#0047AB', paddingVertical: 15, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8 },
  nextButtonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});