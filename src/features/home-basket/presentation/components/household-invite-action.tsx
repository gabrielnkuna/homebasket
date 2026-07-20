import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Share } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { HOME_BASKET_WEBSITE } from '@/shared/config/app-links';
import { ActionButton } from '@/shared/ui';

type HouseholdInviteActionProps = {
  householdName: string;
  inviteCode?: string | null;
  disabled?: boolean;
  onCreateInvite?: () => Promise<void>;
};

function buildInviteMessage(householdName: string, inviteCode: string) {
  return `Join my Home Basket household "${householdName}" with invite code ${inviteCode}. Open Home Basket, choose Join household, and enter that code. ${HOME_BASKET_WEBSITE}`;
}

export function HouseholdInviteAction({
  householdName,
  inviteCode,
  disabled = false,
  onCreateInvite,
}: HouseholdInviteActionProps) {
  const theme = useTheme();
  const [feedback, setFeedback] = React.useState<'copied' | 'shared' | null>(null);
  const feedbackTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(
    () => () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    },
    []
  );

  const showFeedback = React.useCallback((nextFeedback: 'copied' | 'shared') => {
    setFeedback(nextFeedback);

    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
    }

    feedbackTimerRef.current = setTimeout(() => setFeedback(null), 2400);
  }, []);

  const handlePress = React.useCallback(async () => {
    if (!inviteCode) {
      await onCreateInvite?.();
      return;
    }

    const message = buildInviteMessage(householdName, inviteCode);

    if (Platform.OS === 'web' && typeof navigator !== 'undefined') {
      try {
        if (navigator.share) {
          await navigator.share({
            title: `Join ${householdName}`,
            text: message,
            url: HOME_BASKET_WEBSITE,
          });
          showFeedback('shared');
          return;
        }

        await navigator.clipboard.writeText(message);
        showFeedback('copied');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }

    await Share.share({
      message,
      url: HOME_BASKET_WEBSITE,
      title: `Join ${householdName}`,
    });
    showFeedback('shared');
  }, [householdName, inviteCode, onCreateInvite, showFeedback]);

  const label = !inviteCode
    ? 'Create invite'
    : feedback === 'copied'
      ? 'Invite copied'
      : feedback === 'shared'
        ? 'Invite shared'
        : 'Share invite';

  return (
    <ActionButton
      label={label}
      tone="secondary"
      onPress={() => void handlePress()}
      disabled={disabled}
      icon={
        <Ionicons
          name={feedback ? 'checkmark-circle-outline' : 'share-social-outline'}
          size={18}
          color={theme.text}
        />
      }
    />
  );
}
