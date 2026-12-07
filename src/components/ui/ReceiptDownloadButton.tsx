import { useMutation } from "@tanstack/react-query";
import { StyleSheet, Text } from "react-native";
import { PrimaryButton } from "@/components/ui";
import { colors } from "@/theme/colors";
export function ReceiptDownloadButton({ save, primary }: { save: () => Promise<boolean>; primary?: boolean }) {
  const download = useMutation({ mutationFn: save });

  return (
    <>
      <PrimaryButton label={download.isPending ? "Preparing PDF…" : "Download receipt (PDF)"}
        icon="download-outline" variant={primary ? "blue" : "outline"} onPress={download.isPending ? undefined : () => download.mutate()} />
      {download.data === true && <Text style={styles.success} accessibilityRole="alert">Receipt PDF downloaded.</Text>}
      {download.isError && <Text style={styles.error} accessibilityRole="alert">The receipt could not be saved. Please try again.</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  success: { color: colors.success },
  error: { color: colors.danger },
});
