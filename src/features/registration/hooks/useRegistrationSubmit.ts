import { useRef, useState } from "react";
import { Alert } from "react-native";
import type { RegistrationResult } from "../services/registrationService";

/**
 * Runs a registration submit once at a time (a double tap does nothing) and tells the person if it
 * failed. Resolves to true only when the server accepted the registration.
 */
export function useRegistrationSubmit() {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function submit(task: () => Promise<RegistrationResult>, success?: { title: string; message: string }): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    try {
      const result = await task();
      if (!result.success) {
        Alert.alert("Couldn't submit", result.message);
        return false;
      }
      if (success) Alert.alert(success.title, success.message);
      return true;
    } catch {
      Alert.alert("Couldn't submit", "Something went wrong. Please check your connection and try again.");
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return { busy, submit };
}
