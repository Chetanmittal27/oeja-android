import { api } from "@/services/api/apiClient";

/**
 * Care API, verified in the web backend (all `protect`, Patient role unless noted):
 *   GET  /askdoc/doctors/available     any signed-in role. { doctors: [ { _id, name, specialization, experienceYears, consultationFee, averageRating, totalReviews } ] }
 *   GET  /prescriptions/history        Patient. [ { _id, createdAt, diagnosis, followUpDate, doctor{ specialization, user{firstName,lastName} },
 *                                        medicines: [ { name, dosage, frequency, duration, instructions } ] } ]  newest first
 *   GET  /vault/emergency-card         { card: { bloodGroup, allergies[], emergencyContact{name,relationship,phone}, activeMedications[{name,dosage,frequency}] } }
 *   POST /chat/start                   { session{ _id } }  (returns the open session when one exists)
 *   GET  /chat/:sessionId/history      { messages: [ { _id, sender: "patient"|"assistant", content } ] }
 *   POST /chat/:sessionId/message      body { message } -> { patientMessage, assistantMessage }
 * Not available: reminders store, live doctor calls, and the emergency dispatch (POST /emergency needs GPS coordinates and the app has no location access).
 * Responses are checked at runtime. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const bad = (): never => { throw new Error("Unexpected response"); };
const time = (v: unknown): number | null => {
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};

export interface OnlineDoctor { id: string; name: string; specialization: string; experienceYears: number; fee: number; rating: number }
export interface Medicine { name: string; dosage: string; frequency: string; duration: string; instructions: string }
export interface PrescriptionItem { id: string; createdAt: number | null; diagnosis: string; doctorName: string; followUpAt: number | null; medicines: Medicine[] }
export interface EmergencyCard {
  bloodGroup: string;
  allergies: string[];
  contact: { name: string; relationship: string; phone: string } | null;
  medications: string[];
}
export interface ChatMsg { id: string; from: "bot" | "user"; text: string }

const chatMsg = (m: Raw): ChatMsg => {
  const id = str(m._id);
  const text = str(m.content);
  if (!id || !text) bad();
  return { id, from: m.sender === "patient" ? "user" : "bot", text };
};

export const careService = {
  async onlineDoctors(): Promise<OnlineDoctor[]> {
    const data = obj(await api.get<unknown>("/askdoc/doctors/available"));
    return arr(data.doctors).map((d) => {
      const id = str(d._id);
      if (!id) bad();
      return {
        id,
        name: str(d.name) ? `Dr ${str(d.name).replace(/^dr\.?\s+/i, "")}` : "Doctor",
        specialization: str(d.specialization),
        experienceYears: num(d.experienceYears),
        fee: num(d.consultationFee),
        rating: num(d.averageRating)
      };
    });
  },

  async prescriptions(): Promise<PrescriptionItem[]> {
    const data = await api.get<unknown>("/prescriptions/history");
    return arr(data).map((p) => {
      const id = str(p._id);
      if (!id) bad();
      const doctor = obj(p.doctor);
      const user = obj(doctor.user);
      const name = `${str(user.firstName)} ${str(user.lastName)}`.trim();
      return {
        id,
        createdAt: time(p.createdAt),
        diagnosis: str(p.diagnosis),
        doctorName: name ? `Dr ${name.replace(/^dr\.?\s+/i, "")}` : "",
        followUpAt: time(p.followUpDate),
        medicines: arr(p.medicines)
          .map((m) => ({ name: str(m.name), dosage: str(m.dosage), frequency: str(m.frequency), duration: str(m.duration), instructions: str(m.instructions) }))
          .filter((m) => m.name)
      };
    });
  },

  async emergencyCard(): Promise<EmergencyCard> {
    const card = obj(obj(await api.get<unknown>("/vault/emergency-card")).card);
    const ec = obj(card.emergencyContact);
    const contact = str(ec.name) || str(ec.phone) ? { name: str(ec.name), relationship: str(ec.relationship), phone: str(ec.phone) } : null;
    const bg = str(card.bloodGroup);
    return {
      bloodGroup: /^(A|B|AB|O)[+-]$/.test(bg) ? bg : "",
      allergies: Array.isArray(card.allergies) ? card.allergies.map(str).filter(Boolean) : [],
      contact,
      medications: [...new Set(arr(card.activeMedications).map((m) => str(m.name)).filter(Boolean))]
    };
  },

  /** Opens (or resumes) the assistant chat and returns its id with any earlier messages. */
  async startChat(): Promise<{ sessionId: string; messages: ChatMsg[] }> {
    const started = obj(obj(await api.post<unknown>("/chat/start")).session);
    const sessionId = str(started._id);
    if (!sessionId) bad();
    const history = obj(await api.get<unknown>(`/chat/${encodeURIComponent(sessionId)}/history`));
    return { sessionId, messages: arr(history.messages).map(chatMsg) };
  },

  async sendChat(sessionId: string, message: string): Promise<{ user: ChatMsg; bot: ChatMsg }> {
    const data = obj(await api.post<unknown>(`/chat/${encodeURIComponent(sessionId)}/message`, { message }));
    return { user: chatMsg(obj(data.patientMessage)), bot: chatMsg(obj(data.assistantMessage)) };
  }
};
