import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";

export type NotificationPreferences = {
  inAppEnabled: boolean;
  smsEnabled: boolean;
  emailEnabled: boolean;
};

export type VolunteerPosition = readonly [longitude: number, latitude: number];
export type VolunteerProfile = {
  isAvailable: boolean;
  isOnAssignment: boolean;
  notificationPreferences: NotificationPreferences;
  position: { coordinates: VolunteerPosition; updatedAt: string } | null;
};

export type DispatchOffer = {
  emergencyId: string;
  action: "Pending" | "Acknowledged";
  distanceKm: number;
  notifiedAt: string;
};

export type ActiveAssignment = {
  emergencyId: string;
  resolvedAddress: string;
  medicalSummary?: string;
  acceptedAt?: string | null;
};

export type AssignmentAction = "acknowledge" | "accept" | "decline" | "close";

function isPosition(value: unknown): value is VolunteerPosition {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [longitude, latitude] = value;
  return Number.isFinite(longitude) && Math.abs(longitude) <= 180
    && Number.isFinite(latitude) && Math.abs(latitude) <= 90;
}

function unexpectedResponse(): never {
  throw new ApiError("unknown", "The volunteer service returned an unexpected response.");
}

export const volunteerService = {
  async profile(signal?: AbortSignal): Promise<VolunteerProfile> {
    const data = await api.get<{
      volunteer?: Omit<VolunteerProfile, "position"> & {
        location?: { coordinates?: unknown };
        lastLocationUpdatedAt?: string | null;
      };
    }>("/volunteers/profile", { signal });
    const profile = data?.volunteer;
    const preferences = profile?.notificationPreferences;
    if (typeof profile?.isAvailable !== "boolean" || typeof profile.isOnAssignment !== "boolean"
      || typeof preferences?.inAppEnabled !== "boolean" || typeof preferences.smsEnabled !== "boolean"
      || typeof preferences.emailEnabled !== "boolean") unexpectedResponse();

    // New accounts have a database placeholder at [0, 0] with no recorded update.
    const updatedAt = profile.lastLocationUpdatedAt;
    const coordinates = profile.location?.coordinates;
    return {
      isAvailable: profile.isAvailable,
      isOnAssignment: profile.isOnAssignment,
      notificationPreferences: preferences,
      position: updatedAt && isPosition(coordinates) ? { coordinates, updatedAt } : null,
    };
  },

  async assignments(signal?: AbortSignal): Promise<{ assignment: ActiveAssignment | null; offers: DispatchOffer[] }> {
    const data = await api.get<{
      assignment: (ActiveAssignment & { status: string }) | null;
      offers: DispatchOffer[];
    }>("/volunteers/active-assignment", { signal });
    if (!Array.isArray(data?.offers) || (data.assignment !== null
      && (data.assignment?.status !== "Accepted" || typeof data.assignment.emergencyId !== "string"
        || typeof data.assignment.resolvedAddress !== "string"))) unexpectedResponse();
    if (data.offers.some((offer) => !offer || typeof offer.emergencyId !== "string"
      || (offer.action !== "Pending" && offer.action !== "Acknowledged")
      || !Number.isFinite(offer.distanceKm) || typeof offer.notifiedAt !== "string")) unexpectedResponse();
    return data;
  },

  setAvailability: (isAvailable: boolean) => api.put<void>("/volunteers/availability", { isAvailable }),
  setPreferences: (preferences: NotificationPreferences) => api.put<void>("/volunteers/preferences", preferences),
  setLocation: (coordinates: VolunteerPosition) => api.put<void>("/volunteers/location", { type: "Point", coordinates }),
  registerPushDevice: (expoToken: string | null) =>
    api.put<void>("/auth/phone/volunteer/push-device", { expoToken }, {
      headers: { "X-Requested-With": "XMLHttpRequest" },
      withCredentials: true,
    }),
  respond: (emergencyId: string, action: AssignmentAction) =>
    api.post<void>(`/emergencies/${encodeURIComponent(emergencyId)}/respond`, { action }),
};
