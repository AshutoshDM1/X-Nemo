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
import { HeroUINativeProvider, Spinner } from "heroui-native";
import { useEffect, useRef } from "react";
import { Platform, StyleSheet, useColorScheme, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { syncExpoPushToken, syncScheduledReminders } from "@/lib/notifications";
import { AuthProvider, useAuth } from "@/modules/auth";
import { NotificationPopup, useNotificationsStore } from "@/modules/notifications";
import { useOnboardingStore } from "@/modules/onboarding";
import { getUserPreferences } from "@/modules/settings/api/user.api";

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
  const pendingNotificationRef = useRef<{ route: string; notificationId?: string } | null>(null);
  const hasSyncedPushRef = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "web") {
      void Notifications.getLastNotificationResponseAsync().then((response) => {
        const data = response?.notification.request.content.data;
        const targetRoute = data?.route;
        if (typeof targetRoute === "string" && targetRoute.startsWith("/")) {
          pendingNotificationRef.current = {
            route: targetRoute,
            notificationId:
              typeof data?.notificationId === "string" ? data.notificationId : undefined,
          };
        }
      });
    }

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (typeof data?.notificationId === "string") {
        void useNotificationsStore.getState().markAsRead(data.notificationId);
      }
      const targetRoute = data?.route;
      if (typeof targetRoute === "string" && targetRoute.startsWith("/")) {
        router.push(targetRoute as Href);
      }
    });
    return () => subscription.remove();
  }, [router]);

  useEffect(() => {
    if (!user) {
      hasSyncedPushRef.current = false;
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
    if (!user || !hasLoaded || profile?.onboardingCompleted !== true || hasSyncedPushRef.current) {
      return;
    }
    hasSyncedPushRef.current = true;
    void getUserPreferences()
      .then(async (prefs) => {
        await syncScheduledReminders(prefs);
        if (prefs.notificationsEnabled) {
          await syncExpoPushToken(prefs.expoPushToken);
        }
      })
      .catch(() => {});
  }, [hasLoaded, profile?.onboardingCompleted, user]);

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

    if (isOnboardingCompleted && pendingNotificationRef.current) {
      const pending = pendingNotificationRef.current;
      pendingNotificationRef.current = null;
      if (pending.notificationId) {
        void useNotificationsStore.getState().markAsRead(pending.notificationId);
      }
      router.push(pending.route as Href);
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

  const isOnboardingCompleted = profile?.onboardingCompleted === true;
  const isAuthReady = !isLoading && Boolean(navigationState?.key);

  // Synchronously detect when the active route is not permitted for the current
  // auth/onboarding state so restricted screens never flash before redirect runs.
  const isWaitingForProfile = Boolean(user) && !hasLoaded;
  const isRedirectingUnauth = isAuthReady && !user && !isAuthRoute;
  const isRedirectingToOnboarding =
    isAuthReady && Boolean(user) && hasLoaded && !isOnboardingCompleted && !isOnboardingRoute;
  const isRedirectingToDashboard =
    isAuthReady && Boolean(user) && hasLoaded && isOnboardingCompleted && isAuthRoute;

  const isRouteBlocked =
    !isAuthReady ||
    isWaitingForProfile ||
    isRedirectingUnauth ||
    isRedirectingToOnboarding ||
    isRedirectingToDashboard;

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
      {isRouteBlocked ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
          ]}
        >
          <Spinner size="lg" />
        </View>
      ) : null}
      <NotificationPopup />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular: require("@/assets/fonts/PlusJakartaSans_400Regular.ttf"),
    PlusJakartaSans_500Medium: require("@/assets/fonts/PlusJakartaSans_500Medium.ttf"),
    PlusJakartaSans_600SemiBold: require("@/assets/fonts/PlusJakartaSans_600SemiBold.ttf"),
    PlusJakartaSans_700Bold: require("@/assets/fonts/PlusJakartaSans_700Bold.ttf"),
  });

  if (!fontsLoaded && !fontError) {
    return null;
  }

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
