import { Alert } from "react-native";

export function scanAlert(title: string, message: string) {
  Alert.alert(title, message);
}

export function confirmScanAction(title: string, message: string, action: string, confirm: () => void, destructive = false) {
  Alert.alert(title, message, [
    { text: "Back", style: "cancel" },
    { text: action, style: destructive ? "destructive" : "default", onPress: confirm },
  ]);
}
