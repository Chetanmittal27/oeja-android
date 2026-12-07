import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { DataState } from "@/components/ui";
import { useRekhaWorkers } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { RekhaWorker } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";
import { ActionButton, ChoiceCard, Heading } from "./BookingUi";

function describe(w: RekhaWorker): string {
  const place = [w.locality, w.city].filter(Boolean).join(", ");
  const rating = w.ratingCount > 0 && w.ratingAvg !== undefined ? `${w.ratingAvg.toFixed(1)} stars (${w.ratingCount})` : "";
  const trips = w.completedTrips > 0 ? `${w.completedTrips} visits` : "";
  const checks = [w.policeVerified ? "Police verified" : "", w.backgroundChecked ? "Background checked" : "", w.trainingCompleted ? "Trained" : ""].filter(Boolean).join(", ");
  return [place, w.languages.join(", "), rating, trips, checks].filter(Boolean).join(" · ");
}

/** Optional: the patient may prefer one of the approved companions. Otherwise Oeja assigns one after payment. */
export function WorkerPicker() {
  const serviceType = useBookingStore((s) => s.serviceType);
  const helper = useBookingStore((s) => s.helper);
  const set = useBookingStore((s) => s.set);
  const [browse, setBrowse] = useState(!!helper);
  const workers = useRekhaWorkers(serviceType, browse);

  return (
    <>
      <Heading hint="Optional. You can let Oeja choose, or pick a companion who is available now.">Rekha companion</Heading>
      <ChoiceCard title="Let Oeja choose" sub="A verified companion is assigned after your payment." selected={!helper} onPress={() => { set({ helper: null }); setBrowse(false); }} />
      <View style={s.gap} />
      {!browse ? (
        <ActionButton title="See available companions" icon="account-search-outline" tone="outline" onPress={() => setBrowse(true)} />
      ) : (
        <DataState loading={workers.isLoading} error={workers.isError} empty={(workers.data?.length ?? 0) === 0} emptyMessage="No companions are online right now. Oeja will assign one after payment." onRetry={() => workers.refetch()}>
          <View style={s.list}>
            {workers.data?.map((w) => (
              <ChoiceCard key={w.id} title={w.name} sub={describe(w)} selected={helper?.id === w.id} onPress={() => set({ helper: { id: w.id, name: w.name } })} right={w.isOnline ? <Text style={s.online}>Online</Text> : undefined} />
            ))}
          </View>
        </DataState>
      )}
    </>
  );
}

const s = StyleSheet.create({
  gap: { height: 10 },
  list: { gap: 10 },
  online: { fontSize: 13.5, fontWeight: "800", color: ui.green }
});
