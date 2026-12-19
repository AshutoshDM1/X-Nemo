import { create } from "zustand";
import type { MascotState } from "./mascot.types";

type MascotStore = {
  state: MascotState;
  audioLevel: number;
  lastInteractionAt: number;
  setState: (state: MascotState) => void;
  setAudioLevel: (audioLevel: number) => void;
  touch: () => void;
};

export const useMascotStore = create<MascotStore>((set) => ({
  state: "idle",
  audioLevel: 0,
  lastInteractionAt: Date.now(),
  setState: (state) => set({ state }),
  setAudioLevel: (audioLevel) => set({ audioLevel: Math.max(0, Math.min(1, audioLevel)) }),
  touch: () => set({ lastInteractionAt: Date.now() }),
}));
