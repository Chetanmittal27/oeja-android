export type AccountRole = "patient" | "doctor" | "partner" | "volunteer" | "admin";

export interface OejaUser {
  id: string;
  name: string;
  phone?: string;
  language: "en" | "hi";
  /** Which kind of account is signed in. Decides the first screen after sign-in. */
  role?: AccountRole;
  isDemoUser?: boolean;
}
