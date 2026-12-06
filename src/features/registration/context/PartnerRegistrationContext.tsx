import { createContext, useContext, useState, ReactNode } from 'react';
import type { PickedDocument } from '@/features/registration/types';
import { DayHours } from '@/features/registration/components/partner/OperatingHoursRow';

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
    driverPhone: string;
    licenseNumber: string;
}

export interface BedCapacity {
    totalRooms: number;
    icuBeds: number;
    generalBeds: number;
}

export interface PartnerFormData {
    partnerType: PartnerType | null;
    organization: OrgDetails;

    // Hospital / Clinic
    facilityType: 'Hospital' | 'Clinic' | 'Multi-specialty';
    bedCapacity: BedCapacity;
    servicesOffered: string[];
    ambulanceService: boolean;
    inHouseLab: boolean;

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
    documents: Record<string, PickedDocument | null>;

    // Account (the sign-in is the organization email entered earlier; the password is never kept after submit)
    contactFullName: string;
    contactRole: '' | 'Owner' | 'Manager';
    password: string;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const initialData: PartnerFormData = {

    partnerType: null,
    organization: { name: '', licenseNumber: '', address: '', phone: '', email: '' },

    facilityType: 'Hospital',
    bedCapacity: { totalRooms: 0, icuBeds: 0, generalBeds: 0 },
    servicesOffered: [],
    ambulanceService: false,
    inHouseLab: false,

    homeDelivery: false,
    categoriesStocked: [],
    is24Hour: false,
    operatingHours: DAYS.map((day) => ({ day, open: '08:00 AM', close: '08:00 PM', closed: false })),

    testsOffered: [],
    testingStations: 1,
    turnaroundTime: '',
    homeCollection: false,

    vehicles: [{ id: '1', vehicleNumber: '', type: '', driverName: '', driverPhone: '', licenseNumber: '' }],
    baseLocation: '',
    serviceRadius: 15,
    available247: false,

    documents: {},

    contactFullName: '',
    contactRole: '',
    password: '',
};

const PartnerRegistrationContext = createContext<{
    data: PartnerFormData;
    updateData: (fields: Partial<PartnerFormData>) => void;
    reset: () => void;
} | null>(null);

export function PartnerRegistrationProvider({ children }: { children: ReactNode }) {
    const [data, setData] = useState<PartnerFormData>(initialData);
    const updateData = (fields: Partial<PartnerFormData>) => setData((prev) => ({ ...prev, ...fields }));
  const reset = () => setData(initialData);
    return (
        <PartnerRegistrationContext.Provider value={{ data, updateData, reset }}>
            {children}
        </PartnerRegistrationContext.Provider>
    );
}

export function usePartnerRegistration() {
    const ctx = useContext(PartnerRegistrationContext);
    if (!ctx) throw new Error('usePartnerRegistration must be used within PartnerRegistrationProvider');
    return ctx;
}