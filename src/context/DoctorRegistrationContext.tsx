import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Qualification {
  degree: string;
  institution: string;
  year: string;
}

export interface DoctorDocuments {
  medicalLicense: string | null;
  degreeCertificate: string | null;
  governmentId: string | null;
}

export interface DoctorRegistrationData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  specialization: string;
  registrationNumber: string;
  yearsOfExperience: string;
  qualifications: Qualification[];
  clinicName: string;
  clinicAddress: string;
  consultationFee: string;
  availability: string[];
  documents: DoctorDocuments;
}

export interface DoctorRegistrationContextType {
  data: DoctorRegistrationData;
  updateData: (partial: Partial<DoctorRegistrationData>) => void;
  resetData: () => void;
}

const initialData: DoctorRegistrationData = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  specialization: '',
  registrationNumber: '',
  yearsOfExperience: '',
  qualifications: [],
  clinicName: '',
  clinicAddress: '',
  consultationFee: '',
  availability: [],
  documents: {
    medicalLicense: null,
    degreeCertificate: null,
    governmentId: null,
  },
};

const DoctorRegistrationContext = createContext<DoctorRegistrationContextType | undefined>(undefined);

export function DoctorRegistrationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<DoctorRegistrationData>(initialData);

  const updateData = (partial: Partial<DoctorRegistrationData>) => {
    setData((prev) => ({ ...prev, ...partial }));
  };

  const resetData = () => {
    setData(initialData);
  };

  return (
    <DoctorRegistrationContext.Provider value={{ data, updateData, resetData }}>
      {children}
    </DoctorRegistrationContext.Provider>
  );
}

export function useDoctorRegistration(): DoctorRegistrationContextType {
  const context = useContext(DoctorRegistrationContext);
  if (!context) {
    throw new Error('useDoctorRegistration must be used within a DoctorRegistrationProvider');
  }
  return context;
}
