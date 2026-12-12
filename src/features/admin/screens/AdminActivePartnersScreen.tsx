import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQuery } from "@tanstack/react-query";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { DataState } from "@/components/ui";
import { FilterPills, Segmented } from "@/components/portal/PortalUi";
import { useAuthStore } from "@/features/auth/store/authStore";
import { PARTNER_TYPES, type PartnerType } from "@/features/partnerDashboard/services/partnerService";
import { colors } from "@/theme/colors";
import { ActionButton, InfoCard } from "../components/AdminReviewUi";
import { ApplicationCard, PageTitle, PortalHeader, PortalTabBar, initialsOf, portalStyles } from "../components/AdminPortalUi";
import { partnerDirectoryKey, adminPartnerService, type PartnerDirectoryStatus } from "../services/adminPartnerService";
import { partnerIcon } from "./panels/AdminPartnersPanel";

type Props = NativeStackScreenProps<AppStackParamList, "AdminActivePartners">;
const statuses: { key: PartnerDirectoryStatus; label: string }[] = [
  { key: "active", label: "Active" }, { key: "deactivated", label: "Deactivated" },
];
const types = [{ value: "", label: "All types" }, ...PARTNER_TYPES.map((type) => ({ value: type, label: type }))];

export function AdminActivePartnersScreen({ navigation }: Props) {
  const admin = useAuthStore((s) => s.user);
  const [input, setInput] = useState("");
  const [filters, setFilters] = useState<{ status: PartnerDirectoryStatus; type?: PartnerType; search: string; page: number }>({
    status: "active", search: "", page: 1,
  });
  const { status, type, search, page } = filters;
  const deactivated = status === "deactivated";
  const filtered = !!(search || type);

  useEffect(() => {
    const next = input.trim();
    const timer = setTimeout(() => {
      setFilters((current) => current.search === next ? current : { ...current, search: next, page: 1 });
    }, 250);
    return () => clearTimeout(timer);
  }, [input]);

  const directory = useQuery({
    queryKey: [...partnerDirectoryKey(admin?.id), filters],
    queryFn: ({ signal }) => adminPartnerService.directory(filters, signal),
    enabled: admin?.role === "admin",
  });
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.navigate("AdminHome", { tab: "partners" });
  const submitSearch = () => setFilters((current) => ({ ...current, search: input.trim(), page: 1 }));
  const setPage = (next: number) => setFilters((current) => ({ ...current, page: next }));
  const emptyMessage = filtered
    ? deactivated ? "No deactivated partners match your filters." : "No active partners match your filters."
    : deactivated ? "No deactivated partners." : "No active partners.";

  return (
    <View style={portalStyles.screen}>
      <PortalHeader initials={initialsOf(admin?.name ?? "Admin")} onBack={back} />
      <ScrollView contentContainerStyle={portalStyles.scroll} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={directory.isRefetching} onRefresh={() => void directory.refetch()} tintColor={colors.adminBlue} />}>
        <PageTitle icon="hospital-building" title="Partner Directory" subtitle="Find active and deactivated partner organizations." />
        <Segmented options={statuses} value={status} onChange={(value) => {
          setFilters((current) => ({ ...current, status: value, search: input.trim(), page: 1 }));
        }} />
        <InfoCard icon="magnify" title="Find a partner">
          <TextInput style={styles.input} placeholder="Name, city or official email" placeholderTextColor={colors.adminOutline}
            accessibilityLabel="Search partners" value={input} onChangeText={setInput} maxLength={100} returnKeyType="search" onSubmitEditing={submitSearch} />
          <ActionButton label="Search" icon="magnify" color={colors.adminBlue} onPress={submitSearch} />
        </InfoCard>
        <FilterPills options={types} value={type ?? ""} onChange={(value) => {
          setFilters((current) => ({ ...current, type: PARTNER_TYPES.find((item) => item === value), search: input.trim(), page: 1 }));
        }} />
        <DataState loading={directory.isLoading} error={directory.isError} onRetry={() => directory.refetch()}
          empty={!directory.data?.partners.length} emptyMessage={emptyMessage}>
          {directory.data?.partners.map((partner) => (
            <ApplicationCard key={partner.id} icon={partnerIcon(partner.partnerType)} name={partner.clinicName}
              meta={[partner.partnerType, partner.address.city, partner.officialEmail].filter(Boolean).join(" · ")}
              pill={partner.facilities.length ? partner.facilities.slice(0, 3).join(" · ") : undefined}
              actionLabel="Manage profile" onPress={deactivated ? undefined : () => navigation.navigate("AdminActivePartnerEdit", { id: partner.id })} />
          ))}
        </DataState>
        {(page > 1 || directory.data?.hasMore) && (
          <View style={styles.pages}>
            {page > 1 && <ActionButton label="Previous" icon="arrow-left" color={colors.adminBlue} onPress={() => setPage(page - 1)} />}
            <Text style={styles.page}>Page {page}</Text>
            {directory.data?.hasMore && <ActionButton label="Next" icon="arrow-right" color={colors.adminBlue} onPress={() => setPage(page + 1)} />}
          </View>
        )}
      </ScrollView>
      <PortalTabBar tab="partners" onChange={(tab) => navigation.popTo("AdminHome", { tab })} />
    </View>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 46, paddingHorizontal: 12, marginBottom: 10, borderWidth: 1, borderRadius: 10, borderColor: colors.adminLine, backgroundColor: colors.adminBg, color: colors.adminInk },
  pages: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
  page: { color: colors.adminTextSoft, fontSize: 13 },
});
