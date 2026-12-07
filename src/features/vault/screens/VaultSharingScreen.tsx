import { useState } from "react";
import { Alert, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Chip } from "@/components/kit/Parts";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useVaultRecords } from "@/features/vault/hooks/vaultHooks";
import { api } from "@/services/api/apiClient";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

interface Link { _id: string; label: string; status: string; opens: number; maxOpens: number; expiresAt: string; recordCount: number }
interface Audit { _id: string; action: string; actorName: string; record?: { title: string }; createdAt: string }

export function VaultSharingScreen() {
  const open = useOpenRoute();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const vault = useVaultRecords();
  const key = ["patient", uid, "vault", "sharing"] as const;
  const links = useQuery({ queryKey: key, queryFn: () => api.get<{ links: Link[] }>("/vault/share-links"), enabled });
  const audit = useQuery({ queryKey: ["patient", uid, "vault", "audit"], queryFn: () => api.get<{ logs: Audit[] }>("/vault/audit-logs"), enabled });
  const [recordIds, setRecordIds] = useState<string[]>([]);
  const [expiresInHours, setExpiry] = useState(24);
  const [maxOpens, setMaxOpens] = useState("5");
  const [label, setLabel] = useState("");
  const [phone, setPhone] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const create = useMutation({
    mutationFn: () => api.post<{ shareUrl: string }>("/vault/share-links", {
      recordIds, expiresInHours, maxOpens: Number(maxOpens), label: label.trim(), allowedPhone: phone.trim(), allowDownload: true,
    }),
    onSuccess: ({ shareUrl: url }) => {
      setShareUrl(url);
      setRecordIds([]);
      return qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] });
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => api.delete(`/vault/share-links/${encodeURIComponent(id)}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] }),
    onError: (error) => Alert.alert("Could not revoke link", getErrorMessage(error)),
  });
  async function shareLink() {
    try { await Share.share({ message: shareUrl }); }
    catch { Alert.alert("Could not share link", "You can select and copy the link shown."); }
  }

  return (
    <Screen>
      <PageHeader title="Vault Sharing" />
      <PrimaryButton label="Family permissions" variant="outline" onPress={() => open("Family")} />
      <SectionLabel>Create an OTP-protected link</SectionLabel>
      <DataState loading={vault.isLoading} error={vault.isError} empty={!vault.data?.length} emptyMessage="There are no owned records to share." onRetry={() => vault.refetch()}>
        <Card style={styles.card}>
          <View style={styles.row}>{vault.data?.map((record) => (
            <Chip key={record.id} label={record.title} selected={recordIds.includes(record.id)} onPress={() => setRecordIds((ids) => ids.includes(record.id) ? ids.filter((id) => id !== record.id) : [...ids, record.id])} />
          ))}</View>
          <Text style={styles.text}>Link expires after</Text>
          <View style={styles.row}>{[24, 168, 720].map((hours) => <Chip key={hours} label={hours === 24 ? "24 hours" : `${hours / 24} days`} selected={expiresInHours === hours} onPress={() => setExpiry(hours)} />)}</View>
          <Text style={styles.text}>Maximum opens (1–20)</Text>
          <TextInput value={maxOpens} onChangeText={(value) => setMaxOpens(value.replace(/\D/g, ""))} keyboardType="number-pad" maxLength={2} accessibilityLabel="Maximum opens" style={styles.input} />
          <TextInput value={label} onChangeText={setLabel} maxLength={120} accessibilityLabel="Link label" placeholder="Label (optional)" placeholderTextColor={colors.placeholder} style={styles.input} />
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" accessibilityLabel="Recipient phone" placeholder="Limit to recipient phone (optional)" placeholderTextColor={colors.placeholder} style={styles.input} />
          <PrimaryButton label={create.isPending ? "Creating link…" : "Create share link"}
            onPress={create.isPending || !recordIds.length || recordIds.length > 20 || Number(maxOpens) < 1 || Number(maxOpens) > 20 ? undefined : () => create.mutate()} />
          {create.isError && <Text style={styles.error} accessibilityRole="alert">{getErrorMessage(create.error)}</Text>}
          {shareUrl ? <><Text selectable style={styles.text}>{shareUrl}</Text><PrimaryButton label="Share link" variant="outline" onPress={shareLink} /></> : null}
        </Card>
      </DataState>
      <SectionLabel>Share links</SectionLabel>
      <DataState loading={links.isLoading} error={links.isError} empty={!links.data?.links.length} emptyMessage="No share links." onRetry={() => links.refetch()}>
        {links.data?.links.map((link) => (
          <Card key={link._id} style={styles.card}>
            <Text style={styles.title}>{link.label || "Shared records"} · {link.status}</Text>
            <Text style={styles.text}>{link.recordCount} records · {link.opens}/{link.maxOpens} opens · Expires {new Date(link.expiresAt).toLocaleDateString("en-IN")}</Text>
            {link.status === "active" && <PrimaryButton label="Revoke link" variant="outline" onPress={revoke.isPending ? undefined : () => Alert.alert(
              "Revoke link?", "Recipients will lose access through this link.",
              [{ text: "Keep link", style: "cancel" }, { text: "Revoke", style: "destructive", onPress: () => { setShareUrl(""); revoke.mutate(link._id); } }]
            )} />}
          </Card>
        ))}
      </DataState>
      <SectionLabel>Activity</SectionLabel>
      <DataState loading={audit.isLoading} error={audit.isError} empty={!audit.data?.logs.length} emptyMessage="No activity recorded." onRetry={() => audit.refetch()}>
        {audit.data?.logs.map((item) => (
          <Card key={item._id} style={styles.card}>
            <Text style={styles.title}>{item.action.replace(/_/g, " ").toLowerCase()}</Text>
            <Text style={styles.text}>{[item.actorName, item.record?.title, new Date(item.createdAt).toLocaleString("en-IN")].filter(Boolean).join(" · ")}</Text>
          </Card>
        ))}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 8, marginBottom: 10 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  title: { color: colors.text, fontWeight: "800" }, text: { color: colors.textMuted, fontSize: 14 }, error: { color: colors.danger },
  input: { borderColor: colors.border, borderWidth: 1, backgroundColor: colors.inputBg, borderRadius: 12, padding: 10, color: colors.text },
});
