export type MascotState =
  | "idle"
  | "listening"
  | "thinking"
  | "curious"
  | "speaking"
  | "working"
  | "happy"
  | "excited"
  | "sad"
  | "sleeping"
  | "surprised"
  | "error";

export type MascotProps = {
  size?: number;
  state?: MascotState;
  cycleStates?: readonly MascotState[];
  cycleIntervalMs?: number;
  audioLevel?: number;
  interactive?: boolean;
  onPress?: () => void;
};

export type MascotEyeMode = "open" | "happy" | "sleeping" | "sad" | "error";

export type MascotReactionSymbol = "question" | "exclamation" | "sparkle";

export type MascotExpressionConfig = {
  eyeMode: MascotEyeMode;
  eyeScaleX: number;
  eyeScaleY: number;
  pupilOffsetX: number;
  pupilOffsetY: number;
  blushOpacity: number;
  blushScale: number;
  eyebrowOpacity: number;
  eyebrowOffsetY: number;
  eyebrowTilt: number;
  bodyScale: number;
  haloOpacity: number;
  haloScale: number;
  reactionSymbol?: MascotReactionSymbol | null;
};
