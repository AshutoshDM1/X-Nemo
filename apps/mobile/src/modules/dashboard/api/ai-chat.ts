import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";
import { buildApiHeaders } from "./conversations";

export type ToolSelectionOption = {
  id: string;
  label: string;
  description?: string;
};

export type ToolVisualCardItem = {
  label: string;
  amount: number;
  limit?: number;
  percentage?: number;
  isOver?: boolean;
};

export type ToolExecutionStep = {
  toolCallId: string;
  toolName: string;
  stepNumber: number;
  status:
    | "running"
    | "completed"
    | "error"
    | "awaiting_confirmation"
    | "awaiting_selection"
    | "awaiting_amount_input"
    | "awaiting_quick_transaction";
  queryOrTarget?: string;
  resultCount?: number;
  summary?: string;
  confirmation?: {
    title?: string;
    message?: string;
    actionSummary: string;
    actionType?: string;
    targetId?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: "default" | "destructive";
    resolved?: "confirmed" | "cancelled";
  };
  selection?: {
    title: string;
    description?: string;
    selectionMode: "single" | "multiple";
    options: ToolSelectionOption[];
    submitLabel?: string;
    selectedLabels?: string[];
    resolved?: boolean;
  };
  amountInput?: {
    title: string;
    description?: string;
    currencySymbol: string;
    presets: number[];
    submitLabel?: string;
    submittedAmount?: number;
    resolved?: boolean;
  };
  visualCard?: {
    title: string;
    subtitle?: string;
    mode: "budgets" | "breakdown";
    currencySymbol: string;
    items: ToolVisualCardItem[];
  };
  quickTransaction?: {
    title: string;
    defaultType: "expense" | "income";
    defaultCategory: string;
    defaultDescription: string;
    currencySymbol: string;
    resolved?: boolean;
    submittedSummary?: string;
  };
  sources?: Array<{ title?: string; url: string }>;
  errorText?: string;
};

export type ChatMessageItem = {
  id: string;
  role: "user" | "assistant";
  text: string;
  toolSteps?: ToolExecutionStep[];
  quickReplies?: string[];
};

export type StreamChatCallbacks = {
  onDelta: (delta: string) => void;
  onStepStart?: () => void;
  onToolStart?: (event: { toolCallId: string; toolName: string }) => void;
  onToolInput?: (event: { toolCallId: string; toolName: string; input: unknown }) => void;
  onToolOutput?: (event: { toolCallId: string; output: unknown }) => void;
  onToolError?: (event: { toolCallId: string; errorText?: string }) => void;
};

type StreamEventChunk = {
  type?: string;
  delta?: string;
  errorText?: string;
  toolCallId?: string;
  toolName?: string;
  input?: unknown;
  output?: unknown;
};

type ApiErrorBody = {
  error?: {
    message?: string;
    code?: string;
  };
  message?: string;
};

function parseSseBlock(block: string, callbacks: StreamChatCallbacks): void {
  const lines = block.split(/\r?\n/);
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;

    let chunk: StreamEventChunk;
    try {
      chunk = JSON.parse(payload) as StreamEventChunk;
    } catch {
      continue;
    }

    switch (chunk.type) {
      case "text-delta":
        if (typeof chunk.delta === "string") {
          callbacks.onDelta(chunk.delta);
        }
        break;
      case "start-step":
        callbacks.onStepStart?.();
        break;
      case "tool-input-start":
        if (typeof chunk.toolCallId === "string" && typeof chunk.toolName === "string") {
          callbacks.onToolStart?.({
            toolCallId: chunk.toolCallId,
            toolName: chunk.toolName,
          });
        }
        break;
      case "tool-input-available":
        if (typeof chunk.toolCallId === "string" && typeof chunk.toolName === "string") {
          callbacks.onToolInput?.({
            toolCallId: chunk.toolCallId,
            toolName: chunk.toolName,
            input: chunk.input,
          });
        }
        break;
      case "tool-output-available":
        if (typeof chunk.toolCallId === "string") {
          callbacks.onToolOutput?.({
            toolCallId: chunk.toolCallId,
            output: chunk.output,
          });
        }
        break;
      case "tool-output-error":
        if (typeof chunk.toolCallId === "string") {
          callbacks.onToolError?.({
            toolCallId: chunk.toolCallId,
            errorText: chunk.errorText,
          });
        }
        break;
      case "error":
        throw new Error(chunk.errorText ?? "An error occurred while streaming the AI response.");
      default:
        break;
    }
  }
}

