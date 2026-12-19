import { create } from "zustand";
import {
  completeOnboarding as completeOnboardingApi,
  type FinancialProfile,
  getFinancialProfile,
  type OnboardingPayload,
  saveOnboardingStep,
} from "../api/finance.api";

type OnboardingState = {
  profile: FinancialProfile | null;
  isLoading: boolean;
  isSaving: boolean;
  hasLoaded: boolean;
  error: string | null;
  loadProfile: (force?: boolean) => Promise<FinancialProfile | null>;
  saveStep: (payload: OnboardingPayload) => Promise<FinancialProfile>;
  finishOnboarding: (payload: OnboardingPayload) => Promise<FinancialProfile>;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  profile: null,
  isLoading: false,
  isSaving: false,
  hasLoaded: false,
  error: null,

  loadProfile: async (force = false) => {
    const { isLoading, hasLoaded, profile } = get();
    if (isLoading) return profile;
    if (hasLoaded && !force) return profile;

    set({ isLoading: true, error: null });
    try {
      const loaded = await getFinancialProfile();
      set({ profile: loaded, isLoading: false, hasLoaded: true });
      return loaded;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load financial profile";
      set({ isLoading: false, hasLoaded: true, error: message });
      return null;
    }
  },

  saveStep: async (payload) => {
    set({ isSaving: true, error: null });
    try {
      const updated = await saveOnboardingStep(payload);
      set({ profile: updated, isSaving: false, hasLoaded: true });
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to save onboarding progress";
      set({ isSaving: false, error: message });
      throw err;
    }
  },

  finishOnboarding: async (payload) => {
    set({ isSaving: true, error: null });
    try {
      const completed = await completeOnboardingApi(payload);
      set({ profile: completed, isSaving: false, hasLoaded: true });
      return completed;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to complete onboarding";
      set({ isSaving: false, error: message });
      throw err;
    }
  },

  reset: () => {
    set({
      profile: null,
      isLoading: false,
      isSaving: false,
      hasLoaded: false,
      error: null,
    });
  },
}));
