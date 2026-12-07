import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Avatar } from "@/components/kit/Parts";
import { DataState } from "@/components/ui";
import { useRekhaPatients } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { TileTone } from "@/theme/ui";
import { ui } from "@/theme/ui";
import { ActionButton, ChoiceCard, Heading } from "./BookingUi";

const tones: TileTone[] = ["indigo", "teal", "blue", "pink"];

export function PatientStep() {
  const open = useOpenRoute();
  const patients = useRekhaPatients();
  const patientId = useBookingStore((s) => s.patientId);
  const set = useBookingStore((s) => s.set);

  // Someone booking only for themselves should not have to tap to choose.
  const only = patients.data?.length === 1 ? patients.data[0].id : "";
  useEffect(() => { if (only && !patientId) set({ patientId: only }); }, [only, patientId, set]);
  // A choice made earlier that this account can no longer book for is dropped.
  useEffect(() => {
    if (patients.data && patientId && !patients.data.some((p) => p.id === patientId)) set({ patientId: "" });
  }, [patients.data, patientId, set]);

  return (
    <>
      <Heading hint="You can book for yourself and for family members who have given you booking permission.">Who is the visit for?</Heading>
      <DataState loading={patients.isLoading} error={patients.isError} empty={(patients.data?.length ?? 0) === 0} emptyMessage="No one is available to book for on this account." onRetry={() => patients.refetch()}>
        <View style={s.list}>
          {patients.data?.map((p, i) => (
            <ChoiceCard
              key={p.id}
              title={p.name}
              sub={p.age !== null ? `${p.age} years` : undefined}
              selected={patientId === p.id}
              onPress={() => set({ patientId: p.id })}
              right={<Avatar letter={p.name.trim().charAt(0).toUpperCase() || "?"} tone={tones[i % tones.length]} size={44} ring={false} />}
            />
          ))}
        </View>
      </DataState>
      <View style={s.family}>
        <Text style={s.familyText}>Booking for someone who is not listed? They can allow you to book for them from the Family screen.</Text>
        <ActionButton title="Open Family" icon="account-group-outline" tone="outline" onPress={() => open("Family")} />
      </View>
    </>
  );
}

const s = StyleSheet.create({
  list: { gap: 10 },
  family: { marginTop: 18, gap: 10 },
  familyText: { fontSize: 15, lineHeight: 22, color: ui.textSoft }
});
