import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, SectionLabel } from "@/components/ui";
import { PatientDocumentUpload } from "@/features/care/components/PatientDocumentUpload";
import { ChatAttachment } from "@/features/rekha/components/visit/ChatAttachment";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, Check, KeyValue, Notice } from "@/features/rekha/components/visit/VisitParts";
import { formatDate, formatDateTime, formatMinutes, formatSlot, label, visitError } from "@/features/rekha/components/visit/visitFormat";
import { useSyncToVault, useUploadVisitPhoto, useVisitChat } from "@/features/rekha/hooks/rekhaVisitHooks";
import { ENDED_VISIT_STATUSES, type VisitBooking } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

const MB = 1024 * 1024;
const REPORT_TYPES = ["report", "slip", "receipt"];

export function RekhaReportsScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaReports">>();
  return (
    <VisitFrame title="Visit reports" bookingId={params?.bookingId}>
      {(booking) => <Body booking={booking} />}
    </VisitFrame>
  );
}

function Body({ booking }: { booking: VisitBooking }) {
  const ended = ENDED_VISIT_STATUSES.includes(booking.visitStatus);
  const chat = useVisitChat(booking.id);
  const photo = useUploadVisitPhoto(booking.id);
  const sync = useSyncToVault(booking.id);
  const [consent, setConsent] = useState(false);
  const files = (chat.data ?? []).filter((m) => REPORT_TYPES.includes(m.messageType) && m.attachmentUrl);
  const saved = booking.abhaSync.synced;

  return (
    <>
      <SectionLabel>Visit summary</SectionLabel>
      <Card style={styles.card}>
        <KeyValue k="Hospital" v={booking.hospitalName || "—"} />
        {booking.department ? <KeyValue k="Department" v={booking.department} /> : null}
        <KeyValue k="Date" v={[formatDate(booking.date), formatSlot(booking.slotStart)].filter(Boolean).join(", ")} />
        {booking.helperFirstName ? <KeyValue k="Worker" v={booking.helperFirstName} /> : null}
        <KeyValue k="Visit status" v={label(booking.visitStatus || "unassigned")} last={!booking.finalBill} />
        {booking.finalBill ? <KeyValue k="Time with the worker" v={formatMinutes(booking.finalBill.actualMinutes)} last /> : null}
      </Card>

      {!ended ? (
        <Notice tone="warn">Reports and photos can be saved after the visit ends. This visit is still in progress or has not started.</Notice>
      ) : (
        <>
          <SectionLabel>Attachments from the visit</SectionLabel>
          <DataState loading={chat.isLoading} error={chat.isError && !chat.data} empty={files.length === 0} emptyMessage="The worker has not shared any reports, slips or receipts in the chat." onRetry={() => void chat.refetch()}>
            {files.map((m) => (
              <Card key={m.id} style={styles.file}>
                <Text style={styles.fileTitle}>{label(m.messageType)}{m.createdAt ? ` · ${formatDateTime(m.createdAt)}` : ""}</Text>
                {m.text ? <Text style={styles.fileText}>{m.text}</Text> : null}
                <ChatAttachment url={m.attachmentUrl} name={m.attachmentName} mime={m.attachmentMimeType} />
                {m.savedToVault ? <Text style={styles.saved}>Saved to your records</Text> : null}
              </Card>
            ))}
          </DataState>

          <SectionLabel>Add a visit photo</SectionLabel>
          <PatientDocumentUpload
            label="Save photo to Health Vault"
            description="JPEG or PNG up to 15 MB. The photo is saved privately to your Oeja Health Vault and is not shared on ABHA."
            types={["image/jpeg", "image/png"]}
            maxBytes={15 * MB}
            submit={(file) => photo.mutateAsync({ uri: file.uri, name: file.name, mimeType: file.mimeType })}
          />

          <SectionLabel>Save reports to Health Vault</SectionLabel>
          {saved ? (
            <Notice tone="success" title="Already saved">
              {booking.abhaSync.recordCount} record{booking.abhaSync.recordCount === 1 ? "" : "s"} from this visit {booking.abhaSync.recordCount === 1 ? "was" : "were"} saved{booking.abhaSync.syncedAt ? ` on ${formatDateTime(booking.abhaSync.syncedAt)}` : ""}. Saving again is turned off to avoid duplicates.
            </Notice>
          ) : (
            <Card style={styles.consent}>
              <Text style={styles.fileText}>
                This copies the report, slip and receipt attachments above into your Oeja records for this visit. If there are none, a short visit note is saved instead. Oeja does not send anything to ABHA from here.
              </Text>
              <Check checked={consent} onChange={setConsent}>I agree to save this visit's reports to my Oeja Health Vault.</Check>
              {sync.isError ? <Notice tone="danger">{visitError(sync.error, "The reports could not be saved. Please try again.")}</Notice> : null}
              <ActionButton label="Save to Health Vault" icon="shield-check-outline" busy={sync.isPending} disabled={!consent} onPress={() => sync.mutate()} />
            </Card>
          )}
          {sync.data ? (
            <Notice tone="success">
              Saved {sync.data.recordsSaved} record{sync.data.recordsSaved === 1 ? "" : "s"} for this visit. Nothing was sent to ABHA. If a record does not appear in your Vault, contact Oeja support.
            </Notice>
          ) : null}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: 16 },
  file: { padding: 14, marginBottom: 10 },
  fileTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  fileText: { fontSize: 14.5, color: colors.textMuted, lineHeight: 21, marginTop: 4 },
  saved: { fontSize: 13, fontWeight: "700", color: colors.success, marginTop: 8 },
  consent: { padding: 14, gap: 8 }
});
