import type { ConsultMode } from "@/features/home/services/patientDashboardService";

const onlineMethods = [
  { id: "upi", label: "UPI", description: "Google Pay, PhonePe, Paytm or another UPI app", icon: "cellphone" },
  { id: "card", label: "Credit or debit card", description: "Pay with your bank card", icon: "credit-card-outline" },
  { id: "netbanking", label: "Net banking", description: "Pay from your bank account", icon: "bank-outline" },
] as const;

const cash = { id: "cash", label: "Cash at clinic", description: "Available for in-person appointments", icon: "cash" } as const;
export type DemoPaymentMethod = (typeof onlineMethods)[number]["id"] | typeof cash.id;
export interface DemoPayment {
  amount: number;
  method: DemoPaymentMethod | "free";
  completedAt: number;
}

export function demoPaymentMethods(mode: ConsultMode) {
  return mode === "Offline" ? [...onlineMethods, cash] : onlineMethods;
}

export function paymentMethodLabel(method: DemoPayment["method"]): string {
  if (method === "free") return "No payment required";
  return demoPaymentMethods("Offline").find((option) => option.id === method)?.label ?? "";
}

export const demoRazorpay = {
  pay(amount: number, mode: ConsultMode, method: DemoPaymentMethod | null): DemoPayment {
    if (!Number.isFinite(amount) || amount < 0) throw new Error("The consultation fee is unavailable.");
    const completedAt = Date.now();
    if (amount === 0 && method === null) return { amount, completedAt, method: "free" };
    if (!method || !demoPaymentMethods(mode).some((option) => option.id === method)) {
      throw new Error("Choose an available payment method.");
    }
    return { amount, method, completedAt };
  },
};
