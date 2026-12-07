import type React from "react";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { PortalTab } from "@/components/portal/PortalUi";
import type { PartnerType } from "@/features/partnerDashboard/services/partnerService";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export type PartnerTab = "home" | "requests" | "stock" | "services" | "facility";
/** Each partner type gets its own portal: Pharmacy and Chemist share one. */
export type PortalKind = "hospital" | "clinic" | "pharmacy" | "lab" | "ambulance";
export type RequestStatus = "new" | "accepted" | "progress" | "done" | "declined";

export interface PortalConfig {
  kind: PortalKind;
  /** Header caption, e.g. "AMBULANCE PORTAL". */
  caption: string;
  icon: IconName;
  eyebrow: string;
  tagline: string;
  tabs: PortalTab<PartnerTab>[];
  requests: {
    title: string;
    subtitle: string;
    emptyText: string;
    /** Status chip text for each stage. */
    status: Record<RequestStatus, string>;
    /** Button text that moves a request into the next stage. */
    action: { new: string; accepted: string; progress: string };
  };
}

const tab = (key: PartnerTab, label: string, icon: IconName, activeIcon: IconName = icon): PortalTab<PartnerTab> => ({ key, label, icon, activeIcon });
const home = tab("home", "Dashboard", "view-dashboard-outline", "view-dashboard");
const facility = tab("facility", "Profile", "office-building-outline", "office-building");

export const PORTALS: Record<PortalKind, PortalConfig> = {
  hospital: {
    kind: "hospital", caption: "HOSPITAL PORTAL", icon: "hospital-building", eyebrow: "HOSPITAL OPERATIONS",
    tagline: "Admissions, bed capacity and your care teams at a glance.",
    tabs: [home, tab("requests", "Admissions", "clipboard-pulse-outline", "clipboard-pulse"), tab("services", "Capacity", "bed-outline", "bed"), facility],
    requests: {
      title: "Admissions & Emergencies", subtitle: "Incoming cases routed to your hospital.", emptyText: "No cases in this list.",
      status: { new: "Incoming", accepted: "Accepted", progress: "Admitted", done: "Discharged", declined: "Declined" },
      action: { new: "Accept case", accepted: "Mark admitted", progress: "Mark discharged" }
    }
  },
  clinic: {
    kind: "clinic", caption: "CLINIC PORTAL", icon: "stethoscope", eyebrow: "CLINIC OPERATIONS",
    tagline: "Today's appointments and the services patients can book.",
    tabs: [home, tab("requests", "Appointments", "calendar-clock-outline", "calendar-clock"), tab("services", "Services", "medical-bag"), facility],
    requests: {
      title: "Appointments", subtitle: "Booking requests from patients.", emptyText: "No appointments in this list.",
      status: { new: "Requested", accepted: "Confirmed", progress: "Checked in", done: "Completed", declined: "Declined" },
      action: { new: "Confirm", accepted: "Check in", progress: "Complete visit" }
    }
  },
  pharmacy: {
    kind: "pharmacy", caption: "PHARMACY PORTAL", icon: "pill", eyebrow: "PHARMACY OPERATIONS",
    tagline: "Prescription orders, stock levels and home delivery.",
    tabs: [home, tab("requests", "Orders", "receipt-text-outline", "receipt-text"), tab("stock", "Stock", "package-variant-closed"), tab("services", "Services", "medical-bag"), facility],
    requests: {
      title: "Medicine Orders", subtitle: "Manage orders received by your pharmacy.", emptyText: "No orders in this list.",
      status: { new: "New order", accepted: "Accepted", progress: "Ready", done: "Completed", declined: "Declined" },
      action: { new: "Accept order", accepted: "Mark ready", progress: "Complete order" }
    }
  },
  lab: {
    kind: "lab", caption: "LAB PORTAL", icon: "flask-outline", eyebrow: "DIAGNOSTIC OPERATIONS",
    tagline: "Test bookings, sample collection and report turnaround.",
    tabs: [home, tab("requests", "Bookings", "test-tube", "test-tube"), tab("services", "Tests", "format-list-checks"), facility],
    requests: {
      title: "Test Bookings", subtitle: "Manage home collection and walk-in bookings.", emptyText: "No bookings in this list.",
      status: { new: "New booking", accepted: "Confirmed", progress: "Sample collected", done: "Report attached", declined: "Declined" },
      action: { new: "Confirm booking", accepted: "Mark sample collected", progress: "Upload report" }
    }
  },
  ambulance: {
    kind: "ambulance", caption: "AMBULANCE PORTAL", icon: "ambulance", eyebrow: "DISPATCH OPERATIONS",
    tagline: "Trip requests, dispatch status and your vehicle.",
    tabs: [home, tab("requests", "Trips", "map-marker-path"), tab("services", "Fleet", "ambulance"), facility],
    requests: {
      title: "Trip Requests", subtitle: "Emergency and scheduled transfers near you.", emptyText: "No trips in this list.",
      status: { new: "New request", accepted: "Accepted", progress: "En route", done: "Completed", declined: "Declined" },
      action: { new: "Accept trip", accepted: "Start trip", progress: "Complete trip" }
    }
  }
};

export function portalKindOf(type: PartnerType): PortalKind {
  switch (type) {
    case "Hospital": return "hospital";
    case "Clinic": return "clinic";
    case "Lab": return "lab";
    case "Ambulance": return "ambulance";
    default: return "pharmacy"; // Pharmacy and Chemist
  }
}
