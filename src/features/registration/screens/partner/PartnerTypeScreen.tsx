import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import PartnerHeader from '@/features/registration/components/partner/PartnerHeader';
import PartnerFooter from '@/features/registration/components/partner/PartnerFooter';
import FieldError from '@/features/registration/components/FieldError';
import PartnerTypeCard from '@/features/registration/components/partner/PartnerTypeCard';
import { usePartnerRegistration, PartnerType } from '@/features/registration/context/PartnerRegistrationContext';
import { colors } from "@/theme/colors";
import { showValidationFeedback } from '@/services/alerts/appAlert';

const TYPES: { key: PartnerType; label: string; description: string; icon: any }[] = [
  { key: 'hospital', label: 'Hospital/Clinic', description: 'Offer in-patient or out-patient care services.', icon: 'business-outline' },
  { key: 'ambulance', label: 'Ambulance', description: 'Provide emergency transport services.', icon: 'car-outline' },
  { key: 'lab', label: 'Lab', description: 'Offer diagnostic tests and lab reports.', icon: 'flask-outline' },
  { key: 'pharmacy', label: 'Pharmacy', description: 'Sell and deliver medicines.', icon: 'medkit-outline' },
];

export function PartnerTypeScreen() {
  const { data, updateData } = usePartnerRegistration();
  const [selected, setSelected] = useState<PartnerType | null>(data.partnerType);
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (!selected) {
      const message = 'Please choose your organization type to continue';
      setError(message);
      showValidationFeedback([message], 'Choose an organization type');
      return;
    }
    setError('');
    // Documents are keyed per type; files picked for another type must not be submitted with this one.
    updateData(selected === data.partnerType ? { partnerType: selected } : { partnerType: selected, documents: {} });

    if (selected === 'pharmacy') router.push('/partner/pharmacy/organization');
    else if (selected === 'lab') router.push('/partner/lab/organization');
    else if (selected === 'ambulance') router.push('/partner/ambulance/organization');
    else if (selected === 'hospital') router.push('/partner/hospital/organization');
  };

    return (
        <View style={styles.screen}>
            <PartnerHeader />
            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={styles.title}>What type of partner are you?</Text>
                <Text style={styles.subtitle}>This determines the information we'll ask for next.</Text>

                {TYPES.map((t) => (
                    <PartnerTypeCard
                        key={t.key}
                        label={t.label}
                        description={t.description}
                        icon={t.icon}
                        active={selected === t.key}
                        onPress={() => { setSelected(t.key); setError(''); }}
                    />
                ))}
                <FieldError message={error} />
            </ScrollView>
            <PartnerFooter onContinue={handleContinue} />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    container: { flex: 1 },
    title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: 6 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 20 },
});
