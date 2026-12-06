import React from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { colors } from "@/theme/colors";

const logo = require("@/assets/images/oeja-logo.jpg");

interface Props {
  /** Set when the saved sign-in could not be verified (offline, timeout, server trouble). */
  error?: string | null;
  onRetry?: () => void;
  onSignOut?: () => void;
}

/** Shown instead of the login screen while a saved session is being checked, so nothing flickers. */
export function SessionStatusView({ error, onRetry, onSignOut }: Props) {
  return (
    <View style={styles.root}>
      <Image source={logo} style={styles.logo} resizeMode="contain" />
      {error ? (
        <>
          <Text style={styles.message}>{error}</Text>
          <View style={styles.actions}>
            <PrimaryButton label="Try again" onPress={onRetry} />
            <PrimaryButton label="Sign out" variant="outline" onPress={onSignOut} style={styles.second} />
          </View>
        </>
      ) : (
        <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Checking your sign-in" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", padding: 24 },
  logo: { width: 120, height: 113, marginBottom: 28 },
  message: { color: colors.text, fontSize: 15, textAlign: "center", marginBottom: 20 },
  actions: { alignSelf: "stretch" },
  second: { marginTop: 12 }
});
