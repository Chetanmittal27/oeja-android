import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { RekhaBookingForm } from "@/features/rekha/types/rekhaTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

const initialForm: RekhaBookingForm = {
  serviceType: "hospital_visit",
  bookingMode: "scheduled",
  patientId: "",
  hospital: null,
  manualHospital: null,
  department: "",
  duration: "",
  expectedHours: 3,
  date: "",
  time: "",
  offsetMinutes: null,
  pickupAddress: "",
  dropSame: true,
  dropAddress: "",
  travelMode: "",
  notes: "",
  helper: null,
  addons: [],
  reportNote: "",
  reportAuthUrl: "",
  reportAuthName: "",
  reportIdUrl: "",
  reportIdName: "",
};

/**
 * Idempotency keys. They are random labels, not credentials, and are kept on the device so a retry after the app was
 * closed (a lost response, a crash during payment) reuses the same key and cannot create a second booking or order.
 */
interface KeyState {
  /** Key of the last create-booking request, valid only for a request with the same body. */
  createKey: { fingerprint: string; key: string } | null;
  /** One payment-order key per booking: the backend allows exactly one order per booking. */
  orderKeys: Record<string, string>;
}

interface BookingState extends RekhaBookingForm, KeyState {
  /** The wizard step being shown: 0 service, 1 patient, 2 where & when, 3 details, 4 review. */
  step: number;
  setStep: (step: number) => void;
  set: (patch: Partial<RekhaBookingForm>) => void;
  /** Clears the form after a booking is confirmed or abandoned. Idempotency keys are kept. */
  resetForm: () => void;
  createKeyFor: (fingerprint: string) => string;
  clearCreateKey: () => void;
  orderKeyFor: (bookingId: string) => string;
  forgetOrderKey: (bookingId: string) => void;
}

const MAX_ORDER_KEYS = 20;

function newKey(): string {
  const random = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}-${Math.random().toString(36).slice(2, 12)}`;
  return `oeja-${random}`;
}

export const useBookingStore = create<BookingState>()(
    (set, get) => ({
      ...initialForm,
      step: 0,
      createKey: null,
      orderKeys: {},
      setStep: (step) => set({ step }),
      set: (patch) => {
        const next: Partial<RekhaBookingForm> = { ...patch };
        const current = get();
        if (patch.hospital) next.manualHospital = null;
        if (patch.manualHospital) next.hospital = null;
        if (patch.serviceType === "park_walk" || patch.serviceType === "approved_addon") next.manualHospital = null;
        // Switching manual entry changes the time zone. Package slots also depend on hospital, department and date.
        const length = patch.duration ?? current.duration;
        const switchedManualEntry = next.manualHospital !== undefined && Boolean(next.manualHospital) !== Boolean(current.manualHospital);
        const changedDuration = length !== current.duration;
        const changedPackageSlot = length !== "hourly" && ("hospital" in patch || "department" in patch || "date" in patch);
        if (switchedManualEntry || changedDuration || changedPackageSlot) {
          next.time = "";
          next.offsetMinutes = null;
        }
        // Free text is cleaned and length-limited here, so every screen that edits it is covered.
        if (patch.pickupAddress !== undefined) next.pickupAddress = sanitizeInput(patch.pickupAddress, 300, { multiline: true });
        if (patch.dropAddress !== undefined) next.dropAddress = sanitizeInput(patch.dropAddress, 300, { multiline: true });
        if (patch.notes !== undefined) next.notes = sanitizeInput(patch.notes, SECURITY.input.notesMax, { multiline: true });
        if (patch.reportNote !== undefined) next.reportNote = sanitizeInput(patch.reportNote, 500, { multiline: true });
        set(next);
      },
      resetForm: () => set({ ...initialForm, step: 0 }),
      createKeyFor: (fingerprint) => {
        const existing = get().createKey;
        if (existing && existing.fingerprint === fingerprint) return existing.key;
        const created = { fingerprint, key: newKey() };
        set({ createKey: created });
        return created.key;
      },
      clearCreateKey: () => set({ createKey: null }),
      orderKeyFor: (bookingId) => {
        const existing = get().orderKeys[bookingId];
        if (existing) return existing;
        const key = newKey();
        const kept = Object.entries(get().orderKeys).slice(-(MAX_ORDER_KEYS - 1));
        set({ orderKeys: { ...Object.fromEntries(kept), [bookingId]: key } });
        return key;
      },
      forgetOrderKey: (bookingId) => {
        const { [bookingId]: _removed, ...rest } = get().orderKeys;
        set({ orderKeys: rest });
      }
    })
);

// Only the idempotency keys survive an app restart. This is written by hand instead of using zustand's
// `persist` middleware, because on web that middleware resolves to a build that uses `import.meta`,
// which the Metro web bundle (a classic script) cannot run.
const STORAGE_KEY = "oeja.rekha.idempotency";
const pickKeys = (s: BookingState): KeyState => ({ createKey: s.createKey, orderKeys: s.orderKeys });

void AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    if (!raw) return;
    const saved = JSON.parse(raw) as Partial<KeyState> | null;
    const current = useBookingStore.getState();
    // Keys created while this was loading win over the stored ones.
    useBookingStore.setState({
      createKey: current.createKey ?? saved?.createKey ?? null,
      orderKeys: { ...(saved?.orderKeys ?? {}), ...current.orderKeys }
    });
  })
  .catch(() => undefined);

useBookingStore.subscribe((state, previous) => {
  if (state.createKey === previous.createKey && state.orderKeys === previous.orderKeys) return;
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(pickKeys(state))).catch(() => undefined);
});

onSessionReset(() => {
  useBookingStore.setState({ ...initialForm, step: 0, createKey: null, orderKeys: {} });
  AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
});
