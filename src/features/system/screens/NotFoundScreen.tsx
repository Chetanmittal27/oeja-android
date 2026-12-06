import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton, PrimaryButton } from "@/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { colors } from "@/theme/colors";

const logo = require("@/assets/images/oeja-logo.jpg");

/**
 * Shown when someone opens a page or taps something that does not exist
 * (a wrong web address, an unknown route name, or a link to a screen that is not built yet).
 */
export function NotFoundScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const requested = (route.params as { route?: string } | undefined)?.route;

  const goHome = () => navigation.navigate(isAuthenticated ? "MainTabs" : "Welcome");

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom", "left", "right"]}>
      <View style={styles.top}>{navigation.canGoBack() ? <BackButton onPress={() => navigation.goBack()} /> : null}</View>
      <View style={styles.body}>
        <View style={styles.logoWrap}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.code}>404</Text>
        <Text style={styles.title}>Page not found</Text>
        <Text style={styles.message}>
          We couldn't find what you were looking for. It may have moved or isn't available yet.
        </Text>
        {__DEV__ && requested ? <Text style={styles.dev}>Requested: {requested}</Text> : null}

        <View style={styles.actions}>
          <PrimaryButton label="Go to Home" icon="home-outline" onPress={goHome} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 16, paddingTop: 10, minHeight: 50 },
  body: { flex: 1, width: "100%", maxWidth: 520, alignSelf: "center", alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  logoWrap: { width: 96, height: 96, borderRadius: 28, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", overflow: "hidden", borderWidth: 1, borderColor: colors.border },
  logo: { width: 80, height: 75 },
  code: { fontSize: 15, fontWeight: "800", letterSpacing: 2, color: colors.primary, marginTop: 24 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: "800", color: colors.text, marginTop: 6, textAlign: "center" },
  message: { fontSize: 15.5, lineHeight: 23, color: colors.muted, marginTop: 10, textAlign: "center" },
  dev: { fontSize: 12.5, color: colors.textMuted, marginTop: 14 },
  actions: { alignSelf: "stretch", gap: 12, marginTop: 30 }
});
