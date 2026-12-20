import { type Href, useFocusEffect, useRouter } from "expo-router";
import { Button, PressableFeedback, Spinner } from "heroui-native";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, Bell, BellRing, Trash9 } from "reicon-react-native";
import type { AppNotification } from "../api/notifications.api";
import { useNotificationsStore } from "../store/notifications.store";

const THEME_CARD_COLORS = ["#FCEBFF", "#E7FAEE", "#EAF2FF", "#FFF8D6"] as const;

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getCardBackground(item: AppNotification, index: number): string {
  if (item.isRead) {
    return "#F5F5F7";
  }
  if (item.tone === "warning") return "#FCEBFF";
  if (item.tone === "positive") return "#E7FAEE";
  return THEME_CARD_COLORS[index % THEME_CARD_COLORS.length];
}

export function NotificationsInboxScreen() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotificationsStore();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useFocusEffect(
    useCallback(() => {
      void refreshNotifications();
    }, [refreshNotifications]),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/dashboard");
  };

  const handlePressNotification = (item: AppNotification) => {
    if (!item.isRead) {
      void markAsRead(item.id);
    }
    if (item.route?.startsWith("/")) {
      router.push(item.route as Href);
    }
  };

  const visibleItems = filter === "unread" ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top"]}>
      {/* Top Bar */}
      <View className="flex-row items-center justify-between bg-white px-5 pt-2 pb-3">
        <View className="flex-row items-center gap-3">
          <Button
            isIconOnly
            variant="secondary"
            size="sm"
            onPress={handleBack}
            accessibilityLabel="Back"
            className="h-10 w-10 rounded-full bg-[#F3F4F6]"
          >
            <ArrowLeft size={18} color="#111827" />
          </Button>
          <View>
            <Text className="font-sans text-[22px] font-bold tracking-tight text-[#111827]">
              Notifications
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => router.push("/settings/notifications")}
          accessibilityRole="button"
          accessibilityLabel="Notification settings"
          className="h-10 w-10 items-center justify-center rounded-full bg-[#F3F4F6] active:opacity-75"
        >
          <BellRing size={18} color="#111827" />
        </Pressable>
      </View>

      {/* Filter Pills + Mark all read */}
      <View className="flex-row items-center justify-between gap-2 px-5 pb-3">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => setFilter("all")}
            className={`rounded-full px-4 py-1.5 ${
              filter === "all" ? "bg-[#111827]" : "bg-[#F3F4F6]"
            }`}
          >
            <Text
              className={`font-sans text-[12.5px] font-semibold ${
                filter === "all" ? "text-white" : "text-[#4B5563]"
              }`}
            >
              All ({notifications.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFilter("unread")}
            className={`rounded-full px-4 py-1.5 ${
              filter === "unread" ? "bg-[#111827]" : "bg-[#F3F4F6]"
            }`}
          >
            <Text
              className={`font-sans text-[12.5px] font-semibold ${
                filter === "unread" ? "text-white" : "text-[#4B5563]"
              }`}
            >
              Unread ({unreadCount})
            </Text>
          </Pressable>
        </View>

        {unreadCount > 0 ? (
          <Pressable
            onPress={() => void markAllAsRead()}
            className="rounded-full bg-[#111827] px-3.5 py-1.5 active:opacity-75"
          >
            <Text className="font-sans text-[12px] font-semibold text-white">Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{ gap: 10, paddingTop: 4, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && notifications.length > 0}
            onRefresh={() => void refreshNotifications()}
          />
        }
      >
        {isLoading && notifications.length === 0 ? (
          <View className="items-center justify-center py-20">
            <Spinner size="lg" />
            <Text className="font-sans mt-3 text-[13px] text-[#6B7280]">
              Loading notifications...
            </Text>
          </View>
        ) : visibleItems.length === 0 ? (
          <View className="items-center justify-center rounded-3xl bg-[#F5F5F7] px-6 py-14">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-[#DCEBFF]">
              <Bell size={24} color="#111827" />
            </View>
            <Text className="font-sans mt-4 text-[16px] font-bold text-[#111827]">
              {filter === "unread" ? "All caught up!" : "No notifications yet"}
            </Text>
            <Text className="font-sans mt-1 text-center text-[13px] leading-5 text-[#6B7280]">
              {filter === "unread"
                ? "You have no unread notifications right now."
                : "Budget alerts, goal milestones, and statement updates will appear here."}
            </Text>
          </View>
        ) : (
          visibleItems.map((item, index) => {
            const cardBg = getCardBackground(item, index);
            return (
              <PressableFeedback
                key={item.id}
                onPress={() => handlePressNotification(item)}
                style={{ backgroundColor: cardBg }}
                className={`overflow-hidden rounded-3xl px-4 py-3.5 ${
                  item.isRead ? "" : "border border-black/5"
                }`}
              >
                <PressableFeedback.Highlight />
                <View className="gap-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-1 flex-row items-center gap-2">
                      {!item.isRead ? <View className="h-2 w-2 rounded-full bg-[#EB3B3B]" /> : null}
                      <Text
                        numberOfLines={1}
                        className={`font-sans flex-1 text-[14.5px] ${
                          item.isRead ? "font-semibold text-[#374151]" : "font-bold text-[#111827]"
                        }`}
                      >
                        {item.title}
                      </Text>
                    </View>
                    <Text className="font-sans text-[11px] font-medium text-[#6B7280]">
                      {formatRelativeTime(item.createdAt)}
                    </Text>
                  </View>

                  <Text className="font-sans text-[13px] leading-4 text-[#4B5563]">
                    {item.body}
                  </Text>

                  <View className="mt-1.5 flex-row items-center justify-between">
                    {!item.isRead ? (
                      <Pressable
                        onPress={(e) => {
                          e.stopPropagation();
                          void markAsRead(item.id);
                        }}
                        hitSlop={8}
                        className="rounded-full bg-[#111827] px-3 py-1"
                      >
                        <Text className="font-sans text-[11px] font-semibold text-white">
                          Mark as read
                        </Text>
                      </Pressable>
                    ) : (
                      <View />
                    )}

                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        void removeNotification(item.id);
                      }}
                      hitSlop={8}
                      accessibilityLabel={`Delete notification ${item.title}`}
                      className="p-1"
                    >
                      <Trash9 size={14} color="#9CA3AF" />
                    </Pressable>
                  </View>
                </View>
              </PressableFeedback>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
