import { createHash } from 'node:crypto';

import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import OpenAI from 'openai';

import {
  BasketItemContext,
  buildReceiptPrompt,
  normalizeModelReceiptAnalysis,
  receiptAnalysisJsonSchema,
  RECEIPT_MODEL,
} from './receipt-analysis';

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();
const openAiApiKey = defineSecret('OPENAI_API_KEY');
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maxBase64Characters = 18_000_000;

type AnalyzeReceiptRequest = {
  householdId?: unknown;
  imageBase64?: unknown;
  mimeType?: unknown;
};

async function assertHouseholdMembership(uid: string, householdId: string) {
  const directMemberRef = db.doc(`households/${householdId}/members/${uid}`);
  const membershipRef = db.doc(`userMemberships/${uid}`);
  const [directMember, membership] = await Promise.all([
    directMemberRef.get(),
    membershipRef.get(),
  ]);

  if (directMember.exists) {
    return;
  }

  const membershipData = membership.data();
  const memberId = membershipData?.memberId;
  if (
    membershipData?.householdId !== householdId ||
    typeof memberId !== 'string' ||
    memberId.length === 0
  ) {
    throw new HttpsError('permission-denied', 'This account is not a member of that household.');
  }

  const mappedMember = await db.doc(`households/${householdId}/members/${memberId}`).get();
  if (!mappedMember.exists) {
    throw new HttpsError('permission-denied', 'This household membership is no longer active.');
  }
}

async function consumeReceiptAnalysisAllowance(uid: string) {
  const now = new Date();
  const hourKey = now.toISOString().slice(0, 13);
  const dayKey = now.toISOString().slice(0, 10);
  const usageRef = db.doc(`_homeBasketAiUsage/${uid}`);

  await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(usageRef);
    const data = snapshot.data() ?? {};
    const hourCount = data.hourKey === hourKey && typeof data.hourCount === 'number' ? data.hourCount : 0;
    const dayCount = data.dayKey === dayKey && typeof data.dayCount === 'number' ? data.dayCount : 0;

    if (hourCount >= 20 || dayCount >= 60) {
      throw new HttpsError(
        'resource-exhausted',
        'Basket Lens has reached its temporary analysis limit. Please try again later.'
      );
    }

    transaction.set(
      usageRef,
      {
        hourKey,
        hourCount: hourCount + 1,
        dayKey,
        dayCount: dayCount + 1,
        updatedAt: now.toISOString(),
      },
      { merge: true }
    );
  });
}

function parseRequest(data: AnalyzeReceiptRequest) {
  const householdId = typeof data.householdId === 'string' ? data.householdId.trim() : '';
  const mimeType = typeof data.mimeType === 'string' ? data.mimeType.trim().toLowerCase() : '';
  const rawBase64 = typeof data.imageBase64 === 'string' ? data.imageBase64.trim() : '';
  const imageBase64 = rawBase64.replace(/^data:[^;]+;base64,/, '');

  if (!householdId || householdId.length > 160) {
    throw new HttpsError('invalid-argument', 'A valid household is required for receipt analysis.');
  }
  if (!allowedMimeTypes.has(mimeType)) {
    throw new HttpsError('invalid-argument', 'Use a JPEG, PNG, or WebP receipt image.');
  }
  if (!imageBase64 || imageBase64.length > maxBase64Characters || !/^[A-Za-z0-9+/=\r\n]+$/.test(imageBase64)) {
    throw new HttpsError('invalid-argument', 'The receipt image is empty, invalid, or too large.');
  }

  return { householdId, mimeType, imageBase64 };
}

async function loadReceiptContext(householdId: string) {
  const householdRef = db.doc(`households/${householdId}`);
  const itemsQuery = db
    .collection(`households/${householdId}/items`)
    .where('status', '==', 'bought')
    .limit(100);
  const [household, items] = await Promise.all([householdRef.get(), itemsQuery.get()]);

  if (!household.exists) {
    throw new HttpsError('not-found', 'That household could not be found.');
  }

  const boughtItems: BasketItemContext[] = items.docs.map((document) => {
    const item = document.data();
    return {
      id: document.id,
      name: typeof item.name === 'string' ? item.name : 'Unnamed item',
      quantity: typeof item.quantity === 'string' ? item.quantity : '1',
      category: typeof item.category === 'string' ? item.category : 'Other',
    };
  });

  const currencyCode = household.data()?.currencyCode;
  return {
    currencyCode: typeof currencyCode === 'string' ? currencyCode : '',
    boughtItems,
  };
}

export const analyzeReceiptWithOpenAI = onCall(
  {
    region: 'us-west1',
    secrets: [openAiApiKey],
    timeoutSeconds: 120,
    memory: '1GiB',
    maxInstances: 10,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in before using Basket Lens.');
    }

    const { householdId, mimeType, imageBase64 } = parseRequest(request.data ?? {});
    await assertHouseholdMembership(request.auth.uid, householdId);
    const context = await loadReceiptContext(householdId);
    await consumeReceiptAnalysisAllowance(request.auth.uid);

    const safetyIdentifier = createHash('sha256')
      .update(`home-basket:${request.auth.uid}`)
      .digest('hex')
      .slice(0, 64);
    const openai = new OpenAI({ apiKey: openAiApiKey.value() });

    try {
      const response = await openai.responses.create({
        model: RECEIPT_MODEL,
        store: false,
        safety_identifier: safetyIdentifier,
        reasoning: { effort: 'medium' },
        max_output_tokens: 5000,
        input: [
          {
            role: 'user',
            content: [
              {
                type: 'input_text',
                text: buildReceiptPrompt(context),
              },
              {
                type: 'input_image',
                image_url: `data:${mimeType};base64,${imageBase64}`,
                detail: 'high',
              },
            ],
          },
        ],
        text: {
          verbosity: 'low',
          format: {
            type: 'json_schema',
            name: 'home_basket_receipt_analysis',
            description: 'Receipt facts and reconciliation against the active bought basket.',
            strict: true,
            schema: receiptAnalysisJsonSchema,
          },
        },
      });

      if (!response.output_text) {
        throw new HttpsError('internal', 'Basket Lens did not return a receipt result.');
      }

      return normalizeModelReceiptAnalysis(JSON.parse(response.output_text), context.boughtItems);
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      if (error instanceof OpenAI.APIError && error.status === 429) {
        throw new HttpsError('resource-exhausted', 'Basket Lens is busy. Please try again shortly.');
      }

      console.error('Basket Lens analysis failed', {
        status: error instanceof OpenAI.APIError ? error.status : undefined,
        name: error instanceof Error ? error.name : 'unknown',
      });
      throw new HttpsError(
        'internal',
        'Basket Lens could not read this receipt. Try a clearer, flatter photo.'
      );
    }
  }
);
