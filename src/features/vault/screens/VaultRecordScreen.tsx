import React, { useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useVaultRecords } from "@/features/vault/hooks/vaultHooks";
import { vaultService } from "@/features/vault/services/vaultService";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { getErrorMessage } from "@/services/api/apiError";

const fmtDate = (t: number | null) => (t === null ? "" : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }));
const fmtSize = (n: number | null) => (n === null ? "" : n >= 1_048_576 ? `${(n / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function VaultRecordScreen() {
  const params = (useRoute().params ?? {}) as { id?: string; patientId?: string };
  const records = useVaultRecords(params.patientId);
  const record = params.id ? records.data?.find((r) => r.id === params.id) : undefined;
  const [opening, setOpening] = useState(false);
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  const navigation = useNavigation();
  const change = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "delete" | "ocr" }) => action === "delete" ? vaultService.deleteRecord(id) : vaultService.requestOcr(id),
    onSuccess: async (_, { action }) => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] }), qc.invalidateQueries({ queryKey: ["patient", uid, "records"] })]);
      if (action === "delete") navigation.goBack();
    },
    onError: (error) => Alert.alert("Could not update record", getErrorMessage(error)),
  });

  const openFile = async () => {
    if (!record || opening) return;
    setOpening(true);
    try {
      const url = await vaultService.fileUrl(record.id, params.patientId);
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open", "We could not open this file. Please try again.");
    } finally {
      setOpening(false);
    }
  };

  const details = record
    ? ([
        ["Type", record.type === "Other" ? "" : record.type],
        ["Source", record.source],
        ["Added", fmtDate(record.createdAt)],
        ["File", [record.mimeType, fmtSize(record.fileSize)].filter(Boolean).join(" · ")],
        ["In ABHA", record.abhaStatus === "registered" || record.abhaStatus === "shared" || record.abhaStatus === "fetched" ? "Linked" : ""]
      ] as [string, string][]).filter(([, v]) => v)
    : [];

  return (
    <Screen
      footer={
        record ? (
          <PrimaryButton icon="open-in-new" label={opening ? "Opening..." : "View or download file"} height={54} onPress={openFile} />
        ) : undefined
      }
    >
      <PageHeader title={record?.title ?? "Health record"} subtitle={record ? fmtDate(record.createdAt) : undefined} />

      <DataState
        loading={records.isLoading}
        error={records.isError}
        onRetry={() => records.refetch()}
        empty={!record}
        emptyMessage="This record is not available."
      >
        {record ? (
          <>
            <Card style={styles.preview}>
              <MaterialCommunityIcons name="file-document-outline" size={36} color={colors.muted} />
              <Text style={styles.fileName}>{record.mimeType || "Document"}{record.fileSize !== null ? ` · ${fmtSize(record.fileSize)}` : ""}</Text>
            </Card>

            {record.notes ? (
              <>
                <SectionLabel>Notes</SectionLabel>
                <Card style={{ padding: 16 }}><Text style={styles.notes}>{record.notes}</Text></Card>
              </>
            ) : null}

            {record.values.length > 0 ? (
              <>
                <SectionLabel>Key values</SectionLabel>
                <Card style={{ paddingHorizontal: 16 }}>
                  {record.values.map((v, i) => (
                    <View key={`${v.name}-${i}`} style={[styles.kv, i > 0 && styles.kvDivider]}>
                      <Text style={styles.kvName}>{v.name}</Text>
                      <Text style={styles.kvVal}>{v.value}</Text>
                    </View>
                  ))}
                </Card>
                <Text style={styles.caption}>Values read from the document. Always check with the original report.</Text>
              </>
            ) : null}

            <SectionLabel style={{ marginTop: 14 }}>Details</SectionLabel>
            <Card style={{ paddingHorizontal: 16 }}>
              {details.map(([k, v], i) => (
                <View key={k} style={[styles.kv, i > 0 && styles.kvDivider]}>
                  <Text style={styles.detailKey}>{k}</Text>
                  <Text style={[styles.detailVal, k === "In ABHA" && { color: colors.success }]}>{v}</Text>
                </View>
              ))}
            </Card>
            {!params.patientId && record.type === "Lab" && <PrimaryButton label={change.isPending ? "Updating…" : "Run lab extraction"} variant="outline" onPress={change.isPending ? undefined : () => change.mutate({ id: record.id, action: "ocr" })} style={{ marginTop: 14 }} />}
            {!params.patientId && <PrimaryButton label="Delete record" variant="outline" style={{ marginTop: 14 }} onPress={change.isPending ? undefined : () => {
              Alert.alert("Permanently delete this record?", record.title, [
                { text: "Keep record", style: "cancel" },
                { text: "Delete", style: "destructive", onPress: () => change.mutate({ id: record.id, action: "delete" }) },
              ]);
            }} />}
          </>
        ) : null}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { height: 140, alignItems: "center", justifyContent: "center", gap: 8 },
  fileName: { fontSize: 14, color: colors.muted },
  notes: { fontSize: 15, lineHeight: 22, color: colors.text },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, gap: 12 },
  kvDivider: { borderTopWidth: 1, borderTopColor: colors.line, borderStyle: "dashed" },
  kvName: { fontSize: 15.5, color: colors.slate, flexShrink: 1 },
  kvVal: { fontSize: 15.5, fontWeight: "800", color: colors.text, flexShrink: 1, textAlign: "right" },
  caption: { fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 10 },
  detailKey: { fontSize: 15.5, color: colors.slate },
  detailVal: { fontSize: 15.5, fontWeight: "800", color: colors.text, flexShrink: 1, textAlign: "right" }
});
