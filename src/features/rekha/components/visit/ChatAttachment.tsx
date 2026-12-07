import React from "react";
import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

/** Opens an https link only. Chat attachments are hosted files, so anything else is ignored. */
export function openSecureLink(url: string) {
  if (!/^https:\/\//i.test(url)) return;
  void Linking.openURL(url).catch(() => Alert.alert("Could not open the file", "Please try again."));
}

/** `url` must already be https (the service drops everything else). Images get a preview, other files a link. */
export function ChatAttachment({ url, name, mime }: { url: string; name: string; mime: string }) {
  if (!url) return null;
  const isImage = mime.startsWith("image/") || /\.(png|jpe?g)(\?|$)/i.test(url);
  return (
    <View style={styles.wrap}>
      {isImage ? <Image source={{ uri: url }} style={styles.preview} resizeMode="cover" accessibilityLabel={name || "Attached image"} /> : null}
      <Pressable accessibilityRole="link" accessibilityLabel={`Open ${name || "attachment"}`} onPress={() => openSecureLink(url)} style={styles.link}>
        <MaterialCommunityIcons name={isImage ? "image-outline" : "file-document-outline"} size={22} color={colors.primary} />
        <Text style={styles.linkText} numberOfLines={1}>{name || "Open attachment"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, gap: 6 },
  preview: { width: "100%", height: 160, borderRadius: 12, backgroundColor: colors.surfaceMuted },
  link: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.primaryLight },
  linkText: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.primary }
});
