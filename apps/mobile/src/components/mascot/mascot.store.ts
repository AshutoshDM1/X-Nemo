import { create } from "zustand";
import type { MascotState } from "./mascot.types";

type MascotStore = {
  state: MascotState;
  audioLevel: number;
  lastInteractionAt: number;
  thinkingCloudEnabled: boolean;
  setState: (state: MascotState) => void;
  setAudioLevel: (audioLevel: number) => void;
  setThinkingCloudEnabled: (enabled: boolean) => void;
  touch: () => void;
};

export const useMascotStore = create<MascotStore>((set) => ({
  state: "idle",
  audioLevel: 0,
  lastInteractionAt: Date.now(),
  thinkingCloudEnabled: true,
  setState: (state) => set({ state }),
  setAudioLevel: (audioLevel) => set({ audioLevel: Math.max(0, Math.min(1, audioLevel)) }),
  setThinkingCloudEnabled: (thinkingCloudEnabled) => set({ thinkingCloudEnabled }),
  touch: () => set({ lastInteractionAt: Date.now() }),
}));
