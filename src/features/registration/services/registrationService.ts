import { env } from "@/config/env";
import { logger } from "@/security/logger";
import type { VolunteerFormData } from "../context/VolunteerRegistrationContext";

/**
 * Registration submit layer: the ONE place to connect the existing MERN backend.
 *
 * Right now every function is a demo (it waits a moment and succeeds), exactly like the original
 * registration project, which only had `// TODO` placeholders. To go live, replace the body of
 * `send()` with a real request and keep the rest. Suggested endpoints:
 *
 *   patient    POST {API}/api/auth/register/patient
 *   doctor     POST {API}/api/auth/register/doctor        (multipart: documents)
 *   partner    POST {API}/api/auth/register/partner/:type (multipart: documents)
 *   volunteer  POST {API}/api/auth/register/volunteer     (multipart: documents + selfie)
 *
 * Rules to keep when wiring it up:
 *  - never log the payload (it holds a password and identity documents);
 *  - send over https only (env.apiBaseUrl already enforces this);
 *  - do not keep the password in app state after a successful submit.
 */
export type RegistrationKind = "patient" | "doctor" | "partner" | "volunteer";
export interface RegistrationResult { success: boolean; message: string }

const UNAVAILABLE: RegistrationResult = {
  success: false,
  message: "Registration isn't available in this build yet. Please update the app."
};

async function send(kind: RegistrationKind, _payload: unknown): Promise<RegistrationResult> {
  // Demo builds only. A release build must talk to the real backend, so it refuses instead of pretending.
  if (!env.demoAuthEnabled) return UNAVAILABLE;
  logger.debug("Registration submitted (demo)", { kind });
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { success: true, message: "Registration received." };
}

export const registrationService = {
  registerPatient: (payload: Record<string, unknown>) => send("patient", payload),
  registerDoctor: (payload: Record<string, unknown>) => send("doctor", payload),
  registerPartner: (payload: Record<string, unknown>) => send("partner", payload),
  registerVolunteer: (payload: VolunteerFormData) => send("volunteer", payload)
};
