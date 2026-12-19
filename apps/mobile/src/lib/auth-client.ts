import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { getApiBaseUrl } from "@/config/env";

export const authClient = createAuthClient({
  baseURL: getApiBaseUrl(),
  fetchOptions: {
    credentials: "include",
  },
  plugins:
    Platform.OS === "web"
      ? []
      : [
          expoClient({
            scheme: "nemo",
            storagePrefix: "nemo",
            storage: SecureStore,
          }),
        ],
});
