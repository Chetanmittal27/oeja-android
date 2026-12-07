import { Alert, Linking, Platform, StyleSheet, Text, View } from "react-native";
import { File } from "expo-file-system";
import * as Print from "expo-print";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useFullProfile } from "@/features/profile/hooks/profileHooks";
import { PatientDocumentUpload } from "@/features/care/components/PatientDocumentUpload";
import { vaultService } from "@/features/vault/services/vaultService";
import { appendDocument } from "@/services/api/appendDocument";
import { ApiError, getErrorMessage } from "@/services/api/apiError";
import { api } from "@/services/api/apiClient";
import { savePatientFile } from "@/services/api/savePatientDownload";
import { colors } from "@/theme/colors";

type Doctor = { user?: { firstName?: string; lastName?: string } };
interface RecordRow {
  _id: string;
  title?: string;
  diagnosis?: string;
  condition?: string;
  recordType?: string;
  doctor?: Doctor;
  medications?: { name: string; dosage: string; frequency: string; duration: string }[];
  notes?: string;
  doctorNotes?: string;
  fileKey?: string;
  fileUrl?: string;
  createdAt?: string;
}
interface AccessRequest { _id: string; doctor?: Doctor; status: string }

const clinicianName = (doctor?: Doctor) => [doctor?.user?.firstName, doctor?.user?.lastName].filter(Boolean).join(" ");
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c] ?? c);

