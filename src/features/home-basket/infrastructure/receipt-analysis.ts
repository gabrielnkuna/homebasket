import { getFunctions, httpsCallable } from 'firebase/functions';

import { normalizeReceiptAnalysis } from '@/features/home-basket/application/normalize-receipt-analysis';
import { ReceiptAnalysis } from '@/features/home-basket/domain/models';
import { getFirebaseApp } from '@/features/home-basket/infrastructure/firebase/firebase-config';

type ReceiptAnalyzerInput = {
  householdId: string;
  base64: string;
  mimeType: string;
};

type ReceiptAnalyzerResponse = Record<string, unknown>;

export const canAnalyzeReceipts = Boolean(getFirebaseApp());

export async function analyzeReceiptImage(input: ReceiptAnalyzerInput): Promise<ReceiptAnalysis> {
  const firebaseApp = getFirebaseApp();

  if (!firebaseApp) {
    throw new Error('Basket Lens needs Firebase to be configured for this app.');
  }

  const functions = getFunctions(firebaseApp, 'us-west1');
  const analyzeReceipt = httpsCallable<
    { householdId: string; imageBase64: string; mimeType: string },
    ReceiptAnalyzerResponse
  >(functions, 'analyzeReceiptWithOpenAI', { timeout: 120_000 });

  try {
    const result = await analyzeReceipt({
      householdId: input.householdId,
      imageBase64: input.base64,
      mimeType: input.mimeType,
    });

    return normalizeReceiptAnalysis(result.data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Basket Lens could not analyze this receipt.';

    throw new Error(
      message.replace(/^FirebaseError:\s*/i, '') ||
        'Basket Lens could not read this receipt. Try a clearer, flatter photo.'
    );
  }
}
