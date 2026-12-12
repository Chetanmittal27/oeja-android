import React from "react";
import { Text, TextInput, View } from "react-native";
import type { RekhaManualHospital } from "@/features/rekha/types/rekhaTypes";
import { sanitizeInput } from "@/security/sanitize";
import { ui } from "@/theme/ui";
import { sharedStyles as c } from "./BookingUi";

const addressFields = [
  { key: "line1", label: "Street address", placeholder: "Building, street and locality", limit: 300 },
  { key: "city", label: "City", placeholder: "City", limit: 100 },
  { key: "state", label: "State", placeholder: "State", limit: 100 },
  { key: "pinCode", label: "PIN code", placeholder: "PIN code", limit: 12 },
] as const;

export function ManualHospitalFields({ hospital, onChange }: { hospital: RekhaManualHospital; onChange: (hospital: RekhaManualHospital) => void }) {
  return (
    <View style={c.card}>
      <Text style={c.body}>Enter the complete address for an hourly visit.</Text>
      <TextInput value={hospital.name} onChangeText={(name) => onChange({ ...hospital, name: sanitizeInput(name, 160) })} placeholder="Hospital name" placeholderTextColor={ui.muted} style={c.input} maxLength={160} accessibilityLabel="Hospital name" />
      {addressFields.map(({ key, label, placeholder, limit }) => (
        <TextInput
          key={key}
          value={hospital.address[key]}
          onChangeText={(value) => onChange({ ...hospital, address: { ...hospital.address, [key]: sanitizeInput(value, limit) } })}
          placeholder={placeholder}
          placeholderTextColor={ui.muted}
          style={c.input}
          maxLength={limit}
          accessibilityLabel={label}
        />
      ))}
    </View>
  );
}
