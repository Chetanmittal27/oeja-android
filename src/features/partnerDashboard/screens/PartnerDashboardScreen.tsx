import React, { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { HeaderIconButton, PortalHeader, PortalTabBar, initialsOf, portalStyles } from "@/components/portal/PortalUi";
import { PORTALS, portalKindOf, type PartnerTab } from "@/features/partnerDashboard/config/partnerPortal";
import { partnerService } from "@/features/partnerDashboard/services/partnerService";
import { PartnerHomePanel } from "./PartnerHomePanel";
import { AmbulanceHomePanel } from "./AmbulanceHomePanel";
import { LabHomePanel } from "./LabHomePanel";
import { PharmacyHomePanel } from "./PharmacyHomePanel";
import { PartnerRequestsPanel } from "./PartnerRequestsPanel";
import { PartnerStockPanel } from "./PartnerStockPanel";
import { PartnerServicesPanel } from "./PartnerServicesPanel";
import { PartnerFacilityPanel } from "./PartnerFacilityPanel";
import { colors } from "@/theme/colors";

export type { PartnerTab };

/**
 * Partner portal shown after sign-in and the SMS code. The account's partner type picks one of five portals
 * (hospital, clinic, pharmacy / chemist, lab, ambulance) that share the same chrome as the admin and doctor portals.
 */
export function PartnerDashboardScreen() {
  const signOut = useAuthStore((s) => s.signOut);
  const { data: profile, setData: setProfile, error, loading, retry } = useLoad(partnerService.profile);
  const [tab, setTab] = useState<PartnerTab>("home");

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "You will need your password and an SMS code to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: signOut }
    ]);

  const config = profile ? PORTALS[portalKindOf(profile.partnerType)] : null;
  const header = (
    <PortalHeader
      tag="PARTNER"
      caption={config?.caption ?? "PARTNER PORTAL"}
      initials={initialsOf(profile?.clinicName ?? "", "PT")}
      right={<HeaderIconButton icon="logout" label="Sign out" onPress={confirmSignOut} />}
    />
  );

  if (!profile || !config) {
    return (
      <View style={portalStyles.screen}>
        {header}
        {loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.adminBlue} /> : (
          <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your dashboard" body={error ?? undefined} actionLabel="Try again" onAction={retry} />
        )}
      </View>
    );
  }

  return (
    <View style={portalStyles.screen}>
      {header}
      <View style={{ flex: 1 }}>
        {/* Panels remount on tab change, so the Services and Profile forms reload fresh data. */}
        {tab === "home" && config.kind === "ambulance" ? <AmbulanceHomePanel profile={profile} config={config} onProfile={setProfile} go={setTab} /> : null}
        {tab === "home" && config.kind === "lab" ? <LabHomePanel profile={profile} config={config} go={setTab} /> : null}
        {tab === "home" && config.kind === "pharmacy" ? <PharmacyHomePanel profile={profile} config={config} onProfile={setProfile} go={setTab} /> : null}
        {tab === "home" && !["ambulance", "lab", "pharmacy"].includes(config.kind) ? <PartnerHomePanel profile={profile} config={config} onProfile={setProfile} go={setTab} /> : null}
        {tab === "requests" ? <PartnerRequestsPanel config={config} /> : null}
        {tab === "stock" ? <PartnerStockPanel /> : null}
        {tab === "services" ? <PartnerServicesPanel /> : null}
        {tab === "facility" ? <PartnerFacilityPanel /> : null}
      </View>
      <PortalTabBar tabs={config.tabs} tab={tab} onChange={setTab} />
    </View>
  );
}
