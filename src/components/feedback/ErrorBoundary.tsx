import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { PrimaryButton } from "@/components/ui";
import { logger } from "@/security/logger";
import { colors } from "@/theme/colors";

const logo = require("@/assets/images/oeja-logo.jpg");

interface State {
  hasError: boolean;
}

/**
 * Catches any crash while rendering and shows a calm fallback instead of a white screen.
 * It never shows technical details to the user (they can expose internals); errors go to the
 * redacted logger instead.
 */
export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    logger.error("Unhandled render error", { error, componentStack: info.componentStack });
  }

  private retry = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.message}>Your information is safe. Please try again.</Text>
          <PrimaryButton label="Try again" onPress={this.retry} style={styles.button} />
        </View>
      </SafeAreaView>
    );
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 28 },
  logo: { width: 96, height: 90 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text, marginTop: 22, textAlign: "center" },
  message: { fontSize: 15.5, lineHeight: 23, color: colors.muted, marginTop: 8, textAlign: "center" },
  button: { alignSelf: "stretch", maxWidth: 360, marginTop: 28 }
});
