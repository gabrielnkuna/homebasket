import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Alert, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Fonts, Radii, Spacing } from '@/constants/theme';
import {
  reminderCadences,
} from '@/features/home-basket/domain/models';
import { buildHouseholdScreenModel } from '@/features/home-basket/presentation/selectors';
import { HouseholdInviteAction } from '@/features/home-basket/presentation/components/household-invite-action';
import { useHomeBasketStore } from '@/features/home-basket/presentation/use-home-basket-store';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency, formatCurrencyInputValue } from '@/shared/format/currency';
import { formatLongDate } from '@/shared/format/date';
import {
  getDeviceCurrencyCode,
  getSuggestedCurrencyCodes,
} from '@/shared/locale/currency-preferences';
import {
  getHomeBasketAbsoluteUrl,
  HOME_BASKET_ROUTES,
} from '@/shared/config/app-links';
import {
  ActionButton,
  CurrencySelector,
  MessageBanner,
  MetricCard,
  PillButton,
  ScreenShell,
  SectionCard,
} from '@/shared/ui';
import { openAdsPrivacyOptions, supportsAdsPrivacyOptions } from '@/shared/ads';
import { getAppIconBadgeDebugInfoAsync } from '@/shared/notifications';

export default function HouseholdScreen() {
  const theme = useTheme();
  const router = useRouter();
  const snapshot = useHomeBasketStore((state) => state.snapshot);
  const authSession = useHomeBasketStore((state) => state.authSession);
  const session = useHomeBasketStore((state) => state.session);
  const selectedMemberId = useHomeBasketStore((state) => state.selectedMemberId);
  const setSelectedMember = useHomeBasketStore((state) => state.setSelectedMember);
  const syncMode = useHomeBasketStore((state) => state.syncMode);
  const invite = useHomeBasketStore((state) => state.invite);
  const linkAccountDraft = useHomeBasketStore((state) => state.linkAccountDraft);
  const reminderDraft = useHomeBasketStore((state) => state.reminderDraft);
  const createInvite = useHomeBasketStore((state) => state.createInvite);
  const updateLinkAccountDraft = useHomeBasketStore((state) => state.updateLinkAccountDraft);
  const updateReminderDraft = useHomeBasketStore((state) => state.updateReminderDraft);
  const linkAccount = useHomeBasketStore((state) => state.linkAccount);
  const createReminder = useHomeBasketStore((state) => state.createReminder);
  const addReminderToBasket = useHomeBasketStore((state) => state.addReminderToBasket);
  const deleteReminder = useHomeBasketStore((state) => state.deleteReminder);
  const saveCurrencyCode = useHomeBasketStore((state) => state.saveCurrencyCode);
  const saveBudgetCycleAnchorDay = useHomeBasketStore((state) => state.saveBudgetCycleAnchorDay);
  const saveMonthlyBudget = useHomeBasketStore((state) => state.saveMonthlyBudget);
  const transferOwnership = useHomeBasketStore((state) => state.transferOwnership);
  const removeMember = useHomeBasketStore((state) => state.removeMember);
  const sendPasswordReset = useHomeBasketStore((state) => state.sendPasswordReset);
  const sendVerificationEmail = useHomeBasketStore((state) => state.sendVerificationEmail);
  const refreshAccountStatus = useHomeBasketStore((state) => state.refreshAccountStatus);
  const signOut = useHomeBasketStore((state) => state.signOut);
  const isSaving = useHomeBasketStore((state) => state.isSaving);
  const error = useHomeBasketStore((state) => state.error);
  const notice = useHomeBasketStore((state) => state.notice);
  const detectedCurrencyCode = getDeviceCurrencyCode();
  const budgetCycleAnchorDay = snapshot?.household.budgetCycleAnchorDay ?? 25;
  const [budgetCycleAnchorDayInput, setBudgetCycleAnchorDayInput] = React.useState(
    String(budgetCycleAnchorDay)
  );
  const [currencyCodeInput, setCurrencyCodeInput] = React.useState(
    snapshot?.household.currencyCode ?? detectedCurrencyCode ?? 'USD'
  );
  const [monthlyBudgetInput, setMonthlyBudgetInput] = React.useState(
    snapshot?.household.monthlyBudgetCents
      ? formatCurrencyInputValue(snapshot.household.monthlyBudgetCents)
      : ''
  );
  const [isOpeningAdChoices, setIsOpeningAdChoices] = React.useState(false);
  const [badgeDebugInfo, setBadgeDebugInfo] = React.useState<string | null>(null);
  const [isCheckingBadge, setIsCheckingBadge] = React.useState(false);
  const [memberBeingRemovedId, setMemberBeingRemovedId] = React.useState<string | null>(null);
  const handleOpenAdChoices = React.useCallback(async () => {
    setIsOpeningAdChoices(true);

    try {
      await openAdsPrivacyOptions();
    } finally {
      setIsOpeningAdChoices(false);
    }
  }, []);
  const handleCheckBadge = React.useCallback(async () => {
    if (!snapshot) {
      return;
    }

    setIsCheckingBadge(true);

    try {
      const pendingItemsCount = snapshot.items.filter((item) => item.status === 'pending').length;
      const info = await getAppIconBadgeDebugInfoAsync(pendingItemsCount);
      setBadgeDebugInfo(
        [
          `Pending items: ${info.badgeCount}`,
          `Permission: ${info.permissionStatus}`,
          `API result: ${info.result ? 'accepted' : 'not accepted'}`,
          `Native API count: ${info.reportedBadgeCount}`,
          `Direct badge: ${info.directBadgeSet ? 'yes' : 'no'}`,
          `Android status notification: ${info.statusNotificationActive ? 'active' : 'not active'}`,
          `Android channel badge: ${info.androidShowBadge === null ? 'n/a' : info.androidShowBadge ? 'yes' : 'no'}`,
          `Updated: ${info.updatedAt || 'n/a'}`,
        ].join('\n')
      );
    } finally {
      setIsCheckingBadge(false);
    }
  }, [snapshot]);
  const handleTransferOwnership = React.useCallback(
    (memberId: string) => {
      void transferOwnership(memberId);
    },
    [transferOwnership]
  );
  const handleRemoveMember = React.useCallback(
    (memberId: string, memberName: string) => {
      const remove = async () => {
        setMemberBeingRemovedId(memberId);

        try {
          await removeMember(memberId);
        } finally {
          setMemberBeingRemovedId(null);
        }
      };
      const message = `${memberName} will lose access to this household and its shared basket.`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (window.confirm(`Remove ${memberName}?\n\n${message}`)) {
          void remove();
        }
        return;
      }

      Alert.alert(`Remove ${memberName}?`, message, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove member', style: 'destructive', onPress: () => void remove() },
      ]);
    },
    [removeMember]
  );
  const handleAddShoppingItemFromHousehold = React.useCallback(() => {
    router.navigate({
      pathname: '/app',
      params: { addItem: String(Date.now()) },
    });
  }, [router]);

  React.useEffect(() => {
    setBudgetCycleAnchorDayInput(String(budgetCycleAnchorDay));
  }, [budgetCycleAnchorDay]);

  React.useEffect(() => {
    setCurrencyCodeInput(snapshot?.household.currencyCode ?? detectedCurrencyCode ?? 'USD');
  }, [detectedCurrencyCode, snapshot?.household.currencyCode]);

  React.useEffect(() => {
    setMonthlyBudgetInput(
      snapshot?.household.monthlyBudgetCents
        ? formatCurrencyInputValue(snapshot.household.monthlyBudgetCents)
        : ''
    );
  }, [snapshot?.household.monthlyBudgetCents]);

  if (!snapshot) {
    return (
      <ScreenShell
        eyebrow="Household"
        title="Household setup"
        subtitle="Loading the home profile and member roster...">
        <SectionCard tone="muted">
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            Preparing the household snapshot.
          </Text>
        </SectionCard>
      </ScreenShell>
    );
  }

  const model = buildHouseholdScreenModel(snapshot);
  const hasBudget = snapshot.household.monthlyBudgetCents > 0;
  const savedMonthlyBudgetInput = hasBudget
    ? formatCurrencyInputValue(snapshot.household.monthlyBudgetCents)
    : '';
  const isCurrencyDirty =
    session?.memberRole === 'Owner' &&
    currencyCodeInput.trim().toUpperCase() !== snapshot.household.currencyCode;
  const isMonthlyBudgetDirty =
    session?.memberRole === 'Owner' && monthlyBudgetInput.trim() !== savedMonthlyBudgetInput;
  const isPayDayDirty =
    session?.memberRole === 'Owner' &&
    budgetCycleAnchorDayInput.trim() !== String(budgetCycleAnchorDay);
  const hasTypedMonthlyBudget = monthlyBudgetInput.trim().length > 0;
  const shouldShowMonthlyBudgetAction =
    isMonthlyBudgetDirty && (hasTypedMonthlyBudget || hasBudget);
  const monthlyBudgetActionLabel = hasTypedMonthlyBudget ? 'Save budget' : 'Turn budget off';
  const monthlyBudgetHelperText =
    session?.memberRole === 'Owner'
      ? hasBudget
        ? 'The current budget is loaded here. Clear it and save only if you want to turn budget tracking off.'
        : 'Budget tracking is off. Enter an amount when this household is ready to track monthly spend.'
      : 'Only the household owner can change the monthly budget.';
  const adsPrivacyOptionsAvailable = supportsAdsPrivacyOptions();
  const suggestedCurrencyCodes = getSuggestedCurrencyCodes(
    currencyCodeInput || snapshot.household.currencyCode
  );
  const currencyHelperText =
    session?.memberRole === 'Owner'
      ? detectedCurrencyCode
        ? `Detected from this device: ${detectedCurrencyCode}. Change it if the household budgets in another currency.`
        : 'Choose the currency this household uses for budgets and purchases.'
      : 'Only the household owner can change the household currency.';

  return (
    <ScreenShell
      eyebrow="Household"
      title="Household management"
      headerAccessory={
        <HouseholdInviteAction
          householdName={snapshot.household.name}
          inviteCode={invite?.code}
          disabled={isSaving}
          onCreateInvite={createInvite}
        />
      }
      swipeNavigationEnabled
      floatingAction={{
        accessibilityLabel: 'Add shopping item',
        accessibilityHint: 'Opens the list and jumps to the add item form.',
        label: 'Add item',
        onPress: handleAddShoppingItemFromHousehold,
      }}
      subtitle="Invite members, manage budget settings, and keep the household in sync.">
      {error ? <MessageBanner message={error} tone="error" /> : null}
      {!error && notice ? <MessageBanner message={notice} /> : null}

      <SectionCard
        title="Household invite"
        description="Invite another person to this shared basket."
        icon={<Ionicons name="person-add-outline" size={20} color={theme.primaryStrong} />}>
        <View
          style={[
            styles.inviteBox,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}>
          <Text selectable style={[styles.inviteCode, { color: theme.text }]}>
            {invite?.code ?? 'No invite generated yet'}
          </Text>
          <Text style={[styles.inviteCopy, { color: theme.textMuted }]}>
            {invite
              ? 'Latest active code for this household, ready for another authenticated device to join.'
              : 'Generate the first invite code for this household.'}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <HouseholdInviteAction
            householdName={snapshot.household.name}
            inviteCode={invite?.code}
            disabled={isSaving}
            onCreateInvite={createInvite}
          />
          <ActionButton
            label={invite ? 'Change invite code' : 'Generate invite'}
            onPress={() => void createInvite()}
            disabled={isSaving}
          />
          <ActionButton
            label="Sign out on this device"
            tone="secondary"
            onPress={() => void signOut()}
            disabled={isSaving}
          />
        </View>
      </SectionCard>

      <View style={styles.metricGrid}>
        <MetricCard
          label="Monthly budget"
          value={
            hasBudget
              ? formatCurrency(snapshot.household.monthlyBudgetCents, snapshot.household.currencyCode)
              : 'Not set'
          }
          helper={snapshot.household.primaryStore || 'Optional until you activate it'}
          tone="accent"
        />
        <MetricCard
          label="Active categories"
          value={String(model.dashboard.activeCategoryCount)}
          helper="Produce, pantry, dairy, and more"
        />
        <MetricCard
          label="Completion rate"
          value={`${Math.round(model.dashboard.completionRate * 100)}%`}
          helper="Of active items currently marked as bought"
          tone="primary"
        />
      </View>

      <SectionCard
        title="Budget cycle"
        description="The household month follows payday instead of the calendar month, so spend and discipline can line up with the real budget window."
        tone="emphasis"
        icon={<Ionicons name="wallet-outline" size={20} color={theme.primaryStrong} />}>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryBlock}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Shopper of the week</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {model.shopperOfWeek?.name ?? 'Assign a shopper'}
            </Text>
          </View>
          <View style={styles.summaryBlock}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Pay day</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {model.budgetCycleAnchorDayLabel}
            </Text>
          </View>
          <View style={styles.summaryBlock}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Current cycle</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {model.budgetCycleRangeLabel}
            </Text>
          </View>
          <View style={styles.summaryBlock}>
            <Text style={[styles.summaryLabel, { color: theme.textMuted }]}>Spend this cycle</Text>
            <Text style={[styles.summaryValue, { color: theme.text }]}>
              {formatCurrency(model.dashboard.budgetCycleSpendCents, snapshot.household.currencyCode)}
            </Text>
          </View>
        </View>

        {hasBudget ? (
          <>
            <View style={[styles.progressTrack, { backgroundColor: theme.surface }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: theme.primary,
                    width: `${Math.max(model.budgetProgress * 100, 10)}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.supportText, { color: theme.textMuted }]}>
              {formatCurrency(model.dashboard.budgetRemainingCents, snapshot.household.currencyCode)} left in the current monthly budget for this household cycle.
            </Text>
          </>
        ) : (
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            No monthly budget is active yet. Leave it off while the household gets comfortable, or turn it on below when you want spend tracking.
          </Text>
        )}

        <View style={styles.fieldBlock}>
          <CurrencySelector
            value={currencyCodeInput}
            suggestions={suggestedCurrencyCodes}
            helperText={currencyHelperText}
            editable={session?.memberRole === 'Owner'}
            onChange={setCurrencyCodeInput}
          />
          {isCurrencyDirty ? (
            <View style={styles.actionRow}>
              <ActionButton
                label="Save currency"
                onPress={() => void saveCurrencyCode(currencyCodeInput)}
                disabled={isSaving}
                tone="secondary"
              />
            </View>
          ) : null}
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Monthly budget</Text>
          <View style={styles.formGrid}>
            <View style={styles.gridFieldBlock}>
              <TextInput
                value={monthlyBudgetInput}
                onChangeText={setMonthlyBudgetInput}
                keyboardType="decimal-pad"
                placeholder="Optional"
                placeholderTextColor={theme.textMuted}
                editable={session?.memberRole === 'Owner'}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                    opacity: session?.memberRole === 'Owner' ? 1 : 0.7,
                  },
                ]}
              />
            </View>
            {shouldShowMonthlyBudgetAction ? (
              <View style={styles.inlineActionBlock}>
                <ActionButton
                  label={monthlyBudgetActionLabel}
                  onPress={() => void saveMonthlyBudget(monthlyBudgetInput)}
                  disabled={isSaving}
                  tone="secondary"
                />
              </View>
            ) : null}
          </View>
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            {monthlyBudgetHelperText}
          </Text>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Cycle start day</Text>
          <View style={styles.formGrid}>
            <View style={styles.gridFieldBlock}>
              <TextInput
                value={budgetCycleAnchorDayInput}
                onChangeText={setBudgetCycleAnchorDayInput}
                keyboardType="number-pad"
                placeholder="25"
                placeholderTextColor={theme.textMuted}
                editable={session?.memberRole === 'Owner'}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                    opacity: session?.memberRole === 'Owner' ? 1 : 0.7,
                  },
                ]}
              />
            </View>
            {isPayDayDirty ? (
              <View style={styles.inlineActionBlock}>
                <ActionButton
                  label="Save pay day"
                  onPress={() => void saveBudgetCycleAnchorDay(budgetCycleAnchorDayInput)}
                  disabled={isSaving}
                  tone="secondary"
                />
              </View>
            ) : null}
          </View>
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            {session?.memberRole === 'Owner'
              ? 'Use the main pay day for the household. The current cycle range updates immediately.'
              : 'Only the household owner can change the pay day cycle.'}
          </Text>
        </View>
      </SectionCard>

      <SectionCard
        title="Estimated spend mix"
        description="A lightweight category view of the current budget cycle."
        icon={<Ionicons name="pie-chart-outline" size={20} color={theme.primaryStrong} />}>
        {model.dashboard.budgetCycleCategorySpend.length === 0 ? (
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            Record a few purchases first and Home Basket will show which categories are taking the biggest share of this monthly budget.
          </Text>
        ) : (
          model.dashboard.budgetCycleCategorySpend.slice(0, 5).map((insight) => (
            <View
              key={insight.category}
              style={[
                styles.spendMixRow,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={styles.spendMixCopy}>
                <View style={styles.spendMixHeading}>
                  <Text style={[styles.memberName, { color: theme.text }]}>{insight.category}</Text>
                  <Text style={[styles.spendMixAmount, { color: theme.primaryStrong }]}>
                    {formatCurrency(insight.estimatedSpendCents, snapshot.household.currencyCode)}
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.surfaceMuted }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: theme.primary,
                        width: `${Math.max(insight.shareOfBudgetCycleSpend * 100, 8)}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.memberRole, { color: theme.textMuted }]}>
                  About {Math.round(insight.shareOfBudgetCycleSpend * 100)}% of this cycle&apos;s recorded spend from {insight.purchasedItemsCount} purchased item
                  {insight.purchasedItemsCount === 1 ? '' : 's'} across {insight.tripsCount} purchase
                  {insight.tripsCount === 1 ? '' : 's'}.
                </Text>
              </View>
            </View>
          ))
        )}
      </SectionCard>

      {adsPrivacyOptionsAvailable ? (
        <SectionCard
          title="Sponsored offers"
          description="Home Basket may show occasional sponsored messages from stores, banks, or household services that fit shopping moments on this device.">
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            You can review advertising privacy choices for this device whenever needed.
          </Text>
          <View style={styles.actionRow}>
            <ActionButton
              label="Review ad choices"
              tone="secondary"
              onPress={() => void handleOpenAdChoices()}
              disabled={isSaving || isOpeningAdChoices}
            />
          </View>
        </SectionCard>
      ) : null}

      {Platform.OS !== 'web' ? (
        <SectionCard
          title="App icon badge"
          description={
            Platform.OS === 'android'
              ? 'Home Basket keeps one quiet shopping-list status notification active so supported launchers can show the number of items still to buy.'
              : 'Home Basket keeps the launcher icon aligned with the number of items still to buy when this device allows app badges.'
          }>
          {Platform.OS === 'android' ? (
            <Text style={[styles.supportText, { color: theme.textMuted }]}>
              Samsung users should also choose Show with number under Settings, Notifications,
              Advanced settings, App icon badges.
            </Text>
          ) : null}
          <View style={styles.actionRow}>
            <ActionButton
              label={isCheckingBadge ? 'Checking badge...' : 'Test badge count'}
              tone="secondary"
              onPress={() => void handleCheckBadge()}
              disabled={isSaving || isCheckingBadge}
            />
            <ActionButton
              label="Open device settings"
              tone="secondary"
              onPress={() => void Linking.openSettings()}
              disabled={isSaving || isCheckingBadge}
            />
          </View>
          {badgeDebugInfo ? (
            <Text style={[styles.debugText, { color: theme.textMuted }]}>{badgeDebugInfo}</Text>
          ) : null}
        </SectionCard>
      ) : null}

      <SectionCard
        title="Acting member"
        description="Choose who is using this device now."
        icon={<Ionicons name="person-circle-outline" size={20} color={theme.primaryStrong} />}>
        <View style={styles.rowWrap}>
          {snapshot.members.map((member) => (
            <PillButton
              key={member.id}
              label={member.name}
              active={member.id === selectedMemberId}
              onPress={() => setSelectedMember(member.id)}
            />
          ))}
        </View>
      </SectionCard>

      <SectionCard
        title="Shopping reminders"
        description="Set lightweight reminders for regularly needed items."
        icon={<Ionicons name="notifications-outline" size={20} color={theme.primaryStrong} />}>
        <View style={styles.formGrid}>
          <View style={styles.gridFieldBlock}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Reminder</Text>
            <TextInput
              value={reminderDraft.title}
              onChangeText={(title) => updateReminderDraft({ title })}
              placeholder="Dog food, bread, bleach..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>
          <View style={styles.gridFieldBlock}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Quantity</Text>
            <TextInput
              value={reminderDraft.quantity}
              onChangeText={(quantity) => updateReminderDraft({ quantity })}
              placeholder="1 pack"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>
          <View style={styles.gridFieldBlock}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Next due date</Text>
            <TextInput
              value={reminderDraft.nextDueAt}
              onChangeText={(nextDueAt) => updateReminderDraft({ nextDueAt })}
              placeholder="2026-04-05"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Category</Text>
          <View style={styles.rowWrap}>
            {model.categoryOptions.map((category) => (
              <PillButton
                key={category}
                label={category}
                active={reminderDraft.category === category}
                onPress={() => updateReminderDraft({ category, customCategory: '' })}
              />
            ))}
          </View>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
            Custom category
          </Text>
          <TextInput
            value={reminderDraft.customCategory}
            onChangeText={(customCategory) => updateReminderDraft({ customCategory })}
            placeholder="Optional: Gardening, Hardware..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            Use this when the reminder belongs in something more specific than the shared category
            list. Blank falls back to the selected category above.
          </Text>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Cadence</Text>
          <View style={styles.rowWrap}>
            {reminderCadences.map((cadence) => (
              <PillButton
                key={cadence}
                label={
                  cadence === 'fortnightly'
                    ? 'Every 2 weeks'
                    : cadence === 'monthly'
                      ? 'Every month'
                      : 'Every week'
                }
                active={reminderDraft.cadence === cadence}
                onPress={() => updateReminderDraft({ cadence })}
              />
            ))}
          </View>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Notes</Text>
          <TextInput
            value={reminderDraft.note}
            onChangeText={(note) => updateReminderDraft({ note })}
            multiline
            placeholder="Optional note for the household..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textArea,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>

        <ActionButton
          label="Save reminder"
          onPress={() => void createReminder()}
          disabled={isSaving || !reminderDraft.title.trim()}
          tone="secondary"
        />

        {model.reminders.length === 0 ? (
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            No reminders yet. Create one for the staples this household buys on a rhythm.
          </Text>
        ) : (
          model.reminders.map((reminder) => (
            <View
              key={reminder.id}
              style={[
                styles.memberRow,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={styles.memberCopy}>
                <Text style={[styles.memberName, { color: theme.text }]}>{reminder.title}</Text>
                <Text style={[styles.memberRole, { color: theme.textMuted }]}>
                  {reminder.quantity} - {reminder.category} - {formatLongDate(reminder.nextDueAt)} -{' '}
                  {reminder.cadence === 'fortnightly'
                    ? 'Every 2 weeks'
                    : reminder.cadence === 'monthly'
                      ? 'Every month'
                      : 'Every week'}
                </Text>
                {reminder.note ? (
                  <Text style={[styles.memberRole, { color: theme.textMuted }]}>{reminder.note}</Text>
                ) : null}
              </View>
              <View style={styles.listActionColumn}>
                <ActionButton
                  label="Add now"
                  tone="secondary"
                  onPress={() => void addReminderToBasket(reminder.id)}
                  disabled={isSaving}
                />
                <ActionButton
                  label="Remove"
                  tone="secondary"
                  onPress={() => void deleteReminder(reminder.id)}
                  disabled={isSaving}
                />
              </View>
            </View>
          ))
        )}
      </SectionCard>

      {syncMode === 'firestore' ? (
        <SectionCard
          title="Account security"
          description="Link this device to an email and password so the same household can be restored deliberately on another browser or phone.">
          {authSession?.provider === 'firebase-email-password' && authSession.email ? (
            <View
              style={[
                styles.securityStatus,
                {
                  backgroundColor: theme.primarySoft,
                  borderColor: theme.border,
                },
              ]}>
              <Text style={[styles.securityStatusTitle, { color: theme.text }]}>
                {authSession.emailVerified ? 'Account verified' : 'Account verification pending'}
              </Text>
              <Text style={[styles.securityStatusCopy, { color: theme.textMuted }]}>
                {authSession.emailVerified
                  ? `This device is secured with ${authSession.email}. Use the same email and password on another browser or phone to reopen this household.`
                  : `This device is linked to ${authSession.email}, but the email is not verified yet. Open the inbox link when you can, then refresh the account status here.`}
              </Text>

              <View style={styles.actionRow}>
                {!authSession.emailVerified ? (
                  <>
                    <ActionButton
                      label="Send verification email"
                      onPress={() => void sendVerificationEmail()}
                      disabled={isSaving}
                      tone="secondary"
                    />
                    <ActionButton
                      label="Refresh account status"
                      onPress={() => void refreshAccountStatus()}
                      disabled={isSaving}
                      tone="secondary"
                    />
                  </>
                ) : null}
                <ActionButton
                  label="Send password reset"
                  onPress={() => void sendPasswordReset(authSession.email ?? undefined)}
                  disabled={isSaving || !authSession.email}
                  tone="secondary"
                />
              </View>
            </View>
          ) : (
            <>
              <View style={styles.formGrid}>
                <View style={styles.gridFieldBlock}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Email</Text>
                  <TextInput
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    value={linkAccountDraft.email}
                    onChangeText={(email) => updateLinkAccountDraft({ email })}
                    placeholder="shopper@homebasket.app"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>
                <View style={styles.gridFieldBlock}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Password</Text>
                  <TextInput
                    secureTextEntry
                    value={linkAccountDraft.password}
                    onChangeText={(password) => updateLinkAccountDraft({ password })}
                    placeholder="At least 6 characters"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>
                <View style={styles.gridFieldBlock}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                    Confirm password
                  </Text>
                  <TextInput
                    secureTextEntry
                    value={linkAccountDraft.confirmPassword}
                    onChangeText={(confirmPassword) => updateLinkAccountDraft({ confirmPassword })}
                    placeholder="Repeat the password"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>
              </View>

              <ActionButton
                label="Secure this device account"
                onPress={() => void linkAccount()}
                disabled={
                  isSaving ||
                  !linkAccountDraft.email.trim() ||
                  !linkAccountDraft.password ||
                  !linkAccountDraft.confirmPassword
                }
                tone="secondary"
              />
            </>
          )}

          <View style={styles.fieldBlock}>
            <Text style={[styles.supportText, { color: theme.textMuted }]}>
              Need to delete the linked account or request data deletion? Use the public deletion
              page so the same path works on web, Android, and iPhone.
            </Text>
            <View style={styles.actionRow}>
              <ActionButton
                label="Delete account options"
                tone="secondary"
                onPress={() =>
                  void Linking.openURL(
                    getHomeBasketAbsoluteUrl(HOME_BASKET_ROUTES.deleteAccount)
                  )
                }
                disabled={isSaving}
              />
            </View>
          </View>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Household roster"
        description="Owners can transfer ownership or remove people who no longer need access."
        icon={<Ionicons name="people-outline" size={20} color={theme.primaryStrong} />}>
        {snapshot.members.map((member) => {
          const isSelected = member.id === selectedMemberId;
          const isOwner = member.role === 'Owner';
          const canTransferOwnership =
            session?.memberRole === 'Owner' && member.id !== session.memberId && !isOwner;
          const canRemoveMember = canTransferOwnership;

          return (
            <View
              key={member.id}
              style={[
                styles.memberRow,
                {
                  backgroundColor: isSelected ? theme.primarySoft : theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View
                style={[
                  styles.memberBadge,
                  {
                    backgroundColor: isSelected ? theme.primary : theme.surfaceMuted,
                    borderColor: theme.border,
                  },
                ]}>
                <Text style={[styles.memberBadgeText, { color: isSelected ? '#FFFFFF' : theme.text }]}>
                  {member.initials}
                </Text>
              </View>
              <View style={styles.memberCopy}>
                <Text style={[styles.memberName, { color: theme.text }]}>{member.name}</Text>
                <Text style={[styles.memberRole, { color: theme.textMuted }]}>{member.role}</Text>
              </View>
              {isOwner ? (
                <View
                  style={[
                    styles.roleTag,
                    {
                      backgroundColor: theme.primarySoft,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Text style={[styles.roleTagText, { color: theme.text }]}>Owner</Text>
                </View>
              ) : null}
              {member.id === snapshot.household.shopperOfWeekMemberId ? (
                <View
                  style={[
                    styles.roleTag,
                    {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.border,
                    },
                  ]}>
                  <Text style={[styles.roleTagText, { color: theme.text }]}>Shopper</Text>
                </View>
              ) : null}
              {canTransferOwnership || canRemoveMember ? (
                <View style={styles.memberAction}>
                  {canTransferOwnership ? (
                    <ActionButton
                      label="Make owner"
                      tone="secondary"
                      onPress={() => handleTransferOwnership(member.id)}
                      disabled={isSaving}
                    />
                  ) : null}
                  {canRemoveMember ? (
                    <ActionButton
                      label={memberBeingRemovedId === member.id ? 'Removing...' : 'Remove'}
                      tone="danger"
                      onPress={() => handleRemoveMember(member.id, member.name)}
                      disabled={isSaving}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}
      </SectionCard>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.four,
  },
  summaryBlock: {
    flexBasis: 220,
    flexGrow: 1,
    gap: Spacing.one,
  },
  summaryLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  summaryValue: {
    fontFamily: Fonts.rounded,
    fontSize: 24,
    fontWeight: '800',
  },
  progressTrack: {
    height: 14,
    borderRadius: Radii.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radii.pill,
  },
  supportText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  inviteBox: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  fieldBlock: {
    gap: Spacing.two,
  },
  gridFieldBlock: {
    flexBasis: 220,
    flexGrow: 1,
    gap: Spacing.two,
  },
  fieldLabel: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    fontFamily: Fonts.sans,
    fontSize: 16,
  },
  textArea: {
    minHeight: 96,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontFamily: Fonts.sans,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  inviteCode: {
    fontFamily: Fonts.mono,
    fontSize: 20,
    fontWeight: '700',
  },
  inviteCopy: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  securityStatus: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  securityStatusTitle: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    fontWeight: '800',
  },
  securityStatusCopy: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  listActionColumn: {
    width: 150,
    gap: Spacing.two,
  },
  inlineActionBlock: {
    minWidth: 160,
    justifyContent: 'flex-end',
  },
  spendMixRow: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  spendMixCopy: {
    gap: Spacing.two,
  },
  spendMixHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.three,
  },
  spendMixAmount: {
    fontFamily: Fonts.rounded,
    fontSize: 18,
    fontWeight: '800',
  },
  memberRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
  },
  memberBadge: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberBadgeText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    fontWeight: '800',
  },
  memberCopy: {
    flex: 1,
    gap: 2,
  },
  memberAction: {
    minWidth: 130,
    gap: Spacing.two,
  },
  memberName: {
    fontFamily: Fonts.sans,
    fontSize: 16,
    fontWeight: '800',
  },
  memberRole: {
    fontFamily: Fonts.sans,
    fontSize: 13,
  },
  roleTag: {
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 6,
  },
  roleTagText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    fontWeight: '800',
  },
  emptyMessage: {
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 22,
  },
  debugText: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 18,
  },
});
