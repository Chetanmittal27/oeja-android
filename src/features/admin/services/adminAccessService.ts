import { api } from "@/services/api/apiClient";

export interface ApprovedAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  active: boolean;
  canChangeAccess: boolean;
  helper?: { id: string; verification: string; services: string[] };
  partner?: { id: string; name: string; type: string; verification: string };
  doctor?: { specialty: string; verification: string };
}

interface Directory {
  users: ApprovedAccount[];
  total: number;
  hasMore: boolean;
  roles: string[];
  rekhaServices: Record<string, string>;
}

export const approvedUsersKey = (adminId?: string) => ["admin", adminId, "approved-users"] as const;

export const adminAccessService = {
  directory(filters: { role?: string; search?: string; page?: number; access?: string; limit?: number }, signal: AbortSignal) {
    const params = { ...filters, role: filters.role || undefined, access: filters.access || undefined };
    return api.get<Directory>("/admin/users", { params, signal });
  },
  changeAccess(user: ApprovedAccount) {
    return api.put<{ user: ApprovedAccount }>(`/admin/users/${encodeURIComponent(user.id)}/access`, {
      active: !user.active, expectedActive: user.active,
    });
  },
  changeWorkerServices(id: string, approvedServices: string[], expectedApprovedServices: string[]) {
    return api.put<{ helper: { approvedServices: string[] } }>(
      `/admin/rekha-helpers/${encodeURIComponent(id)}/services`, { approvedServices, expectedApprovedServices },
    );
  },
};
