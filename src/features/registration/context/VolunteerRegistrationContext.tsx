import { createContext, useContext, useState, ReactNode } from 'react';

export interface VolunteerFormData {
    // Step 1 — Basic Information (collected on the shared Create Account screen)
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    dob: string;
    gender: string;
    primaryLocation: string;

    // Step 2 — Skills & Availability
    skills: string[];
    availableDays: string[];
    timePreferences: string[];

    // Step 3 — Identity & Verification
    idNumber: string;
    documents: Record<string, string | null>;
    selfie: string | null;
}

const initialData: VolunteerFormData = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    dob: '',
    gender: '',
    primaryLocation: '',

    skills: [],
    availableDays: [],
    timePreferences: [],

    idNumber: '',
    documents: {},
    selfie: null,
};

const VolunteerRegistrationContext = createContext<{
    data: VolunteerFormData;
    updateData: (fields: Partial<VolunteerFormData>) => void;
    reset: () => void;
} | null>(null);

export function VolunteerRegistrationProvider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<VolunteerFormData>(initialData);
    const updateData = (fields: Partial<VolunteerFormData>) => setData((prev) => ({ ...prev, ...fields }));
  const reset = () => setData(initialData);
    return (
        <VolunteerRegistrationContext.Provider value={{ data, updateData, reset }}>
            {children}
        </VolunteerRegistrationContext.Provider>
    );
}

export function useVolunteerRegistration() {
    const ctx = useContext(VolunteerRegistrationContext);
    if (!ctx) throw new Error('useVolunteerRegistration must be used within VolunteerRegistrationProvider');
    return ctx;
}