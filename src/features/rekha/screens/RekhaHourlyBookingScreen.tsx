import { useEffect } from "react";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { SERVICE_TYPES } from "@/features/rekha/validation/rekhaValidation";
import type { RekhaServiceType } from "@/features/rekha/types/rekhaTypes";

/** Hourly bookings, report collection and park walks are now part of the one booking flow; this entry point opens it pre-set. */
export function RekhaHourlyBookingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  useEffect(() => {
    const requested = route.params?.serviceType as RekhaServiceType | undefined;
    const store = useBookingStore.getState();
    const service = requested && SERVICE_TYPES.includes(requested) ? requested : undefined;
    store.set({
      ...(service ? { serviceType: service, helper: null, addons: [] } : null),
      ...(service === "park_walk" || service === "approved_addon" ? { hospital: null, department: "" } : null),
      duration: "hourly"
    });
    store.setStep(service ? 1 : 0);
    navigation.replace("BookRekha");
  }, [navigation, route.params?.serviceType]);
  return null;
}
