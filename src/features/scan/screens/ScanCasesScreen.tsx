import { StyleSheet } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, ListRow, Pill } from "@/components/kit/Parts";
import { DataState, PageHeader, Screen } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { useScanCases } from "@/features/scan/hooks/scanHooks";

export function ScanCasesScreen() {
  const navigation = useNavigation<any>();
  const cases = useScanCases();

  return (
    <Screen>
      <PageHeader title="My scan cases" />
      <CareFlowBanner title="My scan cases" subtitle="Open a case to view its status, payment receipt or report" icon="folder-outline" />
      <Card style={styles.card}>
        <DataState loading={cases.isLoading} error={cases.isError} onRetry={() => cases.refetch()} empty={!cases.data?.length}
          emptyMessage="No scan cases yet. Start one from OejaScan.">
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
    </Screen>
  );
}

const styles = StyleSheet.create({ card: { marginTop: 4 } });
