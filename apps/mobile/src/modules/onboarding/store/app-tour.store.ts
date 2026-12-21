import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { create } from "zustand";

const TOUR_COMPLETED_KEY = "nemo_app_tour_completed";

export type AppTourStep =
  | "idle"
  | "dashboard_overview"
  | "nav_overview"
  | "nav_settings"
  | "settings_memories"
  | "settings_mcp"
  | "nav_nemo_ai"
  | "ai_chat_overview"
  | "ai_voice_button"
  | "congrats";

async function readTourCompleted(): Promise<boolean> {
  try {
    if (Platform.OS === "web") {
      return (
        typeof window !== "undefined" && window.localStorage.getItem(TOUR_COMPLETED_KEY) === "true"
      );
    }
    const value = await SecureStore.getItemAsync(TOUR_COMPLETED_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

async function writeTourCompleted(completed: boolean): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof window === "undefined") return;
      if (completed) {
        window.localStorage.setItem(TOUR_COMPLETED_KEY, "true");
      } else {
        window.localStorage.removeItem(TOUR_COMPLETED_KEY);
      }
      return;
    }
    if (completed) {
      await SecureStore.setItemAsync(TOUR_COMPLETED_KEY, "true");
    } else {
      await SecureStore.deleteItemAsync(TOUR_COMPLETED_KEY);
    }
  } catch {
    // Ignore storage write errors so the tour never blocks navigation
  }
}

type AppTourState = {
  step: AppTourStep;
  hasHydrated: boolean;
  isCompleted: boolean;
  hydrateTourStatus: () => Promise<boolean>;
  startIfFirstVisit: () => Promise<void>;
  setStep: (step: AppTourStep) => void;
  completeTour: () => Promise<void>;
  resetTour: () => Promise<void>;
};

export const useAppTourStore = create<AppTourState>((set, get) => ({
  step: "idle",
  hasHydrated: false,
  isCompleted: false,

  hydrateTourStatus: async () => {
    if (get().hasHydrated) return get().isCompleted;
    const completed = await readTourCompleted();
    set({ hasHydrated: true, isCompleted: completed });
    return completed;
  },

  startIfFirstVisit: async () => {
    const completed = await get().hydrateTourStatus();
    if (!completed && get().step === "idle") {
      set({ step: "dashboard_overview" });
    }
  },

  setStep: (step) => {
    set({ step });
  },

  completeTour: async () => {
    set({ step: "idle", isCompleted: true, hasHydrated: true });
    await writeTourCompleted(true);
  },

  resetTour: async () => {
    set({ step: "idle", isCompleted: false, hasHydrated: true });
    await writeTourCompleted(false);
  },
}));
