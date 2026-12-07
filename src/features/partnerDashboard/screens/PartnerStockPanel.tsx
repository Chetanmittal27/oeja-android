import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, portalStyles } from "@/components/portal/PortalUi";
import { PartnerButton, PartnerInput } from "../components/PartnerFormFields";
import { MAX_STOCK, pharmacyService, type PharmacyStock } from "../services/pharmacyService";
import { colors } from "@/theme/colors";

/** Pharmacy / chemist inventory: current quantity per medicine with quick +/- adjustment and low-stock flags. */
export function PartnerStockPanel({ stock, saving, run }: {
  stock: PharmacyStock[]; saving: boolean; run: (write: () => Promise<unknown>) => Promise<boolean>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [editing, setEditing] = useState<{ id: string; level: string } | null>(null);
  const low = stock.filter((item) => item.quantity < item.reorderLevel).length;
  const digits = (value: string) => value.replace(/\D/g, "");

  const add = async () => {
    if (!name.trim() || !quantity || !reorderLevel) {
      Alert.alert("Check the stock item", "Enter the item name, quantity, and reorder level.");
      return;
    }
    if (await run(() => pharmacyService.addStock({
      name: name.trim(), quantity: Number(quantity), reorderLevel: Number(reorderLevel),
    }))) {
      setFormOpen(false);
      setName("");
      setQuantity("");
      setReorderLevel("");
    }
  };

  const saveReorderLevel = async () => {
    if (!editing?.level) return;
    if (await run(() => pharmacyService.setReorderLevel(editing.id, Number(editing.level)))) setEditing(null);
  };

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} keyboardShouldPersistTaps="handled">
      <PageTitle icon="package-variant-closed" title="Stock" subtitle="Manage quantities and reorder levels for your pharmacy." />
      {formOpen ? (
        <GlassCard>
          <View style={styles.form}>
            <PartnerInput label="Item name" value={name} onChangeText={setName} maxLength={120} editable={!saving} />
            <PartnerInput label="Quantity in stock" value={quantity} onChangeText={(value) => setQuantity(digits(value))}
              inputMode="numeric" maxLength={5} editable={!saving} />
            <PartnerInput label="Reorder level" value={reorderLevel} onChangeText={(value) => setReorderLevel(digits(value))}
              inputMode="numeric" maxLength={5} editable={!saving} />
            <PartnerButton label="Save item" onPress={() => void add()} disabled={saving} />
            <PartnerButton label="Cancel" onPress={() => setFormOpen(false)} secondary disabled={saving} />
          </View>
        </GlassCard>
      ) : <PartnerButton label="Add stock item" onPress={() => setFormOpen(true)} />}
      <InfoBanner icon={low ? "alert-outline" : "check-circle-outline"}>
        {stock.length === 0 ? "No stock items yet." : low ? `${low} item${low === 1 ? "" : "s"} below the reorder level.` : "No items below the reorder level."}
      </InfoBanner>
      {stock.map((i) => {
        const isLow = i.quantity < i.reorderLevel;
        return (
          <GlassCard key={i._id}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{i.name}</Text>
                <Text style={styles.sub}>Reorder below {i.reorderLevel}</Text>
              </View>
              {isLow ? <Text style={styles.low}>LOW</Text> : null}
              <View style={styles.stepper}>
                <Pressable onPress={() => void run(() => pharmacyService.adjustStock(i, -1))}
                  disabled={saving || i.quantity === 0} accessibilityRole="button" accessibilityLabel={`Remove one ${i.name}`} style={styles.stepBtn}>
                  <MaterialCommunityIcons name="minus" size={18} color={colors.adminBlue} />
                </Pressable>
                <Text style={[styles.qty, isLow && { color: colors.danger }]} accessibilityLabel={`${i.quantity} in stock`}>{i.quantity}</Text>
                <Pressable onPress={() => void run(() => pharmacyService.adjustStock(i, 1))}
                  disabled={saving || i.quantity >= MAX_STOCK} accessibilityRole="button" accessibilityLabel={`Add one ${i.name}`} style={styles.stepBtn}>
                  <MaterialCommunityIcons name="plus" size={18} color={colors.adminBlue} />
                </Pressable>
              </View>
            </View>
            <View style={styles.edit}>
              {editing?.id === i._id ? (
                <>
                  <PartnerInput label="Reorder level" value={editing.level} inputMode="numeric" maxLength={5}
                    editable={!saving} onChangeText={(value) => setEditing({ id: i._id, level: digits(value) })} />
                  <PartnerButton label="Save reorder level" onPress={() => void saveReorderLevel()} disabled={saving || !editing.level} />
                </>
              ) : (
                <Pressable accessibilityRole="button" onPress={() => setEditing({ id: i._id, level: String(i.reorderLevel) })}>
                  <Text style={styles.editLink}>Edit reorder level</Text>
                </Pressable>
              )}
            </View>
          </GlassCard>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  edit: { marginTop: 12, gap: 8 },
  editLink: { color: colors.primary, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 15, fontWeight: "800", color: colors.adminNavy },
  sub: { fontSize: 12.5, color: colors.adminTextSoft, marginTop: 2 },
  low: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.8, color: colors.danger, backgroundColor: colors.dangerLight, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: { width: 34, height: 34, borderRadius: 9, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine, alignItems: "center", justifyContent: "center" },
  qty: { minWidth: 36, textAlign: "center", fontSize: 16, fontWeight: "800", color: colors.adminNavy }
});
