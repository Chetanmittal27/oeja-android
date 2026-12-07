import React, { useRef, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { FilterPills, formatDateTime, GlassCard, PageTitle, portalStyles, Segmented } from "@/components/portal/PortalUi";
import { colors } from "@/theme/colors";
import { PartnerButton, PartnerInput } from "../components/PartnerFormFields";
import type { PortalConfig, RequestStatus } from "../config/partnerPortal";
import { MAX_STOCK, pharmacyService, type PharmacyOperations, type PharmacyOrder, type PharmacyOrderInput, type PharmacyStock } from "../services/pharmacyService";
import { RequestDetailsCard } from "./PartnerRequestsPanel";

const NEXT = { new: "accepted", accepted: "progress", progress: "done" } as const;
type RunWrite = (write: () => Promise<unknown>) => Promise<boolean>;
type OrderAction = (id: string, status: Exclude<RequestStatus, "new">) => void;

export function PharmacyOrderCard({ order, config, saving, update }: {
  order: PharmacyOrder; config: PortalConfig; saving: boolean; update: OrderAction;
}) {
  const next = order.status in NEXT ? NEXT[order.status as keyof typeof NEXT] : undefined;
  const advance = () => {
    if (next === "accepted") {
      Alert.alert("Accept order?", "This deducts the requested quantities from available stock.", [
        { text: "Cancel", style: "cancel" },
        { text: "Accept order", onPress: () => update(order._id, "accepted") },
      ]);
    } else if (next) update(order._id, next);
  };
  return (
    <RequestDetailsCard config={config} disabled={saving} onAdvance={advance}
      onDecline={() => Alert.alert("Decline order?", "This closes the order.", [
        { text: "Cancel", style: "cancel" },
        { text: "Decline", style: "destructive", onPress: () => update(order._id, "declined") },
      ])}
      completeLabel={order.fulfillment === "pickup" ? "Mark collected" : "Mark delivered"}
      item={{
        id: order._id, title: order.reference, status: order.status,
        subtitle: order.fulfillment === "pickup" ? "Store pickup" : order.deliveryAddress ?? "Home delivery",
        meta: [order.kind === "prescription" ? "Prescription order" : "OTC order",
          ...order.lines.map(({ name, quantity }) => `${name} × ${quantity}`)].join("\n"),
        time: formatDateTime(order.createdAt) ?? "",
      }}
    />
  );
}

const KINDS = [{ key: "otc", label: "OTC" }, { key: "prescription", label: "Prescription" }] as const;
const FULFILLMENT = [{ key: "pickup", label: "Pickup" }, { key: "delivery", label: "Delivery" }] as const;

function RecordOrderForm({ stock, allowDelivery, saving, run, close }: {
  stock: PharmacyStock[]; allowDelivery: boolean; saving: boolean; run: RunWrite; close: () => void;
}) {
  const [reference, setReference] = useState("");
  const [kind, setKind] = useState<PharmacyOrderInput["kind"]>("otc");
  const [fulfillment, setFulfillment] = useState<PharmacyOrderInput["fulfillment"]>("pickup");
  const [address, setAddress] = useState("");
  const [search, setSearch] = useState("");
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const lastAttempt = useRef<{ key: string; draft: string } | undefined>(undefined);
  const selected = stock.filter((item) => item._id in quantities);
  const matching = stock.filter((item) => !(item._id in quantities)
    && item.name.toLowerCase().includes(search.trim().toLowerCase())).slice(0, 12);

  const changeLine = (id: string, value?: string) => setQuantities((current) => {
    const updated = { ...current };
    if (value === undefined) delete updated[id];
    else updated[id] = value;
    return updated;
  });

  const submit = async () => {
    if (!reference.trim() || !selected.length || selected.some((item) => {
      const value = Number(quantities[item._id]);
      return !Number.isInteger(value) || value < 1 || value > MAX_STOCK;
    }) || (fulfillment === "delivery" && (!allowDelivery || !address.trim()))) {
      Alert.alert("Check the order", "Enter a reference, quantities for the selected items, and an address for delivery.");
      return;
    }
    const input = {
      reference: reference.trim(), kind, fulfillment,
      deliveryAddress: fulfillment === "delivery" ? address.trim() : undefined,
      lines: selected.map(({ _id }) => ({ stockId: _id, quantity: Number(quantities[_id]) })),
    };
    const draft = JSON.stringify(input);
    if (lastAttempt.current?.draft !== draft) {
      lastAttempt.current = { draft, key: `order-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}` };
    }
    const requestKey = lastAttempt.current.key;
    if (await run(() => pharmacyService.recordOrder({ ...input, requestKey }))) close();
  };

  return (
    <GlassCard>
      <View style={styles.form}>
        <Text style={styles.title}>Record an order</Text>
        <PartnerInput label="Order reference" value={reference} onChangeText={setReference} maxLength={120} editable={!saving} />
        <Segmented options={[...KINDS]} value={kind} onChange={(value) => { if (!saving) setKind(value); }} />
        {allowDelivery && <Segmented options={[...FULFILLMENT]} value={fulfillment}
          onChange={(value) => { if (!saving) setFulfillment(value); }} />}
        {fulfillment === "delivery" && (
          <PartnerInput label="Delivery address" value={address} onChangeText={setAddress} maxLength={300} multiline editable={!saving} />
        )}
        {selected.map((item) => (
          <View key={item._id} style={styles.line}>
            <View style={styles.quantity}>
              <PartnerInput label={`${item.name} · ${item.quantity} in stock`} value={quantities[item._id]}
                onChangeText={(value) => changeLine(item._id, value.replace(/\D/g, ""))}
                inputMode="numeric" maxLength={5} editable={!saving} />
            </View>
            <PartnerButton label="Remove" secondary disabled={saving} onPress={() => changeLine(item._id)} />
          </View>
        ))}
        <PartnerInput label="Search stock by name" value={search} onChangeText={setSearch} editable={!saving} />
        {matching.map((item) => (
          <Pressable key={item._id} onPress={() => changeLine(item._id, "1")} style={styles.stockChoice}
            disabled={saving || selected.length >= 30} accessibilityRole="button"
            accessibilityLabel={`Add ${item.name} to order`}>
            <Text style={styles.stockName}>{item.name}</Text>
            <Text style={styles.muted}>{item.quantity} in stock · Add</Text>
          </Pressable>
        ))}
        <PartnerButton label="Save order" onPress={() => void submit()} disabled={saving} />
        <PartnerButton label="Cancel" onPress={close} secondary disabled={saving} />
      </View>
    </GlassCard>
  );
}

export function PharmacyOrdersPanel({ data, config, allowDelivery, saving, run, update, goToStock }: {
  data: PharmacyOperations; config: PortalConfig; allowDelivery: boolean; saving: boolean;
  run: RunWrite; update: OrderAction; goToStock: () => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "new" | "active" | "closed">("all");
  const { orders, stock } = data;
  const groups = {
    all: orders,
    new: orders.filter((order) => order.status === "new"),
    active: orders.filter((order) => order.status === "accepted" || order.status === "progress"),
    closed: orders.filter((order) => order.status === "done" || order.status === "declined"),
  };

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} keyboardShouldPersistTaps="handled">
      <PageTitle icon={config.icon} title={config.requests.title} subtitle={config.requests.subtitle} />
      {formOpen ? <RecordOrderForm stock={stock} allowDelivery={allowDelivery} saving={saving}
        run={run} close={() => setFormOpen(false)} /> : (
        <PartnerButton label={stock.length ? "Record an order" : "Add stock to record an order"}
          onPress={stock.length ? () => setFormOpen(true) : goToStock} />
      )}
      <FilterPills value={filter} onChange={(value) => setFilter(value as typeof filter)} options={[
        { value: "all", label: "Open & recent" },
        { value: "new", label: "New", count: groups.new.length },
        { value: "active", label: "In progress", count: groups.active.length },
        { value: "closed", label: "Recent closed" },
      ]} />
      {!groups[filter].length && <Text style={styles.muted}>{config.requests.emptyText}</Text>}
      {groups[filter].map((order) => <PharmacyOrderCard key={order._id} order={order} config={config} saving={saving} update={update} />)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12 },
  title: { fontSize: 17, fontWeight: "800", color: colors.text },
  line: { flexDirection: "row", gap: 8, alignItems: "flex-end" },
  quantity: { flex: 1 },
  stockChoice: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.line },
  stockName: { fontSize: 14, fontWeight: "800", color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
});
