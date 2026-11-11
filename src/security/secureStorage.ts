import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/**
 * Encrypted storage (iOS Keychain / Android Keystore) for anything sensitive:
 * session tokens, refresh tokens, encryption keys. Use preferencesStorage only for harmless
 * settings such as the language.
 *
 * Web has no secure enclave, so values live in memory only and are never written to disk.
 */
const KEY_FORMAT = /^[A-Za-z0-9._-]{1,64}$/;
const MAX_VALUE_LENGTH = 2048; // SecureStore limit on some platforms
const memory = new Map<string, string>();

function assertKey(key: string) {
  if (!KEY_FORMAT.test(key)) throw new Error("Invalid secure storage key.");
}

const options: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY // never synced to iCloud / other devices
};

export const secureStorage = {
  /** False on web: values disappear when the page closes. */
  persistent: Platform.OS !== "web",

  async get(key: string): Promise<string | null> {
    assertKey(key);
    if (Platform.OS === "web") return memory.get(key) ?? null;
    return SecureStore.getItemAsync(key, options);
  },

  async set(key: string, value: string): Promise<void> {
    assertKey(key);
    if (value.length > MAX_VALUE_LENGTH) throw new Error("Value is too large for secure storage.");
    if (Platform.OS === "web") {
      memory.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, options);
  },

  async remove(key: string): Promise<void> {
    assertKey(key);
    if (Platform.OS === "web") {
      memory.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key, options);
  }
};
