import React, { useRef, useState } from "react";
import { Alert, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { adminService } from "@/features/admin/services/adminService";
import { approvedUsersKey } from "@/features/admin/services/adminAccessService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { PortalHeader, PortalTabBar, formatDateTime, initialsOf, portalStyles, type AdminTab } from "@/features/admin/components/AdminPortalUi";
import { DecisionCard, DocumentItem, EmptyLine, InfoCard, InfoField, InfoGrid, NumberedItem, ReviewScreen, SubHeading, referenceOf } from "@/features/admin/components/AdminReviewUi";
import { doctorName } from "@/features/admin/screens/panels/AdminDoctorsPanel";
import { toApiError } from "@/services/api/apiError";

type Props = NativeStackScreenProps<AppStackParamList, "AdminDoctorDetail">;

/** Doctor registration review (Stitch "Doctor Verification Details"): personal, credentials, clinic, documents, decision. */
export function AdminDoctorDetailScreen({ navigation, route }: Props) {
  const initials = initialsOf(useAuthStore((state) => state.user?.name ?? "Admin"));
  const uid = useAuthStore((state) => state.user?.id);
  const qc = useQueryClient();
  const doctor = useAdminStore((state) => state.doctors.find((d) => d.id === route.params.id));
  const removeDoctor = useAdminStore((state) => state.removeDoctor);
  const [notes, setNotes] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const inFlight = useRef(false);

  const goBack = () => navigation.goBack();
  const goTab = (tab: AdminTab) => (tab === "doctors" ? goBack() : navigation.navigate("AdminHome", { tab }));

  if (!doctor) {
    return (
      <View style={portalStyles.screen}>
        <PortalHeader initials={initials} />
        <View style={{ flex: 1 }}>
          <StateMessage icon="check-circle-outline" title="Registration not found" body="It may already have been decided. Go back and refresh the list." actionLabel="Back to list" onAction={goBack} />
        </View>
        <PortalTabBar tab="doctors" onChange={goTab} />
      </View>
    );
  }

  const name = doctorName(doctor);

  async function decide(kind: "approve" | "reject") {
    if (!doctor || inFlight.current) return;
    if (kind === "reject" && !reason.trim()) {
      Alert.alert("Reason required", "Please enter a rejection reason.");
      return;
    }
    inFlight.current = true;
    setBusy(kind);
    try {
      if (kind === "approve") await adminService.approveDoctor(doctor.id, notes);
      else await adminService.rejectDoctor(doctor.id, reason);
      removeDoctor(doctor.id);
      void qc.invalidateQueries({ queryKey: approvedUsersKey(uid) });
      navigation.goBack();
      setTimeout(() => Alert.alert(kind === "approve" ? "Doctor approved" : "Registration rejected", `${name} was ${kind === "approve" ? "approved and can now sign in" : "rejected"}.`), 300);
    } catch (error) {
      Alert.alert(kind === "approve" ? "Approval failed" : "Rejection failed", toApiError(error).message);
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  const confirmReject = () =>
    Alert.alert("Reject registration?", "The doctor will be locked out and shown your reason.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reject", style: "destructive", onPress: () => void decide("reject") }
    ]);

  return (
    <ReviewScreen initials={initials} tab="doctors" title="Doctor Verification" accent="Details" icon="stethoscope" reference={referenceOf(doctor.id)} onBack={goBack} onTab={goTab}>
      <InfoCard icon="account-check-outline" title="Personal Information">
        <InfoGrid>
          <InfoField label="Full Name" value={name} wide strong />
          <InfoField label="Email Address" value={doctor.contact.email} />
          <InfoField label="Mobile" value={doctor.contact.phone} />
          <InfoField label="Registration Date" value={formatDateTime(doctor.registeredAt)} icon="calendar-outline" wide />
        </InfoGrid>
      </InfoCard>

      <InfoCard icon="stethoscope" title="Professional Credentials" tone="teal">
        <InfoGrid>
          <InfoField label="Specialization" value={doctor.specialization} strong />
          <InfoField label="Medical Reg #" value={doctor.registrationNumber} accent />
          <InfoField label="Experience" value={doctor.experienceYears === undefined ? undefined : `${doctor.experienceYears} ${doctor.experienceYears === 1 ? "year" : "years"} practice`} />
          <InfoField label="Consultation Fee" value={doctor.consultationFee === undefined ? undefined : `₹ ${doctor.consultationFee.toLocaleString("en-IN")} / session`} pill />
        </InfoGrid>
        <SubHeading>Academic Qualifications</SubHeading>
        {doctor.qualifications.length === 0 ? <EmptyLine text="No qualifications provided" /> : doctor.qualifications.map((q, i) => (
          <NumberedItem key={i} n={i + 1} title={q.degree || "Degree not named"} detail={[q.institution, q.yearCompleted].filter(Boolean).join(" • ")} />
        ))}
      </InfoCard>

      <InfoCard icon="office-building-outline" title="Practice & Clinic Affiliation">
        <InfoGrid>
          <InfoField label="Clinic / Hospital" value={doctor.clinicName} wide strong />
          <InfoField label="Address" value={doctor.clinicAddress} wide />
        </InfoGrid>
      </InfoCard>

      <InfoCard icon="file-document-outline" title="Submitted Verification Documents">
        {doctor.documents.length === 0 ? <EmptyLine text="No documents provided" /> : doctor.documents.map((doc) => <DocumentItem key={doc.label} doc={doc} />)}
      </InfoCard>

      <DecisionCard
        approveLabel="Approve Doctor"
        rejectLabel="Reject Application"
        busy={busy}
        notes={{ value: notes, onChange: setNotes, placeholder: "Notes for the team (optional)" }}
        reason={{ value: reason, onChange: setReason, placeholder: "Reason for rejection, e.g. expired registration or unreadable certificate" }}
        onApprove={() => void decide("approve")}
        onReject={confirmReject}
      />
    </ReviewScreen>
  );
}
