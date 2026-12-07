import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Chevron, ListRow, Pill, SectionTitle } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { DataState, PrimaryButton } from "@/components/ui";
import { useScanBootstrap, useScanCases } from "@/features/scan/hooks/scanHooks";
import { useScanStore } from "@/features/scan/store/scanStore";
import type { ScanType } from "@/features/scan/types/scanTypes";
import { colors } from "@/theme/colors";

const TYPES: ScanType[] = ["X-ray", "CT scan", "MRI"];

export function ScanHomeScreen() {
  const navigation = useNavigation<any>();
  const draft = useScanStore();
  const [showCases, setShowCases] = useState(false);
  const boot = useScanBootstrap();
  const cases = useScanCases(showCases);
  const config = boot.data;
  const options = TYPES.filter((type) => config?.prices[type] !== undefined);

  return (
    <Screen header={<TopBar title="OejaScan" />}>
      <CareFlowBanner title={showCases ? "My scan cases" : "Imaging second opinions"}
        subtitle={showCases ? "Track your requests and open released reports" : "An independent radiologist reviews your images and signs the report."}
        icon={showCases ? "folder-outline" : "file-search-outline"} />
      <View style={styles.actions}>
        <PrimaryButton label={draft.requestId ? "Resume intake" : "Start new case"} icon="file-plus-outline"
          onPress={options.length ? () => {
            if (!draft.requestId && !options.includes(draft.scanType)) draft.set({ scanType: options[0] });
            navigation.navigate("ScanUpload");
          } : undefined} />
        <PrimaryButton label={showCases ? "About OejaScan" : "My scan cases"} variant="outline" onPress={() => setShowCases(!showCases)} />
        {showCases && <PrimaryButton label={cases.isRefetching ? "Refreshing…" : "Refresh cases"} variant="outline"
          onPress={cases.isRefetching ? undefined : () => void cases.refetch()} />}
      </View>
      {showCases ? (
        <Card>
          <DataState loading={cases.isLoading} error={cases.isError} onRetry={() => cases.refetch()} empty={!cases.data?.length}
            emptyMessage="No scan cases yet.">
            {cases.data?.map((item, i) => <ListRow key={item.id} first={i === 0}
              icon={item.stage === "ready" ? "file-check-outline" : "file-document-outline"} tone={item.stage === "ready" ? "green" : "blue"}
              title={`${item.caseNo} · ${item.member}`}
              sub={[item.modality === "CT" ? "CT" : item.modality === "MR" ? "MRI" : ["CR", "DX"].includes(item.modality) ? "X-ray" : item.title,
                item.urgent ? "Urgent" : "Normal", item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN") : "",
                item.paymentStatus].filter(Boolean).join(" · ")} subLines={3}
              onPress={() => navigation.navigate("ScanStatus", { caseId: item.id })}
              trailing={<Pill label={item.label} tone={item.stage === "ready" ? "green" : "grey"} />} />)}
          </DataState>
        </Card>
      ) : (
        <>
          <SectionTitle>Scan types and fees</SectionTitle>
          <Card>
            <DataState loading={boot.isLoading} error={boot.isError} onRetry={() => boot.refetch()} empty={!options.length}
              emptyMessage="No scan types are available right now.">
              {options.map((type, index) => <ListRow key={type} first={index === 0} icon="file-document-outline" tone="blue"
                title={type} trailing={<Text style={styles.fee}>₹{config?.prices[type]}</Text>} />)}
            </DataState>
          </Card>
          <SectionTitle>Turnaround</SectionTitle>
          <Card style={styles.card}>
            {config?.normalHours != null && <Text style={styles.detail}>Normal review target · {config.normalHours} hr</Text>}
            {!!config?.urgentMinutes && <Text style={styles.detail}>Urgent review target · {config.urgentMinutes} min · +₹{config.urgentSurcharge}</Text>}
            <Text style={styles.detail}>The server confirms your final quote. Safety and identity checks take place before specialist review.</Text>
          </Card>
          <Text style={styles.note}>OejaScan reports are signed by a radiologist. For automated tools, use AI Analysis. OejaScan is not an emergency service.</Text>
        </>
      )}
      <Card style={{ marginTop: 14 }}>
        <ListRow first icon="shield-outline" tone="blue" title="Scan Consent Settings" onPress={() => navigation.navigate("ScanSettings")} trailing={<Chevron />} />
        <ListRow icon="message-alert-outline" tone="amber" title="Scan concerns" onPress={() => navigation.navigate("ScanComplaint")} trailing={<Chevron />} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 8, marginBottom: 12 },
  card: { padding: 14, gap: 6 },
  fee: { color: colors.primary, fontWeight: "800" },
  detail: { color: colors.text, fontSize: 14, lineHeight: 20 },
  note: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 12 },
});
