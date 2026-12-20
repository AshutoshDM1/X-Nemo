import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export type NotificationPreferencesInput = {
  notificationsEnabled: boolean;
  budgetReminders: boolean;
  goalReminders: boolean;
  spendingAlerts: boolean;
  monthlySummary: boolean;
};

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

export async function syncScheduledReminders(prefs: NotificationPreferencesInput): Promise<void> {
  if (Platform.OS === "web") return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  if (!prefs.notificationsEnabled) return;

  const granted = await requestNotificationPermissions();
  if (!granted) return;

  if (prefs.budgetReminders) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Monthly Budget Check-In",
        body: "Review your spending limits with Nemo to stay on track this month.",
        data: { route: "/(tabs)/transactions" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: 1,
        hour: 9,
        minute: 0,
      },
    });
  }

  if (prefs.goalReminders) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Savings Goal Reminder",
        body: "A small contribution today brings your savings target closer.",
        data: { route: "/(tabs)/transactions" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1,
        hour: 10,
        minute: 0,
      },
    });
  }

  if (prefs.monthlySummary) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Your Monthly Financial Summary",
        body: "See how your income, expenses, and savings added up this month.",
        data: { route: "/(tabs)/dashboard" },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: 28,
        hour: 18,
        minute: 0,
      },
    });
  }
}

export async function presentLocalNotificationPopup(notification: {
  title: string;
  body: string;
  route?: string | null;
}): Promise<void> {
  if (Platform.OS === "web") return;
  const granted = await requestNotificationPermissions();
  if (!granted) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: notification.title,
      body: notification.body,
      data: { route: notification.route ?? "/notifications" },
    },
    trigger: null,
  });
}

export async function triggerSpendingAlertNotification(alert: {
  category: string;
  percent: number;
  isOverBudget: boolean;
}): Promise<void> {
  const label = alert.category === "overall" ? "monthly" : alert.category;
  await presentLocalNotificationPopup({
    title: alert.isOverBudget ? `Over ${label} budget!` : `${label} budget at ${alert.percent}%`,
    body: alert.isOverBudget
      ? `You've exceeded your ${label} budget limit. Tap to review.`
      : `You've used ${alert.percent}% of your ${label} budget this month.`,
    route: "/(tabs)/transactions",
  });
}
