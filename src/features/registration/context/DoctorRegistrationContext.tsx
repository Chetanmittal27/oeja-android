import { createContext, useContext, useState, ReactNode } from 'react';

export type { PickedDocument } from "../types";
import type { PickedDocument } from "../types";

interface Qualification { degree: string; institution: string; year: string; }

interface DoctorFormData {
  firstName: string; lastName: string; email: string; phone: string; password: string;
  specialization: string; registrationNumber: string; yearsOfExperience: string;
  qualifications: Qualification[];
  clinicName: string; clinicAddress: string; consultationFee: string; availability: string[];
  documents: { medicalLicense: PickedDocument | null; degreeCertificate: PickedDocument | null; governmentId: PickedDocument | null; };
}

const initialData: DoctorFormData = {
  firstName: '', lastName: '', email: '', phone: '', password: '',
  specialization: '', registrationNumber: '', yearsOfExperience: '',
  qualifications: [{ degree: '', institution: '', year: '' }],
  clinicName: '', clinicAddress: '', consultationFee: '', availability: [],
  documents: { medicalLicense: null, degreeCertificate: null, governmentId: null },
};

const DoctorRegistrationContext = createContext<{ data: DoctorFormData; updateData: (fields: Partial<DoctorFormData>) => void;
    reset: () => void; } | null>(null);

export function DoctorRegistrationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DoctorFormData>(initialData);
  const updateData = (fields: Partial<DoctorFormData>) => setData((prev) => ({ ...prev, ...fields }));
  const reset = () => setData(initialData);
  return <DoctorRegistrationContext.Provider value={{ data, updateData, reset }}>{children}</DoctorRegistrationContext.Provider>;
}

export function useDoctorRegistration() {
  const ctx = useContext(DoctorRegistrationContext);
  if (!ctx) throw new Error('useDoctorRegistration must be used within DoctorRegistrationProvider');
  return ctx;
}