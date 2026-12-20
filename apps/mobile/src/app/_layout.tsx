import "../global.css";

import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import {
  DarkTheme,
  DefaultTheme,
  type Href,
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
import { NotificationPopup, useNotificationsStore } from "@/modules/notifications";
import { useOnboardingStore } from "@/modules/onboarding";

SplashScreen.preventAutoHideAsync();
WebBrowser.maybeCompleteAuthSession();

const AUTH_ROUTES = new Set(["index", "welcome", "login", "signup"]);

function RootLayoutNav({ colorScheme }: { colorScheme: ReturnType<typeof useColorScheme> }) {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  const {
    profile,
    hasLoaded,
    isLoading: isProfileLoading,
    loadProfile,
    reset,
  } = useOnboardingStore();

  const topSegment = segments[0];
  const isAuthRoute = !topSegment || AUTH_ROUTES.has(topSegment);
  const isOnboardingRoute = topSegment === "onboarding";

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const targetRoute = response.notification.request.content.data?.route;
      if (typeof targetRoute === "string" && targetRoute.startsWith("/")) {
        router.push(targetRoute as Href);
      }
    });
    return () => subscription.remove();
  }, [router]);

  useEffect(() => {
    if (!user) {
      reset();
      useNotificationsStore.getState().reset();
      return;
    }
    if (!hasLoaded && !isProfileLoading) {
      void loadProfile();
    }
    void useNotificationsStore.getState().refreshNotifications();
  }, [hasLoaded, isProfileLoading, loadProfile, reset, user]);

  useEffect(() => {
    if (isLoading || !navigationState?.key) {
      return;
    }

    if (!user) {
      if (!isAuthRoute) {
        router.replace("/");
        return;
      }
      SplashScreen.hideAsync().catch(() => {});
      return;
    }

    if (!hasLoaded) {
      return;
    }

    const isOnboardingCompleted = profile?.onboardingCompleted === true;
    if (!isOnboardingCompleted) {
      if (!isOnboardingRoute) {
        router.replace("/onboarding" as Href);
        return;
      }
    } else if (isAuthRoute) {
      router.replace("/dashboard");
      return;
    }

    SplashScreen.hideAsync().catch(() => {});
  }, [
    hasLoaded,
    isAuthRoute,
    isLoading,
    isOnboardingRoute,
    navigationState?.key,
    profile,
    router,
    user,
  ]);

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#FFFFFF" },
          animation: "slide_from_right",
        }}
      />
      <NotificationPopup />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  useFonts({
    PlusJakartaSans_400Regular: require("@/assets/fonts/PlusJakartaSans_400Regular.ttf"),
    PlusJakartaSans_500Medium: require("@/assets/fonts/PlusJakartaSans_500Medium.ttf"),
    PlusJakartaSans_600SemiBold: require("@/assets/fonts/PlusJakartaSans_600SemiBold.ttf"),
    PlusJakartaSans_700Bold: require("@/assets/fonts/PlusJakartaSans_700Bold.ttf"),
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
