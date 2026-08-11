import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import StepProgress from '@/components/StepProgress';
import FormFooter from '@/components/FormFooter';
import SuccessModal from '@/components/SuccessModal';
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
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({});
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const pickDocument = async (key: keyof typeof documents) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'] });
      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 5 * 1024 * 1024) {
          setError(`"${asset.name}" is larger than 5MB. Please choose a smaller file.`);
          return;
        }
        setDocuments((prev) => ({ ...prev, [key]: asset.name }));
        setFieldErrors((prev) => ({ ...prev, [key]: false }));
        setError('');
      }
    } catch {
      setError('Something went wrong while picking the file. Please try again.');
    }
  };

  const handleSubmit = () => {
    const missing: Record<string, boolean> = {};
    DOCUMENT_FIELDS.forEach((f) => {
      if (!documents[f.key]) missing[f.key] = true;
    });

    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setError('Please upload all required documents to continue');
      return;
    }

    setError('');
    updateData({ documents });
    // TODO: send `data` (from context) to your backend registration endpoint here
    setShowSuccess(true);
  };

  const handleSuccessClose = () => {
    setShowSuccess(false);
    router.replace('/signin');
  };

  return (
    <View style={styles.screen}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
        <StepProgress steps={STEPS} currentStep={4} />
        <View style={styles.card}>
          <Text style={styles.stepLabel}>Step 4 of 4</Text>
          <Text style={styles.title}>Upload Documents</Text>
          <Text style={styles.subtitle}>We verify every doctor before they go live on Swasthsetu</Text>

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
              <TouchableOpacity
                style={[
                  styles.dropZone,
                  documents[field.key] && styles.dropZoneFilled,
                  fieldErrors[field.key] && styles.dropZoneError,
                ]}
                onPress={() => pickDocument(field.key)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={documents[field.key] ? 'checkmark-circle' : 'cloud-upload-outline'}
                  size={22}
                  color={documents[field.key] ? '#0F9D6C' : fieldErrors[field.key] ? '#D64545' : '#999'}
                />
                <Text style={styles.dropZoneText}>{documents[field.key] || 'Click to upload or drag and drop'}</Text>
              </TouchableOpacity>
              {fieldErrors[field.key] && <Text style={styles.fieldErrorText}>This document is required</Text>}
            </View>
          ))}
        </View>
      </ScrollView>

      <FormFooter showBack onBack={() => router.back()} onNext={handleSubmit} nextLabel="Submit registration" />

      <SuccessModal
        visible={showSuccess}
        title="Registration Submitted!"
        message="Your documents are under review. We'll notify you by email once your profile is verified."
        buttonText="Go to Sign In"
        onClose={handleSuccessClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F7FB' },
  container: { flex: 1 },
  card: { backgroundColor: '#fff', marginHorizontal: 16, borderRadius: 20, padding: 22, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  stepLabel: { fontSize: 11, fontWeight: '700', color: '#0F9D6C', letterSpacing: 0.5, marginBottom: 6 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 4 },
  subtitle: { fontSize: 12.5, color: '#888', marginBottom: 16 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FCEBEB', borderRadius: 10, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 12, color: '#A32D2D', flex: 1 },
  helperText: { fontSize: 12, color: '#888', marginBottom: 16 },
  docBlock: { marginBottom: 14 },
  docLabel: { fontSize: 11, fontWeight: '700', color: '#555', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.3 },
  dropZone: { borderWidth: 1.5, borderColor: '#dde3ea', borderStyle: 'dashed', borderRadius: 12, backgroundColor: '#FAFBFC', paddingVertical: 24, alignItems: 'center', gap: 8 },
  dropZoneFilled: { borderColor: '#0F9D6C', borderStyle: 'solid', backgroundColor: '#EAF8F2' },
  dropZoneError: { borderColor: '#D64545', backgroundColor: '#FDF3F3' },
  dropZoneText: { fontSize: 12, color: '#777', textAlign: 'center', paddingHorizontal: 12 },
  fieldErrorText: { fontSize: 11, color: '#D64545', marginTop: 4, fontWeight: '600' },
});
