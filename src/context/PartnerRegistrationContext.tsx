import { createContext, useContext, useState, ReactNode } from 'react';
import { DayHours } from '@/components/partner/OperatingHoursRow';

export type PartnerType = 'hospital' | 'ambulance' | 'lab' | 'pharmacy';

export interface OrgDetails {
  name: string;
  licenseNumber: string;
  address: string;
  phone: string;
  email: string;
}

export interface Vehicle {
  id: string;
  vehicleNumber: string;
  type: string;
  driverName: string;
  licenseNumber: string;
}

interface PartnerFormData {
  partnerType: PartnerType | null;
  organization: OrgDetails;

  // Pharmacy
  homeDelivery: boolean;
  categoriesStocked: string[];
  is24Hour: boolean;
  operatingHours: DayHours[];

  // Lab
  testsOffered: string[];
  testingStations: number;
  turnaroundTime: string;
  homeCollection: boolean;

  // Ambulance
  vehicles: Vehicle[];
  baseLocation: string;
  serviceRadius: number;
  available247: boolean;

  // Shared
  documents: Record<string, string | null>;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const initialData: PartnerFormData = {
  partnerType: null,
  organization: { name: '', licenseNumber: '', address: '', phone: '', email: '' },

  homeDelivery: false,
  categoriesStocked: [],
  is24Hour: false,
  operatingHours: DAYS.map((day) => ({ day, open: '08:00 AM', close: '08:00 PM', closed: false })),

  testsOffered: [],
  testingStations: 1,
  turnaroundTime: '',
  homeCollection: false,

  vehicles: [{ id: '1', vehicleNumber: '', type: '', driverName: '', licenseNumber: '' }],
  baseLocation: '',
  serviceRadius: 15,
  available247: false,

  documents: {},
};

const PartnerRegistrationContext = createContext<{
  data: PartnerFormData;
  updateData: (fields: Partial<PartnerFormData>) => void;
} | null>(null);

export function PartnerRegistrationProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PartnerFormData>(initialData);
  const updateData = (fields: Partial<PartnerFormData>) => setData((prev) => ({ ...prev, ...fields }));
  return (
    <PartnerRegistrationContext.Provider value={{ data, updateData }}>
      {children}
    </PartnerRegistrationContext.Provider>
  );
}

export function usePartnerRegistration() {
  const ctx = useContext(PartnerRegistrationContext);
  if (!ctx) throw new Error('usePartnerRegistration must be used within PartnerRegistrationProvider');
  return ctx;
}