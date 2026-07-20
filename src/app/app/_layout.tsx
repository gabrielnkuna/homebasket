import { ThemeProvider } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import AppTabs from '@/components/app-tabs';
import { Colors, createNavigationTheme } from '@/constants/theme';
import OnboardingScreen from '@/features/home-basket/presentation/screens/onboarding-screen';
import { useHomeBasketStore } from '@/features/home-basket/presentation/use-home-basket-store';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { initializeAdsAsync } from '@/shared/ads';
import { initializeAnalyticsAsync } from '@/shared/analytics/analytics-service';
import { syncPendingItemsBadgeCountAsync } from '@/shared/notifications';
import { BrandHero, ScreenShell, SectionCard } from '@/shared/ui';

if (Platform.OS !== 'web') {
  void SplashScreen.preventAutoHideAsync();
}

export default function HomeBasketAppLayout() {
  const colorScheme = useColorScheme();
  const initialize = useHomeBasketStore((state) => state.initialize);
  const retryBootstrap = useHomeBasketStore((state) => state.retryBootstrap);
  const session = useHomeBasketStore((state) => state.session);
  const snapshot = useHomeBasketStore((state) => state.snapshot);
  const isReady = useHomeBasketStore((state) => state.isReady);
  const isBootstrapping = useHomeBasketStore((state) => state.isBootstrapping);
  const themeMode = colorScheme === 'dark' ? 'dark' : 'light';
  const pendingItemsCount =
    session && snapshot ? snapshot.items.filter((item) => item.status === 'pending').length : 0;

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (isReady || !isBootstrapping) {
      return;
    }

    const timeout = setTimeout(() => {
      const latestState = useHomeBasketStore.getState();

      if (!latestState.isReady && latestState.isBootstrapping) {
        void latestState.retryBootstrap();
      }
    }, 12000);

    return () => clearTimeout(timeout);
  }, [isBootstrapping, isReady]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const recoverIfBootstrapStalled = () => {
      const latestState = useHomeBasketStore.getState();

      if (!latestState.isReady && latestState.isBootstrapping) {
        void latestState.retryBootstrap();
        return;
      }

      if (!latestState.isReady) {
        void latestState.initialize();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        recoverIfBootstrapStalled();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', recoverIfBootstrapStalled);
    window.addEventListener('pageshow', recoverIfBootstrapStalled);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', recoverIfBootstrapStalled);
      window.removeEventListener('pageshow', recoverIfBootstrapStalled);
    };
  }, [retryBootstrap]);

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    const palette = Colors[themeMode];
    document.documentElement.style.backgroundColor = palette.background;
    document.documentElement.style.colorScheme = themeMode;
    document.body.style.backgroundColor = palette.background;
  }, [themeMode]);

  useEffect(() => {
    void initializeAdsAsync();
    void initializeAnalyticsAsync();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' && isReady && !isBootstrapping) {
      void SplashScreen.hideAsync();
    }
  }, [isBootstrapping, isReady]);

  useEffect(() => {
    if (!isReady || isBootstrapping) {
      return;
    }

    void syncPendingItemsBadgeCountAsync(pendingItemsCount);
  }, [isBootstrapping, isReady, pendingItemsCount]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemeProvider value={createNavigationTheme(themeMode)}>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        {!isReady || isBootstrapping ? (
          <BootstrapScreen />
        ) : session ? (
          <AppTabs />
        ) : (
          <OnboardingScreen />
        )}
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function BootstrapScreen() {
  const theme = useTheme();

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.nativeLoading, { backgroundColor: theme.background }]}>
        <ActivityIndicator
          accessibilityLabel="Loading Home Basket"
          color={theme.primary}
          size="small"
        />
      </View>
    );
  }

  return (
    <ScreenShell
      eyebrow="Home Basket"
      title="Opening your basket"
      headerArt={<BrandHero width={180} />}
      subtitle="Restoring this device and reconnecting to the household.">
      <SectionCard tone="muted">
        <View style={styles.loadingRow}>
          <ActivityIndicator
            accessibilityLabel="Loading Home Basket"
            color={theme.primary}
            size="small"
          />
          <Text style={[styles.loadingText, { color: theme.textMuted }]}>Loading your list...</Text>
        </View>
      </SectionCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  nativeLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
  },
});
