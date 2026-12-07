import React from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";
import { ActionButton } from "@/features/rekha/components/bookings/ActionButton";

export function callEmergencyNumber() {
  Linking.openURL("tel:112").catch(() => Alert.alert("Call 112", "Calling is not available on this device. Please dial 112 from your phone."));
}

/** Always-visible emergency controls for a visit that is under way: the in-app alert form, and a direct 112 call that needs no form. */
export function EmergencyBar({ onAlert }: { onAlert?: () => void }) {
  return (
    <View style={styles.row}>
      {onAlert ? <ActionButton label="Emergency alert" icon="alert-octagon-outline" tone="dangerSolid" onPress={onAlert} style={styles.btn} /> : null}
      <ActionButton label="Call 112" icon="phone-outline" tone="danger" onPress={callEmergencyNumber} style={styles.btn} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  btn: { flex: 1 }
});
