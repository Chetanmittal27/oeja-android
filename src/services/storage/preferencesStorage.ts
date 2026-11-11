import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Plain (unencrypted) storage for harmless settings only, such as the chosen language.
 * Tokens, OTPs, health data and personal details must NEVER be stored here:
 * use security/secureStorage for secrets and keep health data on the server.
 */
const KEY_FORMAT = /^[A-Za-z0-9._-]{1,64}$/;
const FORBIDDEN_KEY = /(token|secret|password|passcode|otp|session|auth|aadhaar|abha|record|report|phone)/i;
const MAX_VALUE_LENGTH = 4096;

function assertSafeKey(key: string) {
  if (!KEY_FORMAT.test(key) || FORBIDDEN_KEY.test(key)) {
    throw new Error(`"${key}" is not allowed in preferencesStorage. Use secureStorage for sensitive data.`);
  }
}

export const preferencesStorage = {
  async get<T>(key: string, fallback: T): Promise<T> {
    assertSafeKey(key);
    const value = await AsyncStorage.getItem(key);
    if (value === null) return fallback;

    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  },

  async set<T>(key: string, value: T): Promise<void> {
    assertSafeKey(key);
    const serialized = JSON.stringify(value);
    if (serialized.length > MAX_VALUE_LENGTH) throw new Error("Value is too large for preferencesStorage.");
    await AsyncStorage.setItem(key, serialized);
  },

  async remove(key: string): Promise<void> {
    assertSafeKey(key);
    await AsyncStorage.removeItem(key);
  }
};
