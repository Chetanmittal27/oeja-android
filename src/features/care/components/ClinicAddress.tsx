import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

export function ClinicAddress({ name, address }: { name: string; address: string }) {
  return (
    <View style={styles.box}>
      <MaterialCommunityIcons name="map-marker-outline" size={23} color={colors.primary} />
      <View style={styles.details}>
        <Text style={styles.label}>Address</Text>
        {!!name && <Text style={styles.name}>{name}</Text>}
        <Text selectable style={styles.address}>{address || "The clinic hasn’t provided a street address."}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 12, backgroundColor: colors.primaryLight },
  details: { flex: 1, gap: 4 },
  label: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  name: { color: colors.text, fontSize: 15, fontWeight: "700" },
  address: { color: colors.text, fontSize: 15, lineHeight: 22 },
});
