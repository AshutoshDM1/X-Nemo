import "../global.css";

import { useFonts } from "expo-font";
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as WebBrowser from "expo-web-browser";
import { HeroUINativeProvider } from "heroui-native";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AuthProvider, useAuth } from "@/modules/auth";

SplashScreen.preventAutoHideAsync();
WebBrowser.maybeCompleteAuthSession();

const AUTH_ROUTES = new Set(["index", "welcome", "login", "signup"]);

function RootLayoutNav({ colorScheme }: { colorScheme: ReturnType<typeof useColorScheme> }) {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  const topSegment = segments[0];
  const isAuthRoute = !topSegment || AUTH_ROUTES.has(topSegment);

  useEffect(() => {
    if (isLoading || !navigationState?.key) {
      return;
    }

    if (user && isAuthRoute) {
      router.replace("/dashboard");
      return;
    }

    SplashScreen.hideAsync().catch(() => {});
  }, [isAuthRoute, isLoading, navigationState?.key, router, user]);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#FFFFFF" },
          animation: "fade",
        }}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useFonts({
    SpaceGrotesk_400Regular: require("@/assets/fonts/SpaceGrotesk_400Regular.ttf"),
    SpaceGrotesk_500Medium: require("@/assets/fonts/SpaceGrotesk_500Medium.ttf"),
    SpaceGrotesk_600SemiBold: require("@/assets/fonts/SpaceGrotesk_600SemiBold.ttf"),
    SpaceGrotesk_700Bold: require("@/assets/fonts/SpaceGrotesk_700Bold.ttf"),
  });

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <AuthProvider>
          <RootLayoutNav colorScheme={colorScheme} />
        </AuthProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
