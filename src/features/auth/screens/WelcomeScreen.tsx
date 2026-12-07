import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "@/app/navigation/navigationTypes";
import { PrimaryButton } from "@/components/ui";
import { type AppLanguage, useUiStore } from "@/store/uiStore";

const logoImg = require("@/assets/images/oeja-logo.jpg");

type Props = NativeStackScreenProps<AuthStackParamList, "Welcome">;
type Icon = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const features: { icon: Icon; title: string; sub: string }[] = [
    { icon: "account-multiple-outline", title: "OejaRekha", sub: "Verified helper inside the hospital" },
    { icon: "line-scan", title: "OejaScan", sub: "Radiologist second opinion in 24 h" },
    { icon: "folder-lock-outline", title: "OejaVault", sub: "Family records, linked with ABHA" }
];

export function WelcomeScreen({ navigation }: Props) {
    const focused = useIsFocused();
    const language = useUiStore((state) => state.language);
    const setLanguage = useUiStore((state) => state.setLanguage);

    // Picking a language applies it to the whole app straight away, then moves on to sign-in.
    const choose = (next: AppLanguage) => {
        setLanguage(next);
        navigation.navigate("EmailSignIn");
    };

    return (
        <LinearGradient colors={["#0E1F57", "#1B3C8C", "#2C5FA8"]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={styles.fill}>
            {focused ? <StatusBar style="light" /> : null}
            <SafeAreaView style={styles.fill} edges={["top", "bottom"]}>
                <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                    <View style={styles.inner}>
                        <View>
                            <View style={styles.logo}>
                                <Image source={logoImg} style={styles.logoImage} contentFit="contain" />
                            </View>
                            <Text style={styles.brand}>Oeja</Text>
                            <Text style={styles.tagline}>स्वास्थ्य सेतु</Text>
                            <Text style={styles.copy}>
                                Your family's health, handled. A helper at the hospital, a second opinion on scans, every record in one place.
                            </Text>

                            <View style={styles.features}>
                                {features.map((f) => (
                                    <View key={f.title} style={styles.featureRow}>
                                        <View style={styles.featureTile}>
                                            <MaterialCommunityIcons name={f.icon} size={26} color="#fff" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.featureTitle}>{f.title}</Text>
                                            <Text style={styles.featureSub}>{f.sub}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        </View>

                        <View style={styles.bottom}>
                            <Text style={styles.chooseLabel}>Choose language / भाषा चुनें</Text>
                            <View style={styles.langRow}>
                                <Pressable
                                    onPress={() => choose("en")}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: language === "en" }}
                                    style={({ pressed }) => [styles.lang, language === "en" ? styles.langOn : styles.langOff, pressed && { opacity: 0.85 }]}
                                >
                                    <Text style={[styles.langText, language === "en" ? styles.langTextOn : styles.langTextOff]}>English</Text>
                                </Pressable>
                                <Pressable
                                    onPress={() => choose("hi")}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: language === "hi" }}
                                    style={({ pressed }) => [styles.lang, language === "hi" ? styles.langOn : styles.langOff, pressed && { opacity: 0.85 }]}
                                >
                                    <Text style={[styles.langText, language === "hi" ? styles.langTextOn : styles.langTextOff]}>हिंदी</Text>
                                </Pressable>
                            </View>
                            <PrimaryButton label="Use AskDoc as a guest" icon="stethoscope" variant="outline" onPress={() => navigation.navigate("Care")} />
                            <Text style={styles.footnote}>Data stored in India · DPDP Act compliant</Text>
                        </View>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </LinearGradient>
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    scroll: { flexGrow: 1 },
    inner: { flexGrow: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 24, paddingTop: 44, paddingBottom: 14, justifyContent: "space-between", gap: 28 },
    logo: { width: 82, height: 82, borderRadius: 26, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", overflow: "hidden" }, logoImage: { width: 82, height: 82 },
    brand: { color: "#fff", fontSize: 44, fontWeight: "800", marginTop: 30, letterSpacing: -0.5 },
    tagline: { color: "#FFC83D", fontSize: 40, fontWeight: "800", marginTop: 2, lineHeight: 52 },
    copy: { color: "rgba(255,255,255,0.88)", fontSize: 17.5, lineHeight: 27, marginTop: 16 },
    features: { marginTop: 30, gap: 14 },
    featureRow: { flexDirection: "row", alignItems: "center", gap: 16 },
    featureTile: { width: 56, height: 56, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.14)", alignItems: "center", justifyContent: "center" },
    featureTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
    featureSub: { color: "rgba(255,255,255,0.82)", fontSize: 14.5, marginTop: 2 },
    bottom: { gap: 12 },
    chooseLabel: { color: "rgba(255,255,255,0.85)", fontSize: 15.5 },
    langRow: { flexDirection: "row", gap: 14 },
    lang: { flex: 1, height: 62, borderRadius: 20, alignItems: "center", justifyContent: "center" },
    langOn: { backgroundColor: "#fff" },
    langOff: { backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.35)" },
    langText: { fontSize: 20, fontWeight: "800" },
    langTextOn: { color: "#0E1F57" },
    langTextOff: { color: "#fff" },
    footnote: { color: "rgba(255,255,255,0.75)", fontSize: 13.5, textAlign: "center", marginTop: 4 }
});
