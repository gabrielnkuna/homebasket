export async function initializeAnalyticsAsync() {
  return false;
}

export function trackPageView(_path: string) {}

export function trackAnalyticsEvent(_name: string, _parameters?: Record<string, string | number>) {}
