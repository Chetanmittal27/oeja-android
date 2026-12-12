import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";

/**
 * Partner (organisation) API, verified in the web backend (all `protect` + `authorizeRoles('Partner')`):
 *   GET /partner/profile   partner document (user populated)
 *   PUT /partner/profile   { clinicName, officialPhone, address, facilities, operatingHours,
 *                            hospitalDetails | ambulanceDetails | chemistDetails } -> { message, partner }
 * The server only saves the type block that matches the account: beds for "Hospital", vehicle and dispatch
 * availability for "Ambulance", home delivery for "Chemist" and "Pharmacy". Empty clinicName / officialPhone are ignored.
 * GET /partner/stats is not used: its service-request count is a hard-coded 0 on the server.
 * Responses are checked at runtime and reduced to what the screens show. Never log them.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const count = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export type PartnerType = "Hospital" | "Clinic" | "Pharmacy" | "Lab" | "Ambulance" | "Chemist";
export const PARTNER_TYPES: readonly PartnerType[] = ["Hospital", "Clinic", "Pharmacy", "Lab", "Ambulance", "Chemist"];

export type Verification = "Verified" | "Pending" | "Rejected";

export interface Address { street: string; city: string; state: string; zipCode: string; landmark: string }
export interface OperatingHours { openTime: string; closeTime: string; is24x7: boolean }
export interface Beds { totalICUBeds: number; availableICUBeds: number; totalGeneralBeds: number; availableGeneralBeds: number }
export interface Ambulance { vehicleNumber: string; isAvailable: boolean }

export interface PartnerProfile {
  contactName: string;
  email: string;
  partnerType: PartnerType;
  clinicName: string;
  licenseNumber: string;
  officialPhone: string;
  officialEmail: string;
  address: Address;
  operatingHours: OperatingHours;
  facilities: string[];
  verification: Verification;
  beds: Beds;
  associatedDoctors: number;
  ambulance: Ambulance;
  homeDeliveryAvailable: boolean;
}

export interface FacilityInput { clinicName: string; officialPhone: string; address: Address; operatingHours: OperatingHours }
export interface ServicesInput { facilities: string[]; beds?: Beds; ambulance?: Ambulance; homeDeliveryAvailable?: boolean }

/** Which type-specific block the server stores for each partner type. */
export const hasBeds = (t: PartnerType) => t === "Hospital";
export const hasFleet = (t: PartnerType) => t === "Ambulance";
export const hasHomeDelivery = (t: PartnerType) => t === "Chemist" || t === "Pharmacy";

export const MAX_FACILITIES = 30;
export const MAX_FACILITY_LENGTH = 60;
export const MAX_BEDS = 10000;

/** Suggestions per type, the same options the registration wizards offer. */
export const FACILITY_SUGGESTIONS: Record<PartnerType, string[]> = {
  Hospital: ["Emergency", "Ambulance", "Surgery", "Maternity", "Pediatrics", "Cardiology", "Diagnostic Imaging", "Pharmacy"],
  Clinic: ["General Consultation", "Pediatrics", "Diagnostic Imaging", "Pharmacy", "Vaccination"],
  Lab: ["Blood", "X-Ray", "Pathology", "Cardiology", "Genetic", "Microbiology"],
  Pharmacy: ["Prescription Only", "Over-the-Counter", "Chronic Care", "Vitamins & Supplements", "Cold & Flu", "Maternal Care", "Vaccines"],
  Chemist: ["Prescription Only", "Over-the-Counter", "Chronic Care", "Vitamins & Supplements", "Cold & Flu", "Maternal Care", "Vaccines"],
  Ambulance: ["Basic Life Support (BLS)", "Advanced Life Support (ALS)", "Mobile ICU", "Patient Transport"]
};

function bad(): never {
  throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
}

function verificationOf(p: Raw): Verification {
  const status = str(p.verificationStatus);
  if (status === "Rejected") return "Rejected";
  // Partners approved before the backend set verificationStatus on approval only have isVerified.
  if (p.isVerified === true || status === "Fully Operational") return "Verified";
  return "Pending";
}

