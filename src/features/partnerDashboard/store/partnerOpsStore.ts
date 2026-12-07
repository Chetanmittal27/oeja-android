import { create } from "zustand";
import { onSessionReset } from "@/store/sessionReset";
import type { PortalKind, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";

/**
 * Sample operational data for portals that still use local requests.
 * Pharmacy operations and lab bookings are loaded from their APIs.
 */
export interface RequestItem {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  time: string;
  status: RequestStatus;
  urgent?: boolean;
}

const seed = (): Record<PortalKind, RequestItem[]> => ({
  hospital: [
    { id: "h1", title: "Sample Patient 01 · Chest pain", subtitle: "Cardiology · ICU bed requested", meta: "Arriving by ambulance", time: "10 min ago", status: "new", urgent: true },
    { id: "h2", title: "Sample Patient 02 · Fracture", subtitle: "Orthopaedics · General bed", meta: "Referred by clinic", time: "35 min ago", status: "new" },
    { id: "h3", title: "Sample Patient 03 · Delivery", subtitle: "Maternity · General bed", meta: "Pre-registered", time: "1 h ago", status: "accepted" },
    { id: "h4", title: "Sample Patient 04 · Observation", subtitle: "General medicine", meta: "Ward 2, bed 14", time: "Yesterday", status: "progress" }
  ],
  clinic: [
    { id: "c1", title: "Sample Patient 05", subtitle: "General consultation", meta: "Today · 10:30 AM", time: "Requested 20 min ago", status: "new" },
    { id: "c2", title: "Sample Patient 06", subtitle: "Paediatrics follow-up", meta: "Today · 11:15 AM", time: "Requested 1 h ago", status: "accepted" },
    { id: "c3", title: "Sample Patient 07", subtitle: "Vaccination", meta: "Today · 12:00 PM", time: "Waiting in clinic", status: "progress" },
    { id: "c4", title: "Sample Patient 08", subtitle: "General consultation", meta: "Today · 09:00 AM", time: "Finished", status: "done" }
  ],
  pharmacy: [],
  lab: [],
  ambulance: [
    { id: "a1", title: "Emergency · Cardiac", subtitle: "Pickup: Sample Colony, Block C", meta: "To city hospital · 6.8 km", time: "2 min ago", status: "new", urgent: true },
    { id: "a2", title: "Scheduled transfer", subtitle: "Pickup: Sample Nagar, Lane 4", meta: "To diagnostic centre · 3.2 km", time: "Today · 02:00 PM", status: "new" },
    { id: "a3", title: "Patient transport", subtitle: "Pickup: Sample Enclave", meta: "Discharge to home · 9.4 km", time: "Today · 11:00 AM", status: "accepted" },
    { id: "a4", title: "Emergency · Accident", subtitle: "Pickup: Sample Highway Km 12", meta: "To trauma centre · 5.0 km", time: "Yesterday", status: "done" }
  ]
});

const NEXT: Record<RequestStatus, RequestStatus> = { new: "accepted", accepted: "progress", progress: "done", done: "done", declined: "declined" };

interface OpsState {
  requests: Record<PortalKind, RequestItem[]>;
  advance: (kind: PortalKind, id: string) => void;
  decline: (kind: PortalKind, id: string) => void;
}

export const usePartnerOpsStore = create<OpsState>((set) => ({
  requests: seed(),
  advance: (kind, id) => set((s) => ({ requests: { ...s.requests, [kind]: s.requests[kind].map((r) => (r.id === id ? { ...r, status: NEXT[r.status] } : r)) } })),
  decline: (kind, id) => set((s) => ({ requests: { ...s.requests, [kind]: s.requests[kind].map((r) => (r.id === id && r.status === "new" ? { ...r, status: "declined" } : r)) } })),
}));

onSessionReset(() => usePartnerOpsStore.setState({ requests: seed() }));
