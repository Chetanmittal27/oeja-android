import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PageHeader, PrimaryButton, Screen } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import { useAuthStore } from "@/features/auth/store/authStore";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { adminAccessService, approvedUsersKey, type ApprovedAccount } from "../services/adminAccessService";
import { partnerDirectoryKey } from "../services/adminPartnerService";

export function AdminUsersScreen() {
  const uid = useAuthStore((state) => state.user?.id);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [access, setAccess] = useState("");
  const [page, setPage] = useState(1);
  const filters = { search, role, access, page };
  const key = approvedUsersKey(uid);
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [...key, filters],
    queryFn: ({ signal }) => adminAccessService.directory(filters, signal),
    enabled: !!uid,
  });

  return (
    <Screen>
      <PageHeader title="Approved users" />
      <Card style={styles.card}>
        <TextInput accessibilityLabel="Search accounts" placeholder="Name, email or phone" placeholderTextColor={colors.textMuted}
          returnKeyType="search" value={input} onChangeText={setInput} maxLength={100} style={styles.input}
          onSubmitEditing={() => { setPage(1); setSearch(input.trim()); }} />
        <PrimaryButton label="Search" onPress={() => { setPage(1); setSearch(input.trim()); }} />
        <Text style={styles.label}>Role</Text>
        <View style={styles.row}>
          <Chip label="All roles" selected={!role} onPress={() => { setRole(""); setPage(1); }} />
          {(query.data?.roles ?? ["Admin", "Doctor", "Helper", "Partner", "Patient", "Researcher", "Volunteer"]).map((value) => (
            <Chip key={value} label={value === "Helper" ? "Rekha worker" : value}
              selected={role === value} onPress={() => { setRole(value); setPage(1); }} />
          ))}
        </View>
        <Text style={styles.label}>Sign-in access</Text>
        <View style={styles.row}>
          {[["", "Any access"], ["active", "Active"], ["suspended", "Suspended"]].map(([value, label]) => (
            <Chip key={label} label={label} selected={access === value} onPress={() => { setAccess(value); setPage(1); }} />
          ))}
        </View>
      </Card>
      <DataState loading={query.isLoading} error={query.isError} onRetry={() => void query.refetch()}
        empty={!query.data?.users.length} emptyMessage="No approved accounts match these filters.">
        {!!query.data && (
          <>
            <Text style={styles.label}>{query.data.total} {query.data.total === 1 ? "matching account" : "matching accounts"}</Text>
            {query.data.users.map((user) => (
              <Account key={user.id} user={user} labels={query.data.rekhaServices}
                refresh={async () => {
                  await Promise.all([
                    qc.invalidateQueries({ queryKey: key }),
                    user.role === "Partner" && qc.invalidateQueries({ queryKey: partnerDirectoryKey(uid) }),
                  ]);
                }} />
            ))}
          </>
        )}
      </DataState>
      {(page > 1 || query.data?.hasMore) && <View style={styles.row}>
        {page > 1 && <PrimaryButton label="Previous" variant="outline" onPress={() => setPage(page - 1)} />}
        <Text style={styles.copy}>Page {page}</Text>
        {query.data?.hasMore && <PrimaryButton label="Next" variant="outline" onPress={() => setPage(page + 1)} />}
      </View>}
    </Screen>
  );
}

function Account({ user, labels, refresh }: { user: ApprovedAccount; labels: Record<string, string>; refresh: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState<{ services: string[]; expected: string[] } | null>(null);
  const approved = user.helper?.services ?? [];
  const selected = draft?.services ?? approved;
  const changed = selected.length !== approved.length || selected.some((item) => !approved.includes(item));
  const update = useMutation({
    mutationFn: async (kind: "access" | "services") => {
      if (kind === "access") await adminAccessService.changeAccess(user);
      else if (user.helper) await adminAccessService.changeWorkerServices(user.helper.id, selected, draft?.expected ?? approved);
    },
    onSuccess: async () => {
      await refresh();
      setConfirm(false);
      setDraft(null);
    },
  });

  return (
    <Card style={styles.card}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Manage access for ${user.name || user.role}`}
        accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.account}>
        <View style={styles.identity}>
          <Text style={styles.name}>{user.name || user.partner?.name || "Unnamed account"}</Text>
          {!!(user.email || user.phone) && <Text style={styles.copy}>{[user.email, user.phone].filter(Boolean).join(" · ")}</Text>}
          <Text style={styles.copy}>{user.role === "Helper" ? "Rekha worker" : user.role} · {user.active ? "Active" : "Suspended"}</Text>
        </View>
        <Text style={styles.link}>{open ? "Close" : "Manage"}</Text>
      </Pressable>
      {open && (
        <>
          <Text style={styles.label}>Account sign-in</Text>
          {user.canChangeAccess ? (
            confirm ? <View style={styles.confirm}>
              <Text style={styles.copy}>{user.active ? "Suspend" : "Restore"} sign-in for {user.name || "this account"}?</Text>
              <View style={styles.row}>
                <PrimaryButton label="Cancel" variant="outline" onPress={update.isPending ? undefined : () => setConfirm(false)} />
                <PrimaryButton label={update.isPending ? "Saving…" : "Confirm"} onPress={update.isPending ? undefined : () => update.mutate("access")} />
              </View>
            </View> : <PrimaryButton label={user.active ? "Suspend sign-in" : "Restore sign-in"} variant="outline"
              onPress={update.isPending ? undefined : () => setConfirm(true)} />
          ) : <Text style={styles.copy}>Administrator access is managed separately.</Text>}
          {user.role === "Helper" && (
            <>
              <Text style={styles.label}>Rekha service permissions</Text>
              {user.helper?.verification === "Approved" ? (
                <>
                  <View style={styles.row}>
                    {Object.entries(labels).map(([code, label]) => (
                      <Chip key={code} label={label} selected={selected.includes(code)} onPress={() => {
                        if (!update.isPending) setDraft({
                          expected: draft?.expected ?? approved,
                          services: selected.includes(code) ? selected.filter((item) => item !== code) : [...selected, code],
                        });
                      }} />
                    ))}
                  </View>
                  {changed && !selected.length && <Text style={styles.copy}>Saving removes eligibility for all new Rekha offers.</Text>}
                  <PrimaryButton label="Save service permissions" onPress={!changed || update.isPending ? undefined : () => update.mutate("services")} />
                </>
              ) : <Text style={styles.copy}>Worker verification · {user.helper?.verification ?? "Profile unavailable"}</Text>}
            </>
          )}
          {draft && <PrimaryButton label="Discard service edits" variant="outline" onPress={update.isPending ? undefined : () => {
            setDraft(null);
            update.reset();
            void refresh();
          }} />}
          {update.isError && <Text style={styles.error} accessibilityRole="alert">{getErrorMessage(update.error)}</Text>}
          {update.isSuccess && <Text style={styles.copy} accessibilityLiveRegion="polite">Access settings saved.</Text>}
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 9, marginBottom: 10 },
  identity: { flex: 1, minWidth: 0, gap: 3 },
  account: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 12 },
  label: { color: colors.text, fontWeight: "700", fontSize: 14 },
  name: { color: colors.text, fontWeight: "800", fontSize: 16 },
  copy: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  link: { color: colors.primary, fontWeight: "700" },
  error: { color: colors.danger, fontSize: 13, lineHeight: 19 },
  input: { minHeight: 48, paddingHorizontal: 12, color: colors.text, borderWidth: 1, borderRadius: 12, borderColor: colors.border },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  confirm: { backgroundColor: colors.background, padding: 10, borderRadius: 10, gap: 7 },
});
