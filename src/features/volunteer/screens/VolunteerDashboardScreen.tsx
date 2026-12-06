import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { View, Text, TouchableOpacity, Switch, StyleSheet, ScrollView, Alert } from 'react-native';
import { useAuthStore } from '@/features/auth/store/authStore';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

const CHANNELS = ['In-App', 'SMS', 'Email'];

type AssignmentStatus = 'notified' | 'accepted' | 'acknowledged' | 'declined' | 'closed';

interface Assignment {
    title: string;
    patientSummary: string;
    dispatchedAgo: string;
    status: AssignmentStatus;
}

const INITIAL_ASSIGNMENT: Assignment = {
    title: 'Emergency at 123 Medical Lane',
    patientSummary: 'Patient: Male, 45, reported severe chest pain and shortness of breath.',
    dispatchedAgo: 'Dispatched 2 mins ago',
    status: 'notified',
};

const STATUS_LABEL: Record<AssignmentStatus, string> = {
    notified: 'NOTIFIED',
    accepted: 'ACCEPTED',
    acknowledged: 'ACKNOWLEDGED',
    declined: 'DECLINED',
    closed: 'CLOSED',
};

export function VolunteerDashboardScreen() {
    const insets = useSafeAreaInsets();
    const signOut = useAuthStore((state) => state.signOut);
    const [available, setAvailable] = useState(true);
    const [channels, setChannels] = useState<string[]>(['In-App']);
    const [location, setLocation] = useState('Sector 45, Gurgaon');
    const [assignment, setAssignment] = useState<Assignment | null>(INITIAL_ASSIGNMENT);

    const toggleChannel = (channel: string) =>
        setChannels((prev) => (prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel]));

    const useGpsLocation = () => {
        // TODO: replace with a real device-location lookup (expo-location)
        setLocation('Fetching current location…');
        setTimeout(() => setLocation('Sector 45, Gurgaon'), 600);
    };

    const updateAssignmentStatus = (status: AssignmentStatus) => {
        if (status === 'closed') {
            setAssignment(null);
            return;
        }
        setAssignment((prev) => (prev ? { ...prev, status } : prev));
    };

    const handleDecline = () => {
        Alert.alert('Decline assignment?', 'This assignment will be routed to the next available volunteer.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Decline', style: 'destructive', onPress: () => updateAssignmentStatus('declined') },
        ]);
    };

    return (
        <View style={styles.screen}>
            <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={signOut} hitSlop={10} accessibilityRole="button" accessibilityLabel="Sign out">
                        <Ionicons name="log-out-outline" size={22} color={colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.brand}>SwasthSetu</Text>
                    <View style={styles.onlineToggle}>
                        <Text style={styles.onlineLabel}>{available ? 'Online' : 'Offline'}</Text>
                        <Switch value={available} onValueChange={setAvailable} trackColor={{ true: colors.success }} />
                    </View>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                <Text style={styles.title}>Volunteer Operations</Text>
                <Text style={styles.subtitle}>Control your availability, notification channels, and active assignments.</Text>

                <View style={[styles.card, styles.cardAccentGreen]}>
                    <View style={styles.statusRow}>
                        <View style={[styles.statusDot, available ? styles.statusDotOn : styles.statusDotOff]} />
                        <Text style={styles.statusText}>{available ? 'Available for Dispatch' : 'Not Available'}</Text>
                    </View>

                    <TouchableOpacity
                        style={[styles.primaryBtn, !available && styles.primaryBtnAlt]}
                        onPress={() => setAvailable(!available)}
                        activeOpacity={0.85}
                    >
                        <Text style={styles.primaryBtnText}>{available ? 'Go Offline' : 'Go Online'}</Text>
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <Text style={styles.sectionLabel}>Notification Channels</Text>
                    <View style={styles.chipRow}>
                        {CHANNELS.map((c) => {
                            const active = channels.includes(c);
                            return (
                                <TouchableOpacity
                                    key={c}
                                    style={[styles.chip, active && styles.chipActive]}
                                    onPress={() => toggleChannel(c)}
                                    activeOpacity={0.75}
                                >
                                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                <View style={[styles.card, styles.cardAccentBlue]}>
                    <Text style={styles.sectionLabel}>Current Location</Text>
                    <View style={styles.locationRow}>
                        <Ionicons name="location-outline" size={18} color={colors.primary} />
                        <Text style={styles.locationText}>{location}</Text>
                    </View>
                    <TouchableOpacity style={styles.secondaryBtn} onPress={useGpsLocation} activeOpacity={0.8}>
                        <Ionicons name="locate-outline" size={16} color={colors.primary} />
                        <Text style={styles.secondaryBtnText}>Use My GPS Location</Text>
                    </TouchableOpacity>
                </View>

                {assignment && (
                    <View style={[styles.card, styles.cardAccentRed, styles.assignmentCard]}>
                        <View style={styles.assignmentHeader}>
                            <Text style={styles.assignmentTitle}>Active Assignment</Text>
                            <View style={styles.statusBadge}>
                                <Text style={styles.statusBadgeText}>{STATUS_LABEL[assignment.status]}</Text>
                            </View>
                        </View>

                        <View style={styles.assignmentDetail}>
                            <View style={styles.assignmentDetailRow}>
                                <Ionicons name="medical" size={16} color={colors.dangerDark} style={{ marginTop: 2 }} />
                                <Text style={styles.assignmentDetailTitle}>{assignment.title}</Text>
                            </View>
                            <Text style={styles.assignmentDetailBody}>{assignment.patientSummary}</Text>
                            <View style={styles.assignmentTimeRow}>
                                <Ionicons name="time-outline" size={13} color={colors.primary} />
                                <Text style={styles.assignmentTime}>{assignment.dispatchedAgo}</Text>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.acceptBtn} onPress={() => updateAssignmentStatus('accepted')} activeOpacity={0.85}>
                            <Ionicons name="shield-checkmark-outline" size={18} color="#fff" />
                            <Text style={styles.acceptBtnText}>Accept</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.acknowledgeBtn} onPress={() => updateAssignmentStatus('acknowledged')} activeOpacity={0.8}>
                            <Text style={styles.acknowledgeBtnText}>Acknowledge</Text>
                        </TouchableOpacity>

                        <View style={styles.assignmentActionsRow}>
                            <TouchableOpacity style={styles.declineBtn} onPress={handleDecline} activeOpacity={0.85}>
                                <Text style={styles.declineBtnText}>Decline</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.closeBtn} onPress={() => updateAssignmentStatus('closed')} activeOpacity={0.85}>
                                <Text style={styles.closeBtnText}>Mark Closed</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: { backgroundColor: '#fff', paddingTop: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
    headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
    brand: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.primary },
    onlineToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    onlineLabel: { fontSize: 12.5, fontWeight: '600', color: colors.slate },
    container: { flex: 1 },
    title: { fontSize: 24, fontWeight: '800', color: colors.primary, marginBottom: 6, marginTop: 4 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 18, marginBottom: 16, borderTopWidth: 3, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardAccentGreen: { borderTopColor: colors.success },
    cardAccentBlue: { borderTopColor: colors.primary },
    cardAccentRed: { borderTopColor: colors.danger },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    statusDotOn: { backgroundColor: colors.success },
    statusDotOff: { backgroundColor: colors.trackOff },
    statusText: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    primaryBtn: { backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    primaryBtnAlt: { backgroundColor: colors.success },
    primaryBtnText: { color: '#fff', fontSize: 14.5, fontWeight: '700' },
    divider: { height: 1, backgroundColor: colors.line, marginVertical: 16 },
    sectionLabel: { fontSize: 10.5, fontWeight: '700', color: colors.placeholder, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.inputBg },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 12.5, fontWeight: '600', color: colors.slate },
    chipTextActive: { color: '#fff' },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    locationText: { fontSize: 14.5, fontWeight: '600', color: colors.text },
    secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: 13, backgroundColor: colors.inputBg },
    secondaryBtnText: { fontSize: 13.5, fontWeight: '700', color: colors.primary },
    assignmentCard: { backgroundColor: colors.dangerLight },
    assignmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    assignmentTitle: { fontSize: 19, fontWeight: '800', color: colors.text },
    statusBadge: { backgroundColor: colors.dangerDark, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12 },
    statusBadgeText: { color: '#fff', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
    assignmentDetail: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 16 },
    assignmentDetailRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    assignmentDetailTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text, lineHeight: 20 },
    assignmentDetailBody: { fontSize: 13, color: colors.slate, lineHeight: 19, marginBottom: 12 },
    assignmentTimeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    assignmentTime: { fontSize: 12, color: colors.primary, fontWeight: '600' },
    acceptBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.success, paddingVertical: 15, borderRadius: 12, marginBottom: 10 },
    acceptBtnText: { color: '#fff', fontSize: 15, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
    acknowledgeBtn: { borderWidth: 1.5, borderColor: colors.text, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginBottom: 10, backgroundColor: '#fff' },
    acknowledgeBtnText: { fontSize: 13.5, fontWeight: '800', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.4 },
    assignmentActionsRow: { flexDirection: 'row', gap: 10 },
    declineBtn: { flex: 1, backgroundColor: colors.warning, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    declineBtnText: { color: '#fff', fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
    closeBtn: { flex: 1, backgroundColor: colors.navy, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    closeBtnText: { color: '#fff', fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
});