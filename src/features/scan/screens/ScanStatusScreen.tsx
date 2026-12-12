import { scanAlert, confirmScanAction } from "../services/scanFeedback";
import { useRef, useState } from "react";
import { StyleSheet, Text } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ListRow, Timeline, type Step } from "@/components/kit/Parts";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { getErrorMessage } from "@/services/api/apiError";
import { useScanCase, useScanCases } from "@/features/scan/hooks/scanHooks";
import { scanService } from "@/features/scan/services/scanService";
import { validateScanFile } from "@/features/scan/validation/scanValidation";
import { loadScanDemoPayment, scanDemoReceiptKey } from "@/features/scan/services/scanReceipt";
import { ScanReceiptCard } from "../components/ScanReceiptCard";
import { colors } from "@/theme/colors";

const when = (value: number) => new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export function ScanStatusScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const paramId: string | undefined = route.params?.caseId;
  const cases = useScanCases(!paramId);
  const id = paramId ?? cases.data?.find((item) => item.stage === "in_progress")?.id;
  const query = useScanCase(id);
  const scan = query.data;
  const { enabled, uid } = usePatientScope();
  const demoReceipt = useQuery({
    queryKey: scanDemoReceiptKey(uid, id ?? ""),
    queryFn: () => loadScanDemoPayment(uid, id!),
    enabled: enabled && !!scan && !scan.paymentReceipt && !scan.demoReceipt,
    staleTime: Infinity,
  });
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const uploadInFlight = useRef(false);

  const invalidate = () => qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] });
  const identity = useMutation({
    mutationFn: (action: "confirm" | "cancel") => scanService.resolveIdentity(id!, action),
    onSuccess: invalidate,
    onError: (error) => scanAlert("Could not update scan case", getErrorMessage(error)),
  });

  async function addFiles() {
    if (!enabled || !scan?.canAddFiles || uploadInFlight.current) return;
    uploadInFlight.current = true;
    setUploading(true);
    try {
      const selection = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: false, copyToCacheDirectory: true });
      if (selection.canceled) return;
      const errors: string[] = [];
      for (const [index, file] of selection.assets.entries()) {
        const error = validateScanFile(file, index, "scan_dicom");
        if (error) { errors.push(error); continue; }
        setProgress(`Uploading file ${index + 1} of ${selection.assets.length}`);
        await scanService.uploadFiles(scan.id, [{
          uri: file.uri, name: file.name, size: file.size ?? 0, mimeType: file.mimeType ?? "application/octet-stream",
          role: "scan_dicom", file: file.file,
        }], { channel: "phone_file", filmPhotoWarningAccepted: false });
      }
      if (errors.length) scanAlert("Some files were skipped", errors.slice(0, 3).join("\n"));
    } catch (failure) {
      scanAlert("Upload did not finish", getErrorMessage(failure));
    } finally {
      void invalidate();
      setUploading(false);
      setProgress("");
      uploadInFlight.current = false;
    }
  }

  const steps: Step[] = (scan?.steps ?? []).map((step) => ({ title: step.title, sub: step.sub, state: step.state }));
  const receiptDetails = scan ? {
    caseNo: scan.caseNo, patient: scan.member, scan: scan.title, tier: scan.tier === "urgent_1h" ? "Urgent" : "Normal",
  } : null;
  const savedDemoReceipt = scan?.demoReceipt ?? demoReceipt.data;
  return (
    <Screen>
      <PageHeader title="Scan case" />
      <DataState loading={!!id && query.isLoading || !paramId && cases.isLoading}
        error={query.isError || !paramId && cases.isError} onRetry={() => { if (id) void query.refetch(); else void cases.refetch(); }}
        empty={!id && !cases.isLoading} emptyMessage="No scan case is available. Start one from OejaScan.">
        {scan && (
          <>
            <CareFlowBanner title={scan.label} subtitle={`${scan.caseNo} · ${scan.member}`} icon="file-document-outline" />
            <Card style={styles.card}>
              <SectionLabel>Case details</SectionLabel>
              <Text style={styles.detail}>{scan.title} · {scan.tier === "urgent_1h" ? "Urgent" : "Normal"}</Text>
              {scan.createdAt !== null && <Text style={styles.detail}>Created {when(scan.createdAt)}</Text>}
              {scan.stage === "in_progress" && scan.dueAt !== null && <Text style={styles.detail}>Review target {when(scan.dueAt)}</Text>}
              {!!scan.paymentStatus && <Text style={styles.detail}>{scan.paymentStatus}</Text>}
              {!!scan.note && <Text style={styles.note}>{scan.note}</Text>}
              {scan.fileCount > 0 && <Text style={styles.detail}>{scan.fileCount} file{scan.fileCount === 1 ? "" : "s"} received</Text>}
            </Card>
            {receiptDetails && scan.paymentReceipt && <ScanReceiptCard details={receiptDetails} verified={scan.paymentReceipt} />}
            {receiptDetails && !scan.paymentReceipt && savedDemoReceipt && <ScanReceiptCard details={receiptDetails} demo={savedDemoReceipt} />}
            {!savedDemoReceipt && demoReceipt.isError && <Text style={styles.detail} accessibilityRole="alert">The saved payment receipt could not be loaded.</Text>}
            {scan.status === "mismatch_paused" && enabled && (
              <Card style={styles.card}>
                <SectionLabel>Patient action required</SectionLabel>
                <PrimaryButton label="Confirm patient identity" onPress={identity.isPending ? undefined : () => confirmScanAction("Confirm scan identity?", "Only confirm if the scan belongs to the patient in this case.",
                  "Confirm", () => identity.mutate("confirm"))} />
                <PrimaryButton label="Cancel case" variant="outline" onPress={identity.isPending ? undefined : () => confirmScanAction("Cancel this case?", "Use this if the scan belongs to someone else.",
                  "Cancel case", () => identity.mutate("cancel"), true)} />
              </Card>
            )}
            {scan.canAddFiles && enabled && <Card style={styles.card}>
              <SectionLabel>Additional scan images</SectionLabel>
              <Text style={styles.detail}>Choose a DICOM file or one ZIP archive containing the requested images. The backend will check the upload.</Text>
              <PrimaryButton label={progress || (uploading ? "Opening files…" : "Add requested scan files")} onPress={uploading ? undefined : addFiles} />
            </Card>}
            <Card style={styles.card}>
              <SectionLabel>Case timeline</SectionLabel>
              <Timeline steps={steps} />
              {scan.checkedAt !== null && <Text style={styles.detail}>Safety check {when(scan.checkedAt)}</Text>}
              {scan.assignedAt !== null && <Text style={styles.detail}>Assigned {when(scan.assignedAt)}</Text>}
            </Card>
            <Card>
              {scan.stage === "ready" && <ListRow first icon="file-document-outline" tone="green" title="View signed report"
                onPress={() => navigation.navigate("ScanReport", { caseId: scan.id })} />}
              <ListRow first={scan.stage !== "ready"} icon="message-alert-outline" tone="amber" title="Raise a concern"
                onPress={() => navigation.navigate("ScanComplaint", { caseId: scan.id })} />
            </Card>
          </>
        )}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, marginBottom: 12, gap: 9 },
  detail: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  note: { color: colors.text, backgroundColor: colors.primaryLight, padding: 10, borderRadius: 10, lineHeight: 20 },
});