async function savePrescriptionPdf(record: RecordRow, patientName: string) {
  const paragraphs = [patientName, clinicianName(record.doctor), record.createdAt ? new Date(record.createdAt).toLocaleDateString("en-IN") : "",
    record.diagnosis || record.condition || "", record.notes || record.doctorNotes || ""]
    .filter(Boolean).map((value) => `<p>${escapeHtml(value)}</p>`).join("");
  const medicines = (record.medications ?? []).map((medicine) =>
    `<li>${escapeHtml([medicine.name, medicine.dosage, medicine.frequency, medicine.duration].filter(Boolean).join(" · "))}</li>`
  ).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>body{font:16px sans-serif;color:#111;padding:24px}p,li{white-space:pre-wrap}</style></head><body><h1>Prescription record</h1>${paragraphs}${medicines ? `<h2>Medicines</h2><ul>${medicines}</ul>` : ""}</body></html>`;
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const name = record._id.replace(/[^a-z0-9-]/gi, "");
  const saved = await savePatientFile(`Oeja-prescription-${name}.pdf`, "application/pdf", async () => {
    const printed = await Print.printToFileAsync({ html });
    const file = new File(printed.uri);
    try { return await file.bytes(); }
    finally { file.delete(); }
  });
  if (saved) Alert.alert("Prescription PDF saved");
}

export function PatientMedicalRecordsScreen() {
  const open = useOpenRoute();
  const profile = useFullProfile();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const patientId = profile.data?.id;
  const records = useQuery({
    queryKey: ["patient", uid, "medical-records", patientId],
    queryFn: ({ signal }) => api.get<RecordRow[]>(`/medical-records/patient/${encodeURIComponent(patientId!)}`, { signal }),
    enabled: enabled && !!patientId,
  });
  const accessKey = ["patient", uid, "medical-records-access"] as const;
  const access = useQuery({
    queryKey: accessKey,
    queryFn: ({ signal }) => api.get<AccessRequest[]>("/medical-records/access-requests", { signal }),
    enabled,
  });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "Approved" | "Rejected" }) => api.put(`/medical-records/respond-access/${encodeURIComponent(id)}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: accessKey }),
  });
  const openRecord = useMutation({
    mutationFn: async (row: RecordRow) => {
      if (!row.fileKey && !row.fileUrl && row.recordType === "Prescription") {
        await savePrescriptionPdf(row, profile.data?.name ?? "");
        return;
      }
      const url = row.fileKey ? await vaultService.fileUrl(row._id) : row.fileUrl;
      if (!url || !/^https:\/\//i.test(url)) throw new Error("No secure link");
      await Linking.openURL(url);
    },
  });

  return (
    <Screen>
      <PageHeader title="Medical Records" />
      <PatientDocumentUpload label="Upload record" description="Upload a PDF or JPEG. PNG uploads are unavailable here." types={["application/pdf", "image/jpeg"]}
        submit={async (file) => {
          if (!/\.(pdf|jpe?g)$/i.test(file.name)) throw new ApiError("validation", "Choose a PDF or JPEG.");
          const data = new FormData();
          await appendDocument(data, "file", file);
          await api.upload("/medical-records/upload", data);
          await qc.invalidateQueries({ queryKey: ["patient", uid, "medical-records"] });
        }} />
      <SectionLabel>Doctor access requests</SectionLabel>
      <PrimaryButton label="Vault Access" variant="outline" onPress={() => open("VaultAccess")} style={{ marginBottom: 10 }} />
      <DataState loading={access.isLoading} error={access.isError} empty={!access.data?.length} emptyMessage="No access requests." onRetry={() => access.refetch()}>
        {access.data?.map((request) => (
          <Card key={request._id} style={styles.card}>
            <Text style={styles.title}>{clinicianName(request.doctor) || "Doctor"}</Text>
            <Text style={styles.text}>{request.status}</Text>
            {request.status === "Pending" && (
              <View style={styles.buttons}>
                <PrimaryButton label="Approve" onPress={respond.isPending ? undefined : () => respond.mutate({ id: request._id, status: "Approved" })} />
                <PrimaryButton label="Reject" variant="outline" onPress={respond.isPending ? undefined : () => respond.mutate({ id: request._id, status: "Rejected" })} />
              </View>
            )}
          </Card>
        ))}
        {respond.isError && <Text style={styles.error} accessibilityRole="alert">{getErrorMessage(respond.error)}</Text>}
      </DataState>

      <SectionLabel>Prescriptions and records</SectionLabel>
      <DataState loading={profile.isLoading || records.isLoading} error={profile.isError || records.isError || (profile.isSuccess && !patientId)} empty={!records.data?.length} emptyMessage="No medical records." onRetry={() => patientId ? records.refetch() : profile.refetch()}>
        {records.data?.map((record) => (
          <Card key={record._id} style={styles.card}>
            <Text style={styles.title}>{record.title || record.diagnosis || record.condition || record.recordType || "Medical record"}</Text>
            {record.createdAt ? <Text style={styles.text}>{new Date(record.createdAt).toLocaleDateString("en-IN")}</Text> : null}
            {clinicianName(record.doctor) ? <Text style={styles.text}>Dr {clinicianName(record.doctor)}</Text> : null}
            {record.medications?.map((medication, index) => (
              <Text key={index} style={styles.text}>{[medication.name, medication.dosage, medication.frequency, medication.duration].filter(Boolean).join(" · ")}</Text>
            ))}
            {record.notes || record.doctorNotes ? <Text style={styles.text}>{record.notes || record.doctorNotes}</Text> : null}
            {record.fileKey || /^https:\/\//i.test(record.fileUrl ?? "") ? (
              <PrimaryButton label="Open document" icon="file-document-outline" variant="outline" onPress={openRecord.isPending ? undefined : () => openRecord.mutate(record)} />
            ) : record.recordType === "Prescription" && !record.fileUrl ? <PrimaryButton label="Download prescription PDF" icon="download-outline" variant="outline" onPress={openRecord.isPending ? undefined : () => openRecord.mutate(record)} /> : null}
            {openRecord.isError && openRecord.variables?._id === record._id && <Text style={styles.error} accessibilityRole="alert">Could not open the document.</Text>}
          </Card>
        ))}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, marginBottom: 10, gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  text: { color: colors.textMuted, fontSize: 14 },
  buttons: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  error: { color: colors.danger },
});
