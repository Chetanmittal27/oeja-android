import { create } from "zustand";
import { preferencesStorage } from "@/services/storage/preferencesStorage";

export type AppLanguage = "en" | "hi";

const LANGUAGE_KEY = "oeja.language";

interface UiState {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  /** Loads the language chosen in a previous session. Call once at app start. */
  hydrateLanguage: () => Promise<void>;
}

export const useUiStore = create<UiState>((set) => ({
  language: "en",
  setLanguage: (language) => {
    set({ language });
    preferencesStorage.set(LANGUAGE_KEY, language).catch(() => undefined);
  },
  hydrateLanguage: async () => {
    try {
      const saved = await preferencesStorage.get<AppLanguage>(LANGUAGE_KEY, "en");
      if (saved === "en" || saved === "hi") set({ language: saved });
    } catch {
      // Storage is optional; fall back to English.
    }
  }
}));
