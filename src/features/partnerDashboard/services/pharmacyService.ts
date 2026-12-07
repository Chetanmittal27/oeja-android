import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";
import type { RequestStatus } from "../config/partnerPortal";

export type PharmacyStock = {
  _id: string;
  name: string;
  quantity: number;
  reorderLevel: number;
};

type OrderLine = { stockId: string; quantity: number };

export type PharmacyOrderInput = {
  requestKey: string;
  reference: string;
  kind: "prescription" | "otc";
  fulfillment: "pickup" | "delivery";
  deliveryAddress?: string;
  lines: OrderLine[];
};

export type PharmacyOrder = Omit<PharmacyOrderInput, "requestKey" | "lines"> & {
  _id: string;
  lines: (OrderLine & { name: string })[];
  status: RequestStatus;
  createdAt: string;
};

export type PharmacyOperations = { stock: PharmacyStock[]; orders: PharmacyOrder[]; homeDeliveryAvailable: boolean };
export const MAX_STOCK = 99999;
const PHARMACY = "/partner/pharmacy";
const STATUSES: readonly RequestStatus[] = ["new", "accepted", "progress", "done", "declined"];

export const pharmacyService = {
  async operations(signal?: AbortSignal): Promise<PharmacyOperations> {
    const data = await api.get<PharmacyOperations>(`${PHARMACY}/operations`, { signal });
    if (!Array.isArray(data?.stock) || !Array.isArray(data.orders) || typeof data.homeDeliveryAvailable !== "boolean"
      || data.stock.some((item) => !item || typeof item._id !== "string" || typeof item.name !== "string"
        || !Number.isInteger(item.quantity) || !Number.isInteger(item.reorderLevel))
      || data.orders.some((order) => !order || typeof order._id !== "string" || !STATUSES.includes(order.status)
        || !Array.isArray(order.lines) || order.lines.some((line) => !line || typeof line.name !== "string"
          || !Number.isInteger(line.quantity)))) {
      throw new ApiError("unknown", "The pharmacy service returned an unexpected response.");
    }
    return data;
  },
  addStock: (item: Omit<PharmacyStock, "_id">) => api.post(`${PHARMACY}/stock`, item),
  adjustStock: (item: PharmacyStock, delta: number) =>
    api.patch(`${PHARMACY}/stock/${encodeURIComponent(item._id)}`, { delta, expectedQuantity: item.quantity }),
  setReorderLevel: (id: string, reorderLevel: number) => api.patch(`${PHARMACY}/stock/${encodeURIComponent(id)}`, { reorderLevel }),
  recordOrder: (order: PharmacyOrderInput) => api.post(`${PHARMACY}/orders`, order),
  setOrderStatus: (id: string, status: Exclude<RequestStatus, "new">) =>
    api.patch(`${PHARMACY}/orders/${encodeURIComponent(id)}/status`, { status }),
};
