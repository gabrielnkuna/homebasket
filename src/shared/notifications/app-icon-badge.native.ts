import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

const ANDROID_BASKET_BADGE_CHANNEL_ID = 'basket-status-v2';
const ANDROID_BASKET_STATUS_NOTIFICATION_ID = 'home-basket-pending-items-status';
const BASKET_STATUS_NOTIFICATION_KIND = 'home-basket-pending-items';

let badgePermissionRequestedThisSession = false;
let lastBadgeDebugState = {
  badgeCount: 0,
  reportedBadgeCount: 0,
  directBadgeSet: false,
  statusNotificationActive: false,
  permissionGranted: false,
  channelReady: false,
  platform: Platform.OS,
  updatedAt: '',
};

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isBasketStatusNotification =
      notification.request.content.data?.kind === BASKET_STATUS_NOTIFICATION_KIND;

    return {
      shouldShowBanner: !isBasketStatusNotification,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: true,
      priority: isBasketStatusNotification
        ? Notifications.AndroidNotificationPriority.MIN
        : Notifications.AndroidNotificationPriority.DEFAULT,
    };
  },
});

function normalizeBadgeCount(count: number) {
  if (!Number.isFinite(count) || count <= 0) {
    return 0;
  }

  return Math.floor(count);
}

async function ensureAndroidBadgeChannelAsync() {
  if (Platform.OS !== 'android') {
    return false;
  }

  await Notifications.setNotificationChannelAsync(ANDROID_BASKET_BADGE_CHANNEL_ID, {
    name: 'Shopping list status',
    description: 'Shows the number of Home Basket items still to buy.',
    importance: Notifications.AndroidImportance.LOW,
    showBadge: true,
    enableVibrate: false,
    sound: null,
  });

  return true;
}

async function ensureBadgePermissionAsync() {
  if (Platform.OS === 'android') {
    lastBadgeDebugState = {
      ...lastBadgeDebugState,
      channelReady: await ensureAndroidBadgeChannelAsync(),
    };

    const currentPermissions = await Notifications.getPermissionsAsync();

    if (currentPermissions.granted) {
      lastBadgeDebugState = {
        ...lastBadgeDebugState,
        permissionGranted: true,
      };
      return true;
    }

    if (badgePermissionRequestedThisSession) {
      return false;
    }

    badgePermissionRequestedThisSession = true;

    const requestedPermissions = await Notifications.requestPermissionsAsync();
    lastBadgeDebugState = {
      ...lastBadgeDebugState,
      permissionGranted: requestedPermissions.granted,
    };
    return requestedPermissions.granted;
  }

  if (Platform.OS !== 'ios') {
    return true;
  }

  const currentPermissions = await Notifications.getPermissionsAsync();

  if (currentPermissions.granted || currentPermissions.ios?.allowsBadge) {
    lastBadgeDebugState = {
      ...lastBadgeDebugState,
      permissionGranted: true,
    };
    return true;
  }

  if (badgePermissionRequestedThisSession) {
    return false;
  }

  badgePermissionRequestedThisSession = true;

  const requestedPermissions = await Notifications.requestPermissionsAsync({
    ios: {
      allowAlert: false,
      allowBadge: true,
      allowSound: false,
    },
  });

  lastBadgeDebugState = {
    ...lastBadgeDebugState,
    permissionGranted: requestedPermissions.granted || Boolean(requestedPermissions.ios?.allowsBadge),
  };

  return requestedPermissions.granted || Boolean(requestedPermissions.ios?.allowsBadge);
}

async function setAndroidStatusNotificationAsync(badgeCount: number) {
  if (Platform.OS !== 'android') {
    return false;
  }

  if (badgeCount <= 0) {
    await Notifications.dismissNotificationAsync(ANDROID_BASKET_STATUS_NOTIFICATION_ID).catch(
      () => undefined
    );
    return false;
  }

  await Notifications.scheduleNotificationAsync({
    identifier: ANDROID_BASKET_STATUS_NOTIFICATION_ID,
    content: {
      title: 'Home Basket',
      body:
        badgeCount === 1
          ? '1 item is still to buy'
          : `${badgeCount} items are still to buy`,
      badge: badgeCount,
      data: { kind: BASKET_STATUS_NOTIFICATION_KIND },
      sound: false,
      sticky: true,
      autoDismiss: false,
      priority: Notifications.AndroidNotificationPriority.MIN,
      color: '#1A4731',
    },
    trigger: { channelId: ANDROID_BASKET_BADGE_CHANNEL_ID },
  });

  return true;
}

export async function syncPendingItemsBadgeCountAsync(pendingItemsCount: number) {
  const badgeCount = normalizeBadgeCount(pendingItemsCount);

  try {
    lastBadgeDebugState = {
      badgeCount,
      reportedBadgeCount: 0,
      directBadgeSet: false,
      statusNotificationActive: false,
      permissionGranted: badgeCount <= 0,
      channelReady: Platform.OS !== 'android',
      platform: Platform.OS,
      updatedAt: new Date().toISOString(),
    };

    if (badgeCount > 0) {
      const canSetBadge = await ensureBadgePermissionAsync();

      if (!canSetBadge) {
        return false;
      }
    } else if (Platform.OS === 'android') {
      await ensureAndroidBadgeChannelAsync();
    }

    const directBadgeSet = await Notifications.setBadgeCountAsync(badgeCount);
    const statusNotificationActive = await setAndroidStatusNotificationAsync(badgeCount);
    const reportedBadgeCount = await Notifications.getBadgeCountAsync();
    lastBadgeDebugState = {
      ...lastBadgeDebugState,
      directBadgeSet,
      statusNotificationActive,
      reportedBadgeCount,
    };

    return directBadgeSet || statusNotificationActive;
  } catch (error) {
    if (__DEV__) {
      console.warn('Home Basket could not update the app icon badge.', error);
    }

    return false;
  }
}

export async function getAppIconBadgeDebugInfoAsync(pendingItemsCount: number) {
  const result = await syncPendingItemsBadgeCountAsync(pendingItemsCount);
  const currentPermissions = await Notifications.getPermissionsAsync();
  const androidChannel =
    Platform.OS === 'android'
      ? await Notifications.getNotificationChannelAsync(ANDROID_BASKET_BADGE_CHANNEL_ID)
      : null;
  const presentedNotifications =
    Platform.OS === 'android' ? await Notifications.getPresentedNotificationsAsync() : [];
  const statusNotificationActive = presentedNotifications.some(
    (notification) => notification.request.identifier === ANDROID_BASKET_STATUS_NOTIFICATION_ID
  );

  return {
    ...lastBadgeDebugState,
    statusNotificationActive:
      Platform.OS === 'android'
        ? statusNotificationActive || lastBadgeDebugState.statusNotificationActive
        : false,
    result,
    permissionStatus: currentPermissions.status,
    androidImportance: androidChannel?.importance ?? null,
    androidShowBadge: androidChannel?.showBadge ?? null,
  };
}
