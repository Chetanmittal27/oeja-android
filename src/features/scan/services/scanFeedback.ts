import { Alert, Platform } from "react-native";

export function scanAlert(title: string, message: string) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

export function confirmScanAction(title: string, message: string, action: string, confirm: () => void, destructive = false) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) confirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Back", style: "cancel" },
    { text: action, style: destructive ? "destructive" : "default", onPress: confirm },
  ]);
}
