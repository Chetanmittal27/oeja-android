import { StyleSheet, Text } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Chevron, ListRow, SectionTitle } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { DataState } from "@/components/ui";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { useScanStore } from "@/features/scan/store/scanStore";
import type { ScanType } from "@/features/scan/types/scanTypes";
import { colors } from "@/theme/colors";

const TYPES: ScanType[] = ["X-ray", "CT scan", "MRI"];

/** About OejaScan: the landing page. Each action below opens its own screen. */
export function ScanHomeScreen() {
  const navigation = useNavigation<any>();
  const draft = useScanStore();
  const boot = useScanBootstrap();
  const config = boot.data;
  const options = TYPES.filter((type) => config?.prices[type] !== undefined);

  function startCase() {
    if (!options.length) return;
    if (!draft.requestId && !options.includes(draft.scanType)) draft.set({ scanType: options[0] });
    navigation.navigate("ScanUpload");
  }

  return (
    <Screen header={<TopBar title="About OejaScan" />}>
      <CareFlowBanner title="Imaging second opinions" subtitle="An independent radiologist reviews your images and signs the report." icon="file-search-outline" />

      <SectionTitle>What would you like to do?</SectionTitle>
      <Card>
        <ListRow first icon="file-plus-outline" tone="blue" title={draft.requestId ? "Resume your case" : "Start a new case"}
          sub="Upload your scan and get a second opinion" onPress={options.length ? startCase : undefined} trailing={<Chevron />} />
        <ListRow icon="folder-outline" tone="blue" title="My scan cases" sub="Track requests and open signed reports"
          onPress={() => navigation.navigate("ScanCases")} trailing={<Chevron />} />
        <ListRow icon="shield-outline" tone="blue" title="Scan consent settings" onPress={() => navigation.navigate("ScanSettings")} trailing={<Chevron />} />
        <ListRow icon="message-alert-outline" tone="amber" title="Scan concerns" onPress={() => navigation.navigate("ScanComplaint")} trailing={<Chevron />} />
      </Card>

      <SectionTitle>How it works</SectionTitle>
      <Card style={styles.card}>
        <Text style={styles.detail}>1. Add the patient, clinical details and your scan files.</Text>
        <Text style={styles.detail}>2. Safety and identity checks run on your files.</Text>
        <Text style={styles.detail}>3. A specialist radiologist reviews and signs the report.</Text>
        <Text style={styles.detail}>4. Your signed report arrives here and in your Health Vault.</Text>
      </Card>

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
        <Text style={styles.detail}>The server confirms your final quote.</Text>
      </Card>
      <SectionTitle>Upload formats</SectionTitle>
      <Card style={styles.card}>
        <Text style={styles.detail}>Scans: DICOM (.dcm) or ZIP · up to 1 GB per file</Text>
        <Text style={styles.detail}>X-ray film photos: JPG or PNG · up to 1 GB per file</Text>
        <Text style={styles.detail}>Reports and documents: PDF, JPG or PNG · up to 1 GB per file</Text>
      </Card>
      <Text style={styles.note}>OejaScan reports are signed by a radiologist. For automated tools, use AI Analysis. OejaScan is not an emergency service.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 6 },
  fee: { color: colors.primary, fontWeight: "800" },
  detail: { color: colors.text, fontSize: 14, lineHeight: 20 },
  note: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 12 },
});
