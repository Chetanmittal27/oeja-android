import { create } from "zustand";
import { onSessionReset } from "@/store/sessionReset";
import type { PortalKind, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";

/**
 * Sample operational data for the partner portals. The backend has no orders / trips / bookings API yet
 * (only /partner/profile), so these lists are demo content with clearly fictional people.
 * Replace the seed with an API load when those endpoints exist; the screens only read this store.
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

export interface StockItem { id: string; name: string; qty: number; min: number }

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
  pharmacy: [
    { id: "p1", title: "Order #A1042 · 3 items", subtitle: "Prescription uploaded · Sample Patient 09", meta: "Home delivery · 2.1 km", time: "5 min ago", status: "new", urgent: true },
    { id: "p2", title: "Order #A1041 · 2 items", subtitle: "OTC · Sample Patient 10", meta: "Store pickup", time: "25 min ago", status: "new" },
    { id: "p3", title: "Order #A1039 · 5 items", subtitle: "Chronic care refill · Sample Patient 11", meta: "Home delivery · 4.6 km", time: "50 min ago", status: "accepted" },
    { id: "p4", title: "Order #A1036 · 1 item", subtitle: "Prescription · Sample Patient 12", meta: "Home delivery · 1.2 km", time: "2 h ago", status: "progress" }
  ],
  lab: [
    { id: "l1", title: "Complete Blood Count + Lipid Profile", subtitle: "Sample Patient 13 · Home collection", meta: "Tomorrow · 07:30 AM", time: "10 min ago", status: "new" },
    { id: "l2", title: "HbA1c", subtitle: "Sample Patient 14 · Walk-in", meta: "Today · 04:00 PM", time: "40 min ago", status: "accepted" },
    { id: "l3", title: "Thyroid Panel", subtitle: "Sample Patient 15 · Home collection", meta: "Today · 08:00 AM", time: "Collected 1 h ago", status: "progress" },
    { id: "l4", title: "Chest X-Ray", subtitle: "Sample Patient 16 · Walk-in", meta: "Yesterday", time: "Report sent", status: "done" }
  ],
  ambulance: [
    { id: "a1", title: "Emergency · Cardiac", subtitle: "Pickup: Sample Colony, Block C", meta: "To city hospital · 6.8 km", time: "2 min ago", status: "new", urgent: true },
    { id: "a2", title: "Scheduled transfer", subtitle: "Pickup: Sample Nagar, Lane 4", meta: "To diagnostic centre · 3.2 km", time: "Today · 02:00 PM", status: "new" },
    { id: "a3", title: "Patient transport", subtitle: "Pickup: Sample Enclave", meta: "Discharge to home · 9.4 km", time: "Today · 11:00 AM", status: "accepted" },
    { id: "a4", title: "Emergency · Accident", subtitle: "Pickup: Sample Highway Km 12", meta: "To trauma centre · 5.0 km", time: "Yesterday", status: "done" }
  ]
});

const seedStock = (): StockItem[] => [
  { id: "s1", name: "Paracetamol 500 mg", qty: 240, min: 60 },
  { id: "s2", name: "Amoxicillin 250 mg", qty: 18, min: 40 },
  { id: "s3", name: "Metformin 500 mg", qty: 95, min: 50 },
  { id: "s4", name: "Cetirizine 10 mg", qty: 32, min: 30 },
  { id: "s5", name: "ORS sachets", qty: 8, min: 25 },
  { id: "s6", name: "Insulin pens", qty: 14, min: 10 }
];

const NEXT: Record<RequestStatus, RequestStatus> = { new: "accepted", accepted: "progress", progress: "done", done: "done", declined: "declined" };

interface OpsState {
  requests: Record<PortalKind, RequestItem[]>;
  stock: StockItem[];
  advance: (kind: PortalKind, id: string) => void;
  decline: (kind: PortalKind, id: string) => void;
  adjustStock: (id: string, delta: number) => void;
}

export const usePartnerOpsStore = create<OpsState>((set) => ({
  requests: seed(),
  stock: seedStock(),
  advance: (kind, id) => set((s) => ({ requests: { ...s.requests, [kind]: s.requests[kind].map((r) => (r.id === id ? { ...r, status: NEXT[r.status] } : r)) } })),
  decline: (kind, id) => set((s) => ({ requests: { ...s.requests, [kind]: s.requests[kind].map((r) => (r.id === id && r.status === "new" ? { ...r, status: "declined" } : r)) } })),
  adjustStock: (id, delta) => set((s) => ({ stock: s.stock.map((i) => (i.id === id ? { ...i, qty: Math.max(0, Math.min(9999, i.qty + delta)) } : i)) }))
}));

onSessionReset(() => usePartnerOpsStore.setState({ requests: seed(), stock: seedStock() }));
