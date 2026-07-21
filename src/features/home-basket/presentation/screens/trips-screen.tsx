import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';

import { Fonts, Radii, Spacing } from '@/constants/theme';
import { buildTripPurchasedItems } from '@/features/home-basket/application/trip-purchased-items';
import { buildTripsScreenModel } from '@/features/home-basket/presentation/selectors';
import { HouseholdInviteAction } from '@/features/home-basket/presentation/components/household-invite-action';
import { useHomeBasketStore } from '@/features/home-basket/presentation/use-home-basket-store';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/shared/format/currency';
import { formatLongDate, formatShortDate } from '@/shared/format/date';
import {
  ActionButton,
  MessageBanner,
  MetricCard,
  PillButton,
  ScreenShell,
  SectionCard,
} from '@/shared/ui';
import { showInterstitialAdIfReady } from '@/shared/ads';

export default function TripsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const snapshot = useHomeBasketStore((state) => state.snapshot);
  const invite = useHomeBasketStore((state) => state.invite);
  const selectedMemberId = useHomeBasketStore((state) => state.selectedMemberId);
  const setFilter = useHomeBasketStore((state) => state.setFilter);
  const setSelectedMember = useHomeBasketStore((state) => state.setSelectedMember);
  const tripDraft = useHomeBasketStore((state) => state.tripDraft);
  const updateTripDraft = useHomeBasketStore((state) => state.updateTripDraft);
  const addTripPurchasedItemDraft = useHomeBasketStore((state) => state.addTripPurchasedItemDraft);
  const updateTripPurchasedItemDraft = useHomeBasketStore((state) => state.updateTripPurchasedItemDraft);
  const removeTripPurchasedItemDraft = useHomeBasketStore((state) => state.removeTripPurchasedItemDraft);
  const applyReceiptDetectedItems = useHomeBasketStore((state) => state.applyReceiptDetectedItems);
  const addTripItemsBackToBasket = useHomeBasketStore((state) => state.addTripItemsBackToBasket);
  const addTripItemBackToBasket = useHomeBasketStore((state) => state.addTripItemBackToBasket);
  const toggleItemStatus = useHomeBasketStore((state) => state.toggleItemStatus);
  const completeTrip = useHomeBasketStore((state) => state.completeTrip);
  const pickTripReceipt = useHomeBasketStore((state) => state.pickTripReceipt);
  const analyzeTripReceipt = useHomeBasketStore((state) => state.analyzeTripReceipt);
  const clearTripReceipt = useHomeBasketStore((state) => state.clearTripReceipt);
  const createInvite = useHomeBasketStore((state) => state.createInvite);
  const isSaving = useHomeBasketStore((state) => state.isSaving);
  const isAnalyzingReceipt = useHomeBasketStore((state) => state.isAnalyzingReceipt);
  const error = useHomeBasketStore((state) => state.error);
  const notice = useHomeBasketStore((state) => state.notice);
  const readyItemsSectionRef = React.useRef<View | null>(null);
  const [expandedPurchaseItemIds, setExpandedPurchaseItemIds] = React.useState<string[]>([]);
  const [readyItemsScrollSignal, setReadyItemsScrollSignal] = React.useState<number | null>(null);
  const lensScanProgress = React.useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    if (!isAnalyzingReceipt) {
      lensScanProgress.stopAnimation();
      lensScanProgress.setValue(0);
      return;
    }

    const scanAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(lensScanProgress, {
          toValue: 1,
          duration: 1250,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lensScanProgress, {
          toValue: 0,
          duration: 1250,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    scanAnimation.start();

    return () => scanAnimation.stop();
  }, [isAnalyzingReceipt, lensScanProgress]);
  const togglePurchaseItemsExpanded = React.useCallback((tripId: string) => {
    setExpandedPurchaseItemIds((currentTripIds) =>
      currentTripIds.includes(tripId)
        ? currentTripIds.filter((currentTripId) => currentTripId !== tripId)
        : [...currentTripIds, tripId]
    );
  }, []);
  const handleCompleteTrip = React.useCallback(async () => {
    await completeTrip();

    const latestState = useHomeBasketStore.getState();

    if (
      !latestState.error &&
      latestState.notice === 'Purchase recorded and the bought items moved into history.'
    ) {
      await showInterstitialAdIfReady();
    }
  }, [completeTrip]);
  const handleAddTripItemsBackToBasket = React.useCallback(
    async (tripId: string) => {
      setFilter('all');
      await addTripItemsBackToBasket(tripId);

      const latestState = useHomeBasketStore.getState();

      if (!latestState.error) {
        router.replace('/app');
      }
    },
    [addTripItemsBackToBasket, router, setFilter]
  );
  const handleAddTripItemBackToBasket = React.useCallback(
    async (tripId: string, purchasedItemId: string) => {
      setFilter('all');
      await addTripItemBackToBasket(tripId, purchasedItemId);

      const latestState = useHomeBasketStore.getState();

      if (!latestState.error) {
        router.replace('/app');
      }
    },
    [addTripItemBackToBasket, router, setFilter]
  );
  const handleOpenReadyItems = React.useCallback(() => {
    setReadyItemsScrollSignal(Date.now());
  }, []);
  const handleAddShoppingItemFromPurchases = React.useCallback(() => {
    setFilter('all');
    router.navigate({
      pathname: '/app',
      params: { addItem: String(Date.now()) },
    });
  }, [router, setFilter]);

  if (!snapshot) {
    return (
      <ScreenShell
        eyebrow="Purchases"
        title="Purchase history"
        subtitle="Loading the household purchase history...">
        <SectionCard tone="muted">
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            Preparing recent receipts and spend history.
          </Text>
        </SectionCard>
      </ScreenShell>
    );
  }

  if (snapshot.members.length === 0) {
    return (
      <ScreenShell
        eyebrow="Purchases"
        title="Purchase history"
        subtitle="Connecting the household roster before purchase logging opens...">
        <SectionCard tone="muted">
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            Waiting for the household members to finish syncing.
          </Text>
        </SectionCard>
      </ScreenShell>
    );
  }

  const model = buildTripsScreenModel(snapshot);
  const selectedMember =
    snapshot.members.find((member) => member.id === selectedMemberId) ?? snapshot.members[0];
  const finalTripItemsCount = buildTripPurchasedItems({
    boughtItems: model.readyItems.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
    })),
    reviewedItems: tripDraft.purchasedItemsDraft,
  }).length;
  const purchaseFeedbackMessage = error ?? notice;
  const purchaseFeedbackTone: 'error' | 'notice' = error ? 'error' : 'notice';

  return (
    <ScreenShell
      eyebrow="Purchases"
      title="Record a purchase"
      headerAccessory={
        <HouseholdInviteAction
          householdName={snapshot.household.name}
          inviteCode={invite?.code}
          disabled={isSaving}
          onCreateInvite={createInvite}
        />
      }
      swipeNavigationEnabled
      scrollTargetOffset={96}
      scrollTargetRef={readyItemsSectionRef}
      scrollToTargetSignal={readyItemsScrollSignal}
      floatingAction={{
        accessibilityLabel: 'Add shopping item',
        accessibilityHint: 'Opens the list and jumps to the add item form.',
        label: 'Add item',
        onPress: handleAddShoppingItemFromPurchases,
      }}
      subtitle="Record bought items, ad hoc purchases, and optional receipt proof.">
      <View style={styles.metricGrid}>
        <MetricCard
          label="Cycle spend"
          value={formatCurrency(model.dashboard.budgetCycleSpendCents, snapshot.household.currencyCode)}
          helper={`Recorded in ${model.budgetCycleRangeLabel}`}
          tone="accent"
        />
        <MetricCard
          label="Average purchase"
          value={formatCurrency(model.averageTripSpendCents, snapshot.household.currencyCode)}
          helper="Across purchases with totals"
        />
        <MetricCard
          label="Ready items"
          value={String(model.readyItems.length)}
          helper="Bought items waiting to be cleared"
          accessibilityHint={
            model.readyItems.length > 0 ? 'Jumps to bought basket items in this purchase.' : undefined
          }
          onPress={model.readyItems.length > 0 ? handleOpenReadyItems : undefined}
          tone="primary"
        />
        <MetricCard
          label="Receipt purchases"
          value={String(model.receiptTripCount)}
          helper="Past purchases with an attached receipt image"
        />
      </View>

      <SectionCard
        title="Record this purchase"
        description="Keep the purchase linked to the household member who shopped."
        icon={<Ionicons name="receipt-outline" size={20} color={theme.primaryStrong} />}>
        <View style={styles.rowWrap}>
          {snapshot.members.map((member) => (
            <PillButton
              key={member.id}
              label={member.name}
              active={member.id === selectedMember.id}
              onPress={() => setSelectedMember(member.id)}
            />
          ))}
        </View>

        <View style={styles.formGrid}>
          <View style={styles.gridFieldBlock}>
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Store or seller</Text>
            <TextInput
              value={tripDraft.store}
              onChangeText={(store) => updateTripDraft({ store })}
              placeholder={snapshot.household.primaryStore || 'Store, seller, app...'}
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
            <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Total spend</Text>
            <TextInput
              value={tripDraft.totalSpend}
              onChangeText={(totalSpend) => updateTripDraft({ totalSpend })}
              keyboardType="decimal-pad"
              placeholder={
                tripDraft.receiptPreviewUri
                  ? 'Optional if the receipt total is detected'
                  : 'Optional'
              }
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
              {tripDraft.receiptPreviewUri
                ? 'Optional. Leave blank if the uploaded slip is readable, or record the purchase without a total for now.'
                : 'Optional. Add a total when you want spend tracking, or leave it blank to only keep the purchased items.'}
            </Text>
          </View>
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Notes</Text>
          <TextInput
            value={tripDraft.note}
            onChangeText={(note) => updateTripDraft({ note })}
            multiline
            placeholder="Receipt filed, one item was out of stock..."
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

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Receipt photo</Text>
          <View style={styles.actionRow}>
            <ActionButton
              label={tripDraft.receiptPreviewUri ? 'Replace receipt photo' : 'Attach receipt photo'}
              tone="secondary"
              onPress={() => void pickTripReceipt()}
              disabled={isSaving || isAnalyzingReceipt}
            />
            {tripDraft.receiptPreviewUri ? (
              <ActionButton
                label="Clear photo"
                tone="secondary"
                onPress={clearTripReceipt}
                disabled={isSaving || isAnalyzingReceipt}
              />
            ) : null}
            {tripDraft.receiptPreviewUri ? (
              <ActionButton
                label={isAnalyzingReceipt ? 'Reading receipt...' : 'Read receipt again'}
                tone="secondary"
                onPress={() => void analyzeTripReceipt()}
                disabled={isSaving || isAnalyzingReceipt}
              />
            ) : null}
          </View>
          {tripDraft.receiptPreviewUri ? (
            <View
              style={[
                styles.receiptPreviewCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={styles.receiptImageFrame}>
                <Image
                  source={{ uri: tripDraft.receiptPreviewUri }}
                  style={styles.receiptPreviewImage}
                />
                {isAnalyzingReceipt ? (
                  <Animated.View
                    style={[
                      styles.lensScanLine,
                      {
                        backgroundColor: theme.accent,
                        transform: [
                          {
                            translateY: lensScanProgress.interpolate({
                              inputRange: [0, 1],
                              outputRange: [4, 80],
                            }),
                          },
                        ],
                      },
                    ]}
                  />
                ) : null}
              </View>
              <View style={styles.receiptPreviewCopy}>
                <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
                  {tripDraft.receiptFileName ?? 'Receipt ready'}
                </Text>
                <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
                  This image will upload with the purchase so the household can reopen the receipt later.
                </Text>
              </View>
            </View>
          ) : (
            <Text style={[styles.supportText, { color: theme.textMuted }]}>
              Optional, but useful when someone else in the household wants to check what was bought.
            </Text>
          )}
          <View
            style={[
              styles.lensCard,
              {
                backgroundColor: theme.accentSoft,
                borderColor: theme.accent,
              },
            ]}>
            <View style={styles.lensEyebrowRow}>
              <Ionicons name="sparkles" size={16} color={theme.primaryStrong} />
              <Text style={[styles.lensEyebrow, { color: theme.primaryStrong }]}>HOME BASKET LENS</Text>
              <View style={[styles.lensModelPill, { backgroundColor: theme.primaryStrong }]}>
                <Text style={[styles.lensModelText, { color: theme.background }]}>GPT-5.6</Text>
              </View>
            </View>
            <Text style={[styles.lensTitle, { color: theme.text }]}>Receipt to reviewed basket</Text>
            <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
              Reads receipts from around the world, finds the final total, and reconciles each clear
              line with items already marked bought. You review everything before it is recorded.
            </Text>
            <View style={styles.lensFeatureRow}>
              {[
                ['storefront-outline', 'Merchant'],
                ['cash-outline', 'Final total'],
                ['git-compare-outline', 'Basket match'],
              ].map(([icon, label]) => (
                <View
                  key={label}
                  style={[
                    styles.lensFeaturePill,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <Ionicons
                    name={icon as React.ComponentProps<typeof Ionicons>['name']}
                    size={14}
                    color={theme.primary}
                  />
                  <Text style={[styles.lensFeatureText, { color: theme.text }]}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
          {isAnalyzingReceipt ? (
            <View style={styles.lensWorkingRow}>
              <Ionicons name="scan-outline" size={20} color={theme.accent} />
              <View style={styles.lensWorkingCopy}>
                <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>Lens is reading the slip</Text>
                <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
                  Finding products, checking totals, and matching the household basket.
                </Text>
              </View>
            </View>
          ) : null}
          {!isAnalyzingReceipt && tripDraft.receiptAnalysis ? (
            <View
              style={[
                styles.receiptAnalysisCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}>
              <View style={styles.lensResultHeading}>
                <View style={styles.lensResultTitleRow}>
                  <Ionicons name="checkmark-circle" size={20} color={theme.success} />
                  <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>Lens review ready</Text>
                </View>
                <Text style={[styles.lensConfidence, { color: theme.textMuted }]}>
                  {tripDraft.receiptAnalysis.confidence !== undefined
                    ? `${Math.round(tripDraft.receiptAnalysis.confidence * 100)}% receipt confidence`
                    : 'Review before saving'}
                </Text>
              </View>
              <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
                {tripDraft.receiptAnalysis.merchantName
                  ? `${tripDraft.receiptAnalysis.merchantName} - `
                  : ''}
                {tripDraft.receiptAnalysis.detectedTotalSpendCents
                  ? `Detected total ${formatCurrency(tripDraft.receiptAnalysis.detectedTotalSpendCents, snapshot.household.currencyCode)}`
                  : 'No confident total was extracted'}
              </Text>
              {tripDraft.receiptAnalysis.summary ? (
                <Text style={[styles.tripItems, { color: theme.text }]}>
                  {tripDraft.receiptAnalysis.summary}
                </Text>
              ) : null}
              <View style={styles.lensStatsRow}>
                <View style={[styles.lensStat, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={[styles.lensStatValue, { color: theme.text }]}>
                    {tripDraft.receiptAnalysis.items.length}
                  </Text>
                  <Text style={[styles.lensStatLabel, { color: theme.textMuted }]}>Lines</Text>
                </View>
                <View style={[styles.lensStat, { backgroundColor: theme.primarySoft }]}>
                  <Text style={[styles.lensStatValue, { color: theme.text }]}>
                    {tripDraft.receiptAnalysis.matchedBasketItemsCount ??
                      tripDraft.receiptAnalysis.items.filter(
                        (item) => item.reconciliationStatus === 'matched'
                      ).length}
                  </Text>
                  <Text style={[styles.lensStatLabel, { color: theme.textMuted }]}>Matched</Text>
                </View>
                <View style={[styles.lensStat, { backgroundColor: theme.accentSoft }]}>
                  <Text style={[styles.lensStatValue, { color: theme.text }]}>
                    {tripDraft.receiptAnalysis.reviewItemsCount ??
                      tripDraft.receiptAnalysis.items.filter(
                        (item) => item.reconciliationStatus === 'review'
                      ).length}
                  </Text>
                  <Text style={[styles.lensStatLabel, { color: theme.textMuted }]}>Check</Text>
                </View>
              </View>
              {tripDraft.receiptAnalysis.items.length > 0 ? (
                <View style={styles.receiptItemList}>
                  {tripDraft.receiptAnalysis.items.map((item, index) => {
                    const status = item.reconciliationStatus ?? 'review';
                    const statusLabel =
                      status === 'matched' ? 'Basket match' : status === 'new' ? 'New line' : 'Check';
                    const statusBackground =
                      status === 'matched'
                        ? theme.primarySoft
                        : status === 'new'
                          ? theme.surfaceMuted
                          : theme.accentSoft;

                    return (
                      <View
                        key={`${item.name}-${index}`}
                        style={[styles.lensItemRow, { borderColor: theme.border }]}>
                        <View style={styles.lensItemCopy}>
                          <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
                            {item.name}
                          </Text>
                          <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
                            Qty {item.quantity} · {item.category}
                            {item.lineTotalCents
                              ? ` · ${formatCurrency(
                                  item.lineTotalCents,
                                  tripDraft.receiptAnalysis?.currencyCode ?? snapshot.household.currencyCode
                                )}`
                              : ''}
                          </Text>
                        </View>
                        <View style={[styles.lensStatusPill, { backgroundColor: statusBackground }]}>
                          <Text style={[styles.lensStatusText, { color: theme.text }]}>
                            {statusLabel}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                  No confident line items were extracted from this image yet.
                </Text>
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.fieldBlock}>
          <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>Purchase review</Text>
          <Text style={[styles.supportText, { color: theme.textMuted }]}>
            Start with the items already marked as bought. Add extra lines only when the purchase
            included something that was not on the shared list.
          </Text>

          <View
            ref={readyItemsSectionRef}
            collapsable={false}
            style={styles.purchaseReviewGroup}>
            <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
              Bought from basket
            </Text>
            {model.readyItems.length === 0 ? (
              <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                No basket items are marked as bought yet. You can still record an ad hoc purchase
                below.
              </Text>
            ) : (
              <View style={styles.tripDraftList}>
                {model.readyItems.map((item) => (
                  <View
                    key={`ready-item-${item.id}`}
                    style={[
                      styles.tripDraftCard,
                      {
                        backgroundColor: theme.primarySoft,
                        borderColor: theme.border,
                      },
                    ]}>
                    <View style={styles.readyItemRow}>
                      <View style={styles.readyItemCopy}>
                        <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
                          {item.name}
                        </Text>
                        <View style={styles.readyItemDetailsRow}>
                          <Text
                            style={[
                              styles.readyItemQuantityLabel,
                              {
                                backgroundColor: theme.surfaceMuted,
                                borderColor: theme.border,
                                color: theme.text,
                              },
                            ]}>
                            Qty {item.quantity}
                          </Text>
                          <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                            Category: {item.category}
                          </Text>
                        </View>
                      </View>
                      <ActionButton
                        label="Move back to active"
                        tone="secondary"
                        onPress={() => void toggleItemStatus(item.id)}
                        disabled={isSaving || isAnalyzingReceipt}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.purchaseReviewGroup}>
            <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
              Extra purchased items
            </Text>
            <Text style={[styles.supportText, { color: theme.textMuted }]}>
              Use this for OCR lines or anything bought that was not already on the basket.
            </Text>
            <View style={styles.actionRow}>
              <ActionButton
                label="Add purchased item"
                tone="secondary"
                onPress={addTripPurchasedItemDraft}
                disabled={isSaving || isAnalyzingReceipt}
              />
              {tripDraft.receiptAnalysis?.items.some(
                (item) => item.reconciliationStatus !== 'matched'
              ) ? (
                <ActionButton
                  label="Use unmatched receipt lines"
                  tone="secondary"
                  onPress={applyReceiptDetectedItems}
                  disabled={isSaving || isAnalyzingReceipt}
                />
              ) : null}
            </View>
            {tripDraft.purchasedItemsDraft.length === 0 ? (
              <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                No extra purchased items yet.
              </Text>
            ) : (
              <View style={styles.tripDraftList}>
                {tripDraft.purchasedItemsDraft.map((item, index) => (
                  <View
                    key={`trip-draft-item-${index}`}
                    style={[
                      styles.tripDraftCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}>
                    <View style={styles.formGrid}>
                      <View style={styles.gridFieldBlock}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                          Item name
                        </Text>
                        <TextInput
                          value={item.name}
                          onChangeText={(name) =>
                            updateTripPurchasedItemDraft(index, {
                              name,
                            })
                          }
                          placeholder="Tomatoes"
                          placeholderTextColor={theme.textMuted}
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.surfaceMuted,
                              borderColor: theme.border,
                              color: theme.text,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.gridFieldBlock}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                          Quantity
                        </Text>
                        <TextInput
                          value={item.quantity}
                          onChangeText={(quantity) =>
                            updateTripPurchasedItemDraft(index, {
                              quantity,
                            })
                          }
                          placeholder="1"
                          placeholderTextColor={theme.textMuted}
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.surfaceMuted,
                              borderColor: theme.border,
                              color: theme.text,
                            },
                          ]}
                        />
                      </View>
                      <View style={styles.gridFieldBlock}>
                        <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                          Category
                        </Text>
                        <TextInput
                          value={item.category}
                          onChangeText={(category) =>
                            updateTripPurchasedItemDraft(index, {
                              category,
                            })
                          }
                          placeholder="Choose below or type a category..."
                          placeholderTextColor={theme.textMuted}
                          style={[
                            styles.input,
                            {
                              backgroundColor: theme.surfaceMuted,
                              borderColor: theme.border,
                              color: theme.text,
                            },
                          ]}
                        />
                        <View style={styles.rowWrap}>
                          {model.categoryOptions.map((category) => (
                            <PillButton
                              key={category}
                              label={category}
                              active={item.category === category}
                              onPress={() =>
                                updateTripPurchasedItemDraft(index, {
                                  category,
                                })
                              }
                            />
                          ))}
                        </View>
                      </View>
                    </View>
                    <View style={styles.actionRow}>
                      <ActionButton
                        label="Remove item"
                        tone="secondary"
                        onPress={() => removeTripPurchasedItemDraft(index)}
                        disabled={isSaving || isAnalyzingReceipt}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        <Text style={[styles.supportText, { color: theme.textMuted }]}>
          {model.readyItems.length === 0
            ? finalTripItemsCount
              ? `${finalTripItemsCount} reviewed purchased item${finalTripItemsCount === 1 ? '' : 's'} will be stored in this purchase history.`
              : 'No basket items are marked as bought yet, but you can still save this as an ad hoc purchase with optional spend and receipt proof.'
            : finalTripItemsCount
              ? `${finalTripItemsCount} total purchased item${finalTripItemsCount === 1 ? '' : 's'} will be stored after combining the bought basket items with your reviewed receipt lines.`
              : `${model.readyItems.length} bought item${model.readyItems.length === 1 ? '' : 's'} will move into the purchase history.`}
        </Text>

        {purchaseFeedbackMessage ? (
          <MessageBanner message={purchaseFeedbackMessage} tone={purchaseFeedbackTone} />
        ) : null}

        <ActionButton
          label={`Record purchase as ${selectedMember.name}`}
          onPress={() => void handleCompleteTrip()}
          disabled={isSaving || isAnalyzingReceipt}
        />
      </SectionCard>

      <SectionCard
        title="Recent purchases"
        description="The household's recent purchase history."
        icon={<Ionicons name="time-outline" size={20} color={theme.primaryStrong} />}>
        {snapshot.trips.length === 0 ? (
          <Text style={[styles.emptyMessage, { color: theme.textMuted }]}>
            Your first recorded purchase will appear here.
          </Text>
        ) : (
          snapshot.trips.map((trip) => {
            const shopper =
              snapshot.members.find((member) => member.id === trip.shopperMemberId)?.name ?? 'Unknown';
            const preview = trip.purchasedItems.slice(0, 3).map((item) => item.name).join(', ');
            const extraCount = Math.max(trip.purchasedItems.length - 3, 0);
            const isItemListExpanded = expandedPurchaseItemIds.includes(trip.id);
            const visiblePurchasedItems = isItemListExpanded
              ? trip.purchasedItems
              : trip.purchasedItems.slice(0, 6);
            const hiddenPurchasedItemsCount = trip.purchasedItems.length - visiblePurchasedItems.length;
            const purchasedSummary =
              preview.length > 0
                ? `${preview}${extraCount > 0 ? ` +${extraCount} more` : ''}`
                : 'No basket items were pre-marked for this purchase.';

            return (
              <View
                key={trip.id}
                style={[
                  styles.tripRow,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}>
                <View style={styles.tripHeading}>
                  <View style={styles.tripCopy}>
                    <Text style={[styles.tripStore, { color: theme.text }]}>{trip.store}</Text>
                    <Text style={[styles.tripMeta, { color: theme.textMuted }]}>
                      {shopper} - {formatShortDate(trip.completedAt)}
                    </Text>
                  </View>
                  <Text style={[styles.tripTotal, { color: theme.primaryStrong }]}>
                    {trip.totalSpendCents > 0
                      ? formatCurrency(trip.totalSpendCents, snapshot.household.currencyCode)
                      : 'No total'}
                  </Text>
                </View>
                <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                  {purchasedSummary}
                </Text>
                {trip.purchasedItems.length > 0 ? (
                  <View style={styles.receiptItemList}>
                    {visiblePurchasedItems.map((item) => (
                      <View key={`${trip.id}-${item.id}`} style={styles.historyItemRow}>
                        <View style={styles.historyItemCopy}>
                          <Text style={[styles.historyItemName, { color: theme.text }]}>
                            {item.name}
                          </Text>
                          <Text style={[styles.tripItems, { color: theme.textMuted }]}>
                            Qty {item.quantity} - {item.category}
                          </Text>
                        </View>
                        <ActionButton
                          label="Add back"
                          tone="secondary"
                          onPress={() => void handleAddTripItemBackToBasket(trip.id, item.id)}
                          disabled={isSaving}
                        />
                      </View>
                    ))}
                    {trip.purchasedItems.length > 6 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          isItemListExpanded
                            ? 'Show fewer purchased items'
                            : `Show ${hiddenPurchasedItemsCount} more purchased items`
                        }
                        onPress={() => togglePurchaseItemsExpanded(trip.id)}
                        style={({ pressed }) => [
                          styles.moreItemsButton,
                          {
                            backgroundColor: theme.surfaceMuted,
                            borderColor: theme.border,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}>
                        <Text style={[styles.moreItemsText, { color: theme.text }]}>
                          {isItemListExpanded
                            ? 'Show fewer items'
                            : `Show ${hiddenPurchasedItemsCount} more item${hiddenPurchasedItemsCount === 1 ? '' : 's'}`}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
                {trip.note ? (
                  <Text style={[styles.tripItems, { color: theme.textMuted }]}>{trip.note}</Text>
                ) : null}
                {trip.purchasedItems.length > 0 ? (
                  <ActionButton
                    label={`Add back as ${selectedMember.name}`}
                    tone="secondary"
                    onPress={() => void handleAddTripItemsBackToBasket(trip.id)}
                    disabled={isSaving}
                  />
                ) : null}
                {trip.receipt ? (
                  <View
                    style={[
                      styles.receiptHistoryCard,
                      {
                        backgroundColor: theme.surfaceMuted,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Image source={{ uri: trip.receipt.downloadUrl }} style={styles.receiptHistoryImage} />
                    <View style={styles.receiptPreviewCopy}>
                      <Text style={[styles.receiptPreviewTitle, { color: theme.text }]}>
                        Receipt attached
                      </Text>
                      <Text style={[styles.receiptPreviewMeta, { color: theme.textMuted }]}>
                        {trip.receipt.fileName} - {formatLongDate(trip.receipt.uploadedAt)}
                      </Text>
                    </View>
                    <ActionButton
                      label="Open receipt"
                      tone="secondary"
                      onPress={() => void Linking.openURL(trip.receipt!.downloadUrl)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })
        )}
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
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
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
    minHeight: 108,
    borderWidth: 1,
    borderRadius: Radii.medium,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontFamily: Fonts.sans,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  receiptPreviewCard: {
    flexDirection: 'row',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    alignItems: 'center',
  },
  receiptPreviewImage: {
    width: 88,
    height: 88,
    borderRadius: Radii.medium,
  },
  receiptImageFrame: {
    width: 88,
    height: 88,
    borderRadius: Radii.medium,
    overflow: 'hidden',
  },
  lensScanLine: {
    position: 'absolute',
    left: 5,
    right: 5,
    top: 0,
    height: 2,
    borderRadius: Radii.pill,
    shadowColor: '#D5A64B',
    shadowOpacity: 0.9,
    shadowRadius: 7,
    elevation: 5,
  },
  receiptPreviewCopy: {
    flex: 1,
    gap: Spacing.one,
  },
  receiptAnalysisCard: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  lensCard: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  lensEyebrowRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lensEyebrow: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.1,
  },
  lensModelPill: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
  },
  lensModelText: {
    fontFamily: Fonts.sans,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  lensTitle: {
    fontFamily: Fonts.rounded,
    fontSize: 21,
    fontWeight: '900',
  },
  lensFeatureRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    paddingTop: Spacing.one,
  },
  lensFeaturePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  lensFeatureText: {
    fontFamily: Fonts.sans,
    fontSize: 12,
    fontWeight: '800',
  },
  lensWorkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  lensWorkingCopy: {
    flex: 1,
    gap: 2,
  },
  lensResultHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  lensResultTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  lensConfidence: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    fontWeight: '700',
  },
  lensStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  lensStat: {
    minWidth: 78,
    flexGrow: 1,
    borderRadius: Radii.small,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 1,
  },
  lensStatValue: {
    fontFamily: Fonts.rounded,
    fontSize: 18,
    fontWeight: '900',
  },
  lensStatLabel: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    fontWeight: '700',
  },
  lensItemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderTopWidth: 1,
    paddingTop: Spacing.two,
  },
  lensItemCopy: {
    flex: 1,
    minWidth: 180,
    gap: 1,
  },
  lensStatusPill: {
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 5,
  },
  lensStatusText: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    fontWeight: '900',
  },
  receiptItemList: {
    gap: Spacing.one,
  },
  moreItemsButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  moreItemsText: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    fontWeight: '800',
  },
  purchaseReviewGroup: {
    gap: Spacing.two,
  },
  tripDraftList: {
    gap: Spacing.two,
  },
  tripDraftCard: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  readyItemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  readyItemCopy: {
    flex: 1,
    minWidth: 180,
    gap: Spacing.one,
  },
  readyItemDetailsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  readyItemQuantityLabel: {
    overflow: 'hidden',
    borderWidth: 1,
    borderRadius: Radii.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    fontFamily: Fonts.sans,
    fontSize: 12,
    fontWeight: '800',
  },
  receiptPreviewTitle: {
    fontFamily: Fonts.sans,
    fontSize: 15,
    fontWeight: '800',
  },
  receiptPreviewMeta: {
    fontFamily: Fonts.sans,
    fontSize: 13,
    lineHeight: 20,
  },
  supportText: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  emptyMessage: {
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 22,
  },
  tripRow: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  tripHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  tripCopy: {
    flex: 1,
    gap: 2,
  },
  tripStore: {
    fontFamily: Fonts.rounded,
    fontSize: 18,
    fontWeight: '800',
  },
  tripMeta: {
    fontFamily: Fonts.sans,
    fontSize: 13,
  },
  tripTotal: {
    fontFamily: Fonts.rounded,
    fontSize: 20,
    fontWeight: '800',
  },
  tripItems: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  historyItemRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  historyItemCopy: {
    flex: 1,
    minWidth: 160,
    gap: 2,
  },
  historyItemName: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    fontWeight: '800',
  },
  receiptHistoryCard: {
    borderWidth: 1,
    borderRadius: Radii.medium,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  receiptHistoryImage: {
    width: '100%',
    height: 180,
    borderRadius: Radii.medium,
  },
});
