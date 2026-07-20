import React, { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Fonts, Radii, Shadows, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SectionCardProps = {
  title?: string;
  description?: string;
  tone?: 'default' | 'muted' | 'emphasis' | 'accent';
  icon?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function SectionCard({
  title,
  description,
  tone = 'default',
  icon,
  children,
  style,
}: SectionCardProps) {
  const theme = useTheme();

  const backgroundColor = {
    default: theme.surface,
    muted: theme.surfaceMuted,
    emphasis: theme.primarySoft,
    accent: theme.accentSoft,
  }[tone];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor: theme.border,
        },
        Shadows.card,
        style,
      ]}>
      {title ? (
        <View style={styles.header}>
          <View style={styles.titleRow}>
            {icon ? (
              <View style={[styles.icon, { backgroundColor: theme.surfaceMuted }]}>{icon}</View>
            ) : null}
            <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          </View>
          {description ? (
            <Text style={[styles.description, { color: theme.textMuted }]}>{description}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radii.large,
    padding: Spacing.five,
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontFamily: Fonts.rounded,
    fontSize: 22,
    fontWeight: '800',
  },
  description: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
});
