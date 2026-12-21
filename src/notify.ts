import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { MainUpdate } from "./mainUpdates";

// First notification after this many seconds, then one every GAP_MINUTES.
const FIRST_DELAY_SECONDS = 5;
const GAP_MINUTES = 60;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function scheduleUpdateNotifications(updates: MainUpdate[]) {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("updates", {
        name: "Campus updates",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return;

    // Cancel first, so opening the app again never stacks up duplicates.
    await Notifications.cancelAllScheduledNotificationsAsync();

    for (let i = 0; i < updates.length; i++) {
      const u = updates[i];
      await Notifications.scheduleNotificationAsync({
        content: { title: `${u.category}: ${u.title}`, body: u.text, data: { updateId: u.id } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: FIRST_DELAY_SECONDS + i * GAP_MINUTES * 60,
          channelId: "updates",
        },
      });
    }
  } catch (e) {
    console.warn("notifications not available:", e);
  }
}
