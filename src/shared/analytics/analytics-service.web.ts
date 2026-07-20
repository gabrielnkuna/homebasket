import {
  Analytics,
  getAnalytics,
  isSupported,
  logEvent,
} from 'firebase/analytics';

import { getFirebaseApp } from '@/features/home-basket/infrastructure/firebase/firebase-config';

let analytics: Analytics | null = null;
let initializationPromise: Promise<boolean> | null = null;

export async function initializeAnalyticsAsync() {
  if (analytics) {
    return true;
  }

  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    const app = getFirebaseApp();

    if (!app || !(await isSupported())) {
      return false;
    }

    analytics = getAnalytics(app);
    return true;
  })().catch(() => false);

  return initializationPromise;
}

export function trackPageView(path: string) {
  void initializeAnalyticsAsync().then((isReady) => {
    if (!isReady || !analytics || typeof window === 'undefined') {
      return;
    }

    logEvent(analytics, 'page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: path,
    });
  });
}

export function trackAnalyticsEvent(
  name: string,
  parameters?: Record<string, string | number>
) {
  void initializeAnalyticsAsync().then((isReady) => {
    if (isReady && analytics) {
      logEvent(analytics, name, parameters);
    }
  });
}
