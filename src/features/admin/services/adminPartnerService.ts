import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";
import {
  parsePartnerProfile, type Ambulance, type Beds, type FacilityInput, type PartnerProfile, type PartnerType,
} from "@/features/partnerDashboard/services/partnerService";

export interface ActivePartner extends PartnerProfile {
  id: string;
  description: string;
  updatedAt: string;
}

export type PartnerDirectoryStatus = "active" | "deactivated";
export interface PartnerDirectoryFilters { status?: PartnerDirectoryStatus; search?: string; type?: PartnerType; page?: number; limit?: number }
export interface PartnerUpdate extends Partial<FacilityInput> {
  description?: string;
  officialEmail?: string;
  facilities?: string[];
  beds?: Beds;
  ambulance?: Ambulance;
  homeDelivery?: boolean;
}

const root = "/admin/partners";
const activeRoot = `${root}/active`;
export const partnerDirectoryKey = (adminId?: string) => ["admin", adminId, "partners"] as const;

function parsePartner(data: unknown): ActivePartner {
  const profile = parsePartnerProfile(data);
  const row = data as { _id: string; description?: string; updatedAt?: string };
  return { ...profile, id: row._id, description: row.description ?? "", updatedAt: row.updatedAt ?? "" };
}

export const adminPartnerService = {
  async directory({ status = "active", ...filters }: PartnerDirectoryFilters, signal?: AbortSignal) {
    const result = await api.get<{ partners: unknown[]; total: number; hasMore: boolean }>(`${root}/${status}`, { params: filters, signal });
    if (!Array.isArray(result?.partners) || !Number.isInteger(result.total)) {
      throw new ApiError("unknown", "The partner directory could not be read.");
    }
    return { ...result, partners: result.partners.map(parsePartner) };
  },
  async get(id: string, signal?: AbortSignal) {
    return parsePartner(await api.get(`${activeRoot}/${encodeURIComponent(id)}`, { signal }));
  },
  async update(partner: ActivePartner, changes: PartnerUpdate) {
    return parsePartner(await api.patch(`${activeRoot}/${encodeURIComponent(partner.id)}`, { expectedUpdatedAt: partner.updatedAt, ...changes }));
  },
};
