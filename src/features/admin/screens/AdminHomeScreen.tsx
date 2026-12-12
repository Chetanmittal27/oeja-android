import React, { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { adminService } from "@/features/admin/services/adminService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { useLoad } from "@/features/doctor/components/useLoad";
import { PortalHeader, PortalTabBar, initialsOf, portalStyles, type AdminTab } from "@/features/admin/components/AdminPortalUi";
import { AdminDashboardPanel } from "@/features/admin/screens/panels/AdminDashboardPanel";
import { AdminDoctorsPanel } from "@/features/admin/screens/panels/AdminDoctorsPanel";
import { AdminPartnersPanel } from "@/features/admin/screens/panels/AdminPartnersPanel";
import { AdminReportsPanel } from "@/features/admin/screens/panels/AdminReportsPanel";
import { AdminProfilePanel } from "@/features/admin/screens/panels/AdminProfilePanel";

type Props = NativeStackScreenProps<AppStackParamList, "AdminHome">;

export interface PendingQueue {
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => void;
  retry: () => void;
}

/** Admin portal shell (Stitch "SwasthSetu Admin"): header, five tabs, and the shared pending doctor / partner queues. */
export function AdminHomeScreen({ navigation, route }: Props) {
  const name = useAuthStore((state) => state.user?.name ?? "Admin");
  const setPartners = useAdminStore((state) => state.setPartners);
  const setDoctors = useAdminStore((state) => state.setDoctors);
  const [tab, setTab] = useState<AdminTab>("dashboard");

  const requestedTab = route.params?.tab;
  useEffect(() => {
    if (!requestedTab) return;
    setTab(requestedTab);
    navigation.setParams({ tab: undefined });
  }, [requestedTab, navigation]);

  const { loading, refreshing, error, refresh, retry } = useLoad(useCallback(async () => {
    const [p, d] = await Promise.all([adminService.pendingPartners(), adminService.pendingDoctors()]);
    setPartners(p);
    setDoctors(d);
    return true;
  }, [setPartners, setDoctors]));
  const queue: PendingQueue = { loading, refreshing, error, refresh, retry };

  const openDoctor = (id: string) => navigation.navigate("AdminDoctorDetail", { id });
  const openPartner = (id: string) => navigation.navigate("AdminPartnerDetail", { id });
  const openActivePartners = () => navigation.navigate("AdminActivePartners");

  return (
    <View style={portalStyles.screen}>
      <PortalHeader initials={initialsOf(name)} onBack={tab === "dashboard" ? undefined : () => setTab("dashboard")} />
      <View style={{ flex: 1 }}>
        {tab === "dashboard" ? <AdminDashboardPanel name={name} queue={queue} onTab={setTab} onDoctor={openDoctor} onPartner={openPartner} onActivePartners={openActivePartners} onUsers={() => navigation.navigate("AdminUsers")} /> : null}
        {tab === "doctors" ? <AdminDoctorsPanel queue={queue} onDoctor={openDoctor} /> : null}
        {tab === "partners" ? <AdminPartnersPanel queue={queue} onPartner={openPartner} onActivePartners={openActivePartners} /> : null}
        {tab === "reports" ? <AdminReportsPanel /> : null}
        {tab === "profile" ? <AdminProfilePanel name={name} /> : null}
      </View>
      <PortalTabBar tab={tab} onChange={setTab} />
    </View>
  );
}
