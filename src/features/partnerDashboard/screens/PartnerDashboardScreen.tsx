import React, { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { HeaderIconButton, PortalHeader, PortalTabBar, initialsOf, portalStyles } from "@/components/portal/PortalUi";
import { PORTALS, portalKindOf, type PartnerTab, type RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";
import { partnerService, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { withScreenProtection } from "@/security/ScreenProtection";
import { toApiError } from "@/services/api/apiError";
import { usePartnerOperations } from "../hooks/usePartnerOperations";
import { labService } from "../services/labService";
import { pharmacyService } from "../services/pharmacyService";
import { PartnerHomePanel } from "./PartnerHomePanel";
import { AmbulanceHomePanel } from "./AmbulanceHomePanel";
import { LabHomePanel } from "./LabHomePanel";
import { LabBookingsPanel } from "./LabBookingsPanel";
import { PharmacyHomePanel } from "./PharmacyHomePanel";
import { PharmacyOrdersPanel } from "./PharmacyOrdersPanel";
import { PartnerRequestsPanel } from "./PartnerRequestsPanel";
import { PartnerStockPanel } from "./PartnerStockPanel";
import { PartnerServicesPanel } from "./PartnerServicesPanel";
import { PartnerFacilityPanel } from "./PartnerFacilityPanel";
import { colors } from "@/theme/colors";

export type { PartnerTab };

const PharmacyTabs = withScreenProtection(function PharmacyTabs({ profile, tab, onProfile, go }: {
  profile: PartnerProfile; tab: PartnerTab; onProfile: (profile: PartnerProfile) => void; go: (tab: PartnerTab) => void;
}) {
  const verified = profile.verification === "Verified";
  const { query, saving, run } = usePartnerOperations("pharmacy", pharmacyService.operations, verified);
  if (!verified) return <StateMessage icon="shield-outline" title="Pharmacy verification required"
    body="Orders and stock become available once your pharmacy is verified." />;
  if (query.isError) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load pharmacy operations"
    body={toApiError(query.error).message} actionLabel="Try again" onAction={() => void query.refetch()} />;
  if (!query.data) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.adminBlue} />;

  const update = (id: string, status: Exclude<RequestStatus, "new">) =>
    void run(() => pharmacyService.setOrderStatus(id, status));
  const config = PORTALS.pharmacy;
  if (tab === "stock") return <PartnerStockPanel stock={query.data.stock} saving={saving} run={run} />;
  if (tab === "requests") return <PharmacyOrdersPanel data={query.data} config={config}
    allowDelivery={query.data.homeDeliveryAvailable} saving={saving} run={run} update={update} goToStock={() => go("stock")} />;
  return <PharmacyHomePanel profile={profile} config={config} onProfile={onProfile} go={go}
    data={query.data} saving={saving} run={run} update={update} />;
});

const LabTabs = withScreenProtection(function LabTabs({ profile, tab, go }: {
  profile: PartnerProfile; tab: PartnerTab; go: (tab: PartnerTab) => void;
}) {
  const verified = profile.verification === "Verified";
  const { query, saving, run } = usePartnerOperations("lab", labService.operations, verified);
  if (!verified) return <StateMessage icon="shield-outline" title="Lab verification required"
    body="Bookings and reports become available once your lab is verified." />;
  if (query.isError) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load lab operations"
    body={toApiError(query.error).message} actionLabel="Try again" onAction={() => void query.refetch()} />;
  if (!query.data) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.adminBlue} />;

  const config = PORTALS.lab;
  if (tab === "requests") return <LabBookingsPanel data={query.data} config={config} saving={saving} run={run}
    goToTests={() => go("services")} />;
  return <LabHomePanel profile={profile} config={config} go={go} data={query.data} saving={saving} run={run} />;
});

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
        {config.kind === "lab" && (tab === "home" || tab === "requests")
          ? <LabTabs profile={profile} tab={tab} go={setTab} /> : null}
        {config.kind === "pharmacy" && (tab === "home" || tab === "requests" || tab === "stock")
          ? <PharmacyTabs profile={profile} tab={tab} onProfile={setProfile} go={setTab} /> : null}
        {tab === "home" && !["ambulance", "lab", "pharmacy"].includes(config.kind) ? <PartnerHomePanel profile={profile} config={config} onProfile={setProfile} go={setTab} /> : null}
        {tab === "requests" && config.kind !== "pharmacy" && config.kind !== "lab" ? <PartnerRequestsPanel config={config} /> : null}
        {tab === "services" ? <PartnerServicesPanel onProfile={setProfile} /> : null}
        {tab === "facility" ? <PartnerFacilityPanel onProfile={setProfile} /> : null}
      </View>
      <PortalTabBar tabs={config.tabs} tab={tab} onChange={setTab} />
    </View>
  );
}