export async function streamNemoChat(
  params: {
    messages: ChatMessageItem[];
    conversationId?: string | null;
    mode?: "chat" | "voice";
    signal?: AbortSignal;
  } & StreamChatCallbacks,
): Promise<void> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders({
    "Content-Type": "application/json",
    Accept: "text/event-stream",
  });

  const response = await expoFetch(`${baseUrl}/api/v1/ai/chat`, {
    method: "POST",
    headers,
    credentials: Platform.OS === "web" ? "include" : "omit",
    signal: params.signal,
    body: JSON.stringify({
      ...(params.conversationId ? { conversationId: params.conversationId } : {}),
      ...(params.mode ? { mode: params.mode } : {}),
      messages: params.messages.map((message) => ({
        role: message.role,
        content: message.text,
      })),
    }),
  });

  if (!response.ok) {
    const rawError = await response.text();
    let errorMessage = `AI request failed (${response.status})`;
    try {
      const parsed = JSON.parse(rawError) as ApiErrorBody;
      errorMessage = parsed.error?.message ?? parsed.message ?? errorMessage;
    } catch {
      if (rawError.trim()) errorMessage = rawError.trim();
    }
    throw new Error(errorMessage);
  }

  if (!response.body) {
    const fullText = await response.text();
    for (const block of fullText.split(/\r?\n\r?\n/)) {
      if (block.trim()) parseSseBlock(block, params);
    }
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? "";

      for (const block of blocks) {
        if (block.trim()) {
          parseSseBlock(block, params);
        }
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) {
      parseSseBlock(buffer, params);
    }
  } finally {
    reader.releaseLock();
  }
}

export async function transcribeVoiceAudio(uri: string): Promise<{ text: string }> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders();

  if (Platform.OS === "web") {
    const formData = new FormData();
    const blob = await fetch(uri).then((r) => r.blob());
    const ext = blob.type.includes("webm") ? "webm" : blob.type.includes("mp4") ? "m4a" : "wav";
    formData.append("file", blob, `voice-note.${ext}`);

    const response = await fetch(`${baseUrl}/api/v1/ai/transcribe`, {
      method: "POST",
      headers,
      body: formData,
      credentials: "include",
    });

    const text = await response.text();
    const data = text ? (JSON.parse(text) as unknown) : null;
    if (!response.ok) {
      const errObj = data as { error?: { message?: string }; message?: string } | null;
      throw new Error(
        errObj?.error?.message ?? errObj?.message ?? `Transcription failed (${response.status})`,
      );
    }
    return data as { text: string };
  }

  const lower = uri.toLowerCase();
  const ext = lower.endsWith(".wav")
    ? "wav"
    : lower.endsWith(".mp3")
      ? "mp3"
      : lower.endsWith(".webm")
        ? "webm"
        : "m4a";
  const mimeType =
    ext === "wav"
      ? "audio/wav"
      : ext === "mp3"
        ? "audio/mpeg"
        : ext === "webm"
          ? "audio/webm"
          : "audio/m4a";

  const formData = new FormData();
  formData.append("file", {
    uri,
    name: `voice-note.${ext}`,
    type: mimeType,
  } as unknown as Blob);

  return new Promise<{ text: string }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${baseUrl}/api/v1/ai/transcribe`);

    for (const [key, value] of Object.entries(headers)) {
      xhr.setRequestHeader(key, value);
    }

    xhr.onload = () => {
      let data: unknown = null;
      if (xhr.responseText) {
        try {
          data = JSON.parse(xhr.responseText) as unknown;
        } catch {
          reject(new Error(`Transcription failed (${xhr.status})`));
          return;
        }
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as { text: string });
      } else {
        const errObj = data as { error?: { message?: string }; message?: string } | null;
        reject(
          new Error(
            errObj?.error?.message ?? errObj?.message ?? `Transcription failed (${xhr.status})`,
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading voice recording."));
    };

    xhr.send(formData);
  });
}

export async function synthesizeSpeech(
  text: string,
  voice?:
    | "alloy"
    | "ash"
    | "ballad"
    | "coral"
    | "echo"
    | "fable"
    | "nova"
    | "onyx"
    | "sage"
    | "shimmer",
): Promise<{ audioBase64: string; mediaType: string }> {
  const baseUrl = getApiBaseUrl();
  const headers = await buildApiHeaders({ "Content-Type": "application/json" });

  const response = await fetch(`${baseUrl}/api/v1/ai/speak`, {
    method: "POST",
    headers,
    credentials: Platform.OS === "web" ? "include" : "omit",
    body: JSON.stringify({ text, ...(voice ? { voice } : {}) }),
  });

  const raw = await response.text();
  const data = raw ? (JSON.parse(raw) as unknown) : null;
  if (!response.ok) {
    const errObj = data as { error?: { message?: string }; message?: string } | null;
    throw new Error(
      errObj?.error?.message ?? errObj?.message ?? `Speech synthesis failed (${response.status})`,
    );
  }
  return data as { audioBase64: string; mediaType: string };
}

/**
 * Slices text cleanly on word boundaries according to normalized TTS playback progress (0..1).
 */
export function sliceWordsByProgress(text: string, progress: number): string {
  const trimmed = text.trim();
  if (!trimmed) return "";
  if (progress >= 0.99) return trimmed;
  if (progress <= 0) return "";
  const words = trimmed.split(/\s+/);
  const visibleCount = Math.max(1, Math.ceil(words.length * progress));
  return words.slice(0, visibleCount).join(" ");
}