export function parsePartnerProfile(data: unknown, previous?: PartnerProfile): PartnerProfile {
  const p = obj(data);
  const partnerType = str(p.partnerType) as PartnerType;
  if (!PARTNER_TYPES.includes(partnerType) || !str(p._id)) bad();
  const user = obj(p.user);
  const address = obj(p.address);
  const hours = obj(p.operatingHours);
  const hospital = obj(p.hospitalDetails);
  const beds = obj(hospital.beds);
  const ambulance = obj(p.ambulanceDetails);
  const facilities = Array.isArray(p.facilities) ? p.facilities.map(str).filter(Boolean) : [];
  const contactName = [str(user.firstName), str(user.lastName)].filter(Boolean).join(" ");
  return {
    // The PUT response does not populate the user, so the contact details are carried over.
    contactName: contactName || previous?.contactName || "",
    email: str(user.email) || previous?.email || "",
    partnerType,
    clinicName: str(p.clinicName),
    licenseNumber: str(p.licenseNumber),
    officialPhone: str(p.officialPhone),
    officialEmail: str(p.officialEmail),
    address: { street: str(address.street), city: str(address.city), state: str(address.state), zipCode: str(address.zipCode), landmark: str(address.landmark) },
    operatingHours: { openTime: str(hours.openTime), closeTime: str(hours.closeTime), is24x7: hours.is24x7 === true },
    facilities,
    verification: verificationOf(p),
    beds: {
      totalICUBeds: count(beds.totalICUBeds),
      availableICUBeds: count(beds.availableICUBeds),
      totalGeneralBeds: count(beds.totalGeneralBeds),
      availableGeneralBeds: count(beds.availableGeneralBeds)
    },
    associatedDoctors: Array.isArray(hospital.associatedDoctors) ? hospital.associatedDoctors.length : 0,
    ambulance: { vehicleNumber: str(ambulance.vehicleNumber), isAvailable: ambulance.isAvailable !== false },
    homeDeliveryAvailable: obj(p.chemistDetails).homeDeliveryAvailable === true
  };
}

async function put(body: Raw, previous: PartnerProfile): Promise<PartnerProfile> {
  const data = await api.put<unknown>("/partner/profile", body);
  return parsePartnerProfile(obj(data).partner, previous);
}

export const partnerService = {
  async profile(): Promise<PartnerProfile> {
    return parsePartnerProfile(await api.get<unknown>("/partner/profile"));
  },

  /** General details. Every address and hours key is sent so the server's merge replaces them all. */
  saveFacility(input: FacilityInput, previous: PartnerProfile): Promise<PartnerProfile> {
    const a = input.address;
    const h = input.operatingHours;
    return put({
      clinicName: input.clinicName.trim(),
      officialPhone: input.officialPhone,
      address: { street: a.street.trim(), city: a.city.trim(), state: a.state.trim(), zipCode: a.zipCode.trim(), landmark: a.landmark.trim() },
      operatingHours: { openTime: h.is24x7 ? "" : h.openTime, closeTime: h.is24x7 ? "" : h.closeTime, is24x7: h.is24x7 }
    }, previous);
  },

  /** Services and the type-specific block. Beds go flat in hospitalDetails, the shape the controller reads. */
  saveServices(input: ServicesInput, previous: PartnerProfile): Promise<PartnerProfile> {
    const body: Raw = { facilities: input.facilities };
    if (input.beds && hasBeds(previous.partnerType)) body.hospitalDetails = { ...input.beds };
    if (input.ambulance && hasFleet(previous.partnerType)) {
      body.ambulanceDetails = { vehicleNumber: input.ambulance.vehicleNumber.trim().toUpperCase(), isAvailable: input.ambulance.isAvailable };
    }
    if (input.homeDeliveryAvailable !== undefined && hasHomeDelivery(previous.partnerType)) {
      body.chemistDetails = { homeDeliveryAvailable: input.homeDeliveryAvailable };
    }
    return put(body, previous);
  },

  setDispatchAvailable(isAvailable: boolean, previous: PartnerProfile): Promise<PartnerProfile> {
    return put({ ambulanceDetails: { vehicleNumber: previous.ambulance.vehicleNumber, isAvailable } }, previous);
  },

  setHomeDelivery(homeDeliveryAvailable: boolean, previous: PartnerProfile): Promise<PartnerProfile> {
    return put({ chemistDetails: { homeDeliveryAvailable } }, previous);
  }
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isValidTime = (t: string) => TIME.test(t);
export const isValidPin = (v: string) => /^[1-9]\d{5}$/.test(v.trim());

export function hoursLabel(h: OperatingHours): string {
  if (h.is24x7) return "Open 24/7";
  if (h.openTime && h.closeTime) return `${h.openTime} – ${h.closeTime}`;
  return "Not set";
}
