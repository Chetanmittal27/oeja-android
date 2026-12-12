import React, { useRef, useState } from "react";
import { Alert, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { adminService } from "@/features/admin/services/adminService";
import { approvedUsersKey } from "@/features/admin/services/adminAccessService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { PortalHeader, PortalTabBar, formatDateTime, initialsOf, portalStyles, type AdminTab } from "@/features/admin/components/AdminPortalUi";
import { DecisionCard, DocumentItem, EmptyLine, InfoCard, InfoField, InfoGrid, NoteRow, ReviewScreen, referenceOf } from "@/features/admin/components/AdminReviewUi";
import { partnerIcon } from "@/features/admin/screens/panels/AdminPartnersPanel";
import { useQueryClient } from "@tanstack/react-query";
import { partnerDirectoryKey } from "@/features/admin/services/adminPartnerService";
import { toApiError } from "@/services/api/apiError";

type Props = NativeStackScreenProps<AppStackParamList, "AdminPartnerDetail">;

/** Partner application review in the same layout as the doctor review: organization, contact, location, documents, decision. */
export function AdminPartnerDetailScreen({ navigation, route }: Props) {
  const initials = initialsOf(useAuthStore((state) => state.user?.name ?? "Admin"));
  const uid = useAuthStore((state) => state.user?.id);
  const qc = useQueryClient();
  const partner = useAdminStore((state) => state.partners.find((p) => p.id === route.params.id));
  const removePartner = useAdminStore((state) => state.removePartner);
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const inFlight = useRef(false);

  const goBack = () => navigation.goBack();
  const goTab = (tab: AdminTab) => (tab === "partners" ? goBack() : navigation.navigate("AdminHome", { tab }));

  if (!partner) {
    return (
      <View style={portalStyles.screen}>
        <PortalHeader initials={initials} />
        <View style={{ flex: 1 }}>
          <StateMessage icon="check-circle-outline" title="Application not found" body="It may already have been decided. Go back and refresh the list." actionLabel="Back to list" onAction={goBack} />
        </View>
        <PortalTabBar tab="partners" onChange={goTab} />
      </View>
    );
  }

  async function decide(kind: "approve" | "reject") {
    if (!partner || inFlight.current) return;
    inFlight.current = true;
    setBusy(kind);
    try {
      if (kind === "approve") await adminService.approvePartner(partner.id);
      else await adminService.rejectPartner(partner.id);
      removePartner(partner.id);
      void qc.invalidateQueries({ queryKey: partnerDirectoryKey(uid) });
      void qc.invalidateQueries({ queryKey: approvedUsersKey(uid) });
      navigation.goBack();
      setTimeout(() => Alert.alert(kind === "approve" ? "Partner approved" : "Application rejected", `${partner.orgName || "The partner"} was ${kind === "approve" ? "approved and can now sign in" : "rejected"}.`), 300);
    } catch (error) {
      Alert.alert(kind === "approve" ? "Approval failed" : "Rejection failed", toApiError(error).message);
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  const confirmReject = () =>
    Alert.alert("Reject application?", "Are you sure you want to reject this partner application? They will be locked out.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reject", style: "destructive", onPress: () => void decide("reject") }
    ]);

  const { contact, address } = partner;
  return (
    <ReviewScreen initials={initials} tab="partners" title="Partner Verification" accent="Details" icon={partnerIcon(partner.partnerType)} reference={referenceOf(partner.id)} onBack={goBack} onTab={goTab}>
      <InfoCard icon="office-building-outline" title="Organization Details">
        <InfoGrid>
          <InfoField label="Entity Name" value={partner.orgName} wide strong />
          <InfoField label="Partner Type" value={partner.partnerType} />
          <InfoField label="Licence / Reg No." value={partner.licenseNumber} accent />
          <InfoField label="Year Established" value={partner.establishmentYear} />
          <InfoField label="Applied On" value={formatDateTime(partner.registeredAt)} icon="calendar-outline" />
          <InfoField label="Official Email" value={partner.officialEmail} />
          <InfoField label="Official Phone" value={partner.officialPhone} />
          {partner.description ? <InfoField label="Description" value={partner.description} wide /> : null}
        </InfoGrid>
      </InfoCard>

      <InfoCard icon="account-check-outline" title="Primary Contact Person" tone="teal">
        <InfoGrid>
          <InfoField label="Full Name" value={`${contact.firstName} ${contact.lastName}`.trim()} wide strong />
          <InfoField label="Designation" value={partner.contactRole || "Owner/Manager"} />
          <InfoField label="Phone" value={contact.phone} />
          <InfoField label="Login Email" value={contact.email} wide />
        </InfoGrid>
      </InfoCard>

      <InfoCard icon="map-marker-outline" title="Location">
        <InfoGrid>
          <InfoField label="Address" value={address.street} wide />
          <InfoField label="City / State / PIN" value={[address.city, address.state, address.zipCode].filter(Boolean).join(", ")} wide />
        </InfoGrid>
        {address.landmark ? <View style={{ marginTop: 10 }}><NoteRow icon="map-marker-outline" label="Landmark" text={address.landmark} /></View> : null}
      </InfoCard>

      <InfoCard icon="file-document-outline" title="Submitted Documents">
        {partner.documents.length === 0 ? <EmptyLine text="No documents provided" /> : partner.documents.map((doc) => <DocumentItem key={doc.label} doc={doc} />)}
        {partner.drugLicenseNumber ? <InfoGrid><InfoField label="Drug Licence Number" value={partner.drugLicenseNumber} wide accent /></InfoGrid> : null}
      </InfoCard>

      <DecisionCard approveLabel="Approve Partner" rejectLabel="Reject Application" busy={busy} onApprove={() => void decide("approve")} onReject={confirmReject} />
    </ReviewScreen>
  );
}
