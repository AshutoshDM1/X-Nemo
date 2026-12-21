import { db, eq, userPreferences } from "../../db/index.js";

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";

export type ExpoPushPayload = {
  userId: string;
  token: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

type ExpoPushTicketResponse = {
  data?:
    | {
        status?: "ok" | "error";
        message?: string;
        details?: {
          error?: string;
        };
      }
    | Array<{
        status?: "ok" | "error";
        message?: string;
        details?: {
          error?: string;
        };
      }>;
};

export function isValidExpoPushToken(token: string): boolean {
  return /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token.trim());
}

export async function sendExpoPushNotification(payload: ExpoPushPayload): Promise<void> {
  const token = payload.token.trim();
  if (!isValidExpoPushToken(token)) {
    return;
  }

  try {
    const response = await fetch(EXPO_PUSH_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: token,
        title: payload.title,
        body: payload.body,
        data: payload.data ?? {},
        sound: "default",
        priority: "high",
        channelId: "default",
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(`Expo push request failed with status ${response.status}`);
      return;
    }

    const result = (await response.json()) as ExpoPushTicketResponse;
    const ticket = Array.isArray(result.data) ? result.data[0] : result.data;

    if (ticket?.status === "error") {
      console.error("Expo push ticket error:", ticket.message, ticket.details);
      if (ticket.details?.error === "DeviceNotRegistered") {
        await db
          .update(userPreferences)
          .set({ expoPushToken: null, updatedAt: new Date() })
          .where(eq(userPreferences.userId, payload.userId));
      }
    }
  } catch (error) {
    console.error("Failed to send Expo push notification:", error);
  }
}
