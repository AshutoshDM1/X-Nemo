import { create } from "zustand";
import { presentLocalNotificationPopup } from "@/lib/notifications";
import {
  type AppNotification,
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../api/notifications.api";

type NotificationsState = {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  hasLoaded: boolean;
  activePopup: AppNotification | null;
  seenIds: Record<string, true>;
  refreshNotifications: (options?: { popupNew?: boolean }) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  enqueuePopups: (items: AppNotification[]) => void;
  dismissPopup: () => void;
  reset: () => void;
};

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  hasLoaded: false,
  activePopup: null,
  seenIds: {},

  refreshNotifications: async (options) => {
    set({ isLoading: true });
    try {
      const data = await listNotifications();
      const prevSeen = get().seenIds;
      const hadLoaded = get().hasLoaded;
      const nextSeen: Record<string, true> = { ...prevSeen };

      let newestUnread: AppNotification | null = null;
      for (const item of data.notifications) {
        if (!prevSeen[item.id] && !item.isRead && !newestUnread) {
          newestUnread = item;
        }
        nextSeen[item.id] = true;
      }

      set({
        notifications: data.notifications,
        unreadCount: data.unreadCount,
        hasLoaded: true,
        seenIds: nextSeen,
        isLoading: false,
      });

      if (options?.popupNew && hadLoaded && newestUnread) {
        get().enqueuePopups([newestUnread]);
      }
    } catch {
      set({ isLoading: false });
    }
  },

  markAsRead: async (id) => {
    const prev = get().notifications;
    const prevCount = get().unreadCount;
    const target = prev.find((n) => n.id === id);

    if (target && !target.isRead) {
      set({
        notifications: prev.map((n) =>
          n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n,
        ),
        unreadCount: Math.max(0, prevCount - 1),
      });
    }

    try {
      const res = await markNotificationRead(id);
      set((state) => ({
        notifications: state.notifications.map((n) => (n.id === id ? res.notification : n)),
        unreadCount: res.unreadCount,
      }));
    } catch {
      set({ notifications: prev, unreadCount: prevCount });
    }
  },

  markAllAsRead: async () => {
    const prev = get().notifications;
    const prevCount = get().unreadCount;
    const now = new Date().toISOString();

    set({
      notifications: prev.map((n) => (n.isRead ? n : { ...n, isRead: true, readAt: now })),
      unreadCount: 0,
    });

    try {
      const res = await markAllNotificationsRead();
      set({ unreadCount: res.unreadCount });
    } catch {
      set({ notifications: prev, unreadCount: prevCount });
    }
  },

  removeNotification: async (id) => {
    const prev = get().notifications;
    const prevCount = get().unreadCount;
    const target = prev.find((n) => n.id === id);

    set({
      notifications: prev.filter((n) => n.id !== id),
      unreadCount: target && !target.isRead ? Math.max(0, prevCount - 1) : prevCount,
    });

    try {
      const res = await deleteNotification(id);
      set({ unreadCount: res.unreadCount });
    } catch {
      set({ notifications: prev, unreadCount: prevCount });
    }
  },

  enqueuePopups: (items) => {
    if (items.length === 0) return;
    const first = items[0];
    set((state) => {
      const nextSeen = { ...state.seenIds };
      for (const item of items) {
        nextSeen[item.id] = true;
      }
      const existingIds = new Set(state.notifications.map((n) => n.id));
      const newItems = items.filter((item) => !existingIds.has(item.id));
      return {
        notifications: [...newItems, ...state.notifications],
        unreadCount: state.unreadCount + newItems.filter((n) => !n.isRead).length,
        seenIds: nextSeen,
        activePopup: first,
      };
    });

    void presentLocalNotificationPopup({
      title: first.title,
      body: first.body,
      route: first.route ?? "/notifications",
    });
  },

  dismissPopup: () => set({ activePopup: null }),

  reset: () =>
    set({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      hasLoaded: false,
      activePopup: null,
      seenIds: {},
    }),
}));
