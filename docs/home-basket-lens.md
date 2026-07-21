# Home Basket Lens

Home Basket Lens turns a receipt photo into a reviewed household purchase. It uses GPT-5.6 Sol to read global receipt formats and reconcile clear receipt lines against items the household already marked as bought.

The feature is deliberately not a generic chatbot. It completes one high-friction household task while keeping the person in control of what is saved.

## User flow

1. A signed-in household member opens Purchases and attaches a receipt.
2. Lens scans the image for the merchant, currency, final amount, and purchased lines.
3. GPT-5.6 compares each line with the household's bought basket items.
4. The result labels lines as `Basket match`, `New line`, or `Check`.
5. Matched lines remain tied to their existing basket items. Only unmatched lines enter the extra-items editor, preventing duplicates.
6. The member can edit names, quantities, categories, total, and merchant before recording the purchase.
7. Nothing is written to purchase history until the member presses the existing record-purchase action.

## Why GPT-5.6 Sol

- Image input handles photographed receipts without a separate OCR pipeline.
- Structured Outputs enforces the receipt response contract.
- Reasoning supports ambiguous totals and abbreviated product names.
- Household basket context lets the model reconcile rather than merely transcribe.
- The same callable backend serves web, Android, and iOS.

The model is configured as `gpt-5.6-sol` through the OpenAI Responses API with `store: false`, medium reasoning effort, low output verbosity, and a strict JSON schema.

## Safety and privacy

- Firebase Auth is required.
- The Cloud Function verifies household membership with Admin Firestore before analysis.
- The OpenAI key exists only in Google Secret Manager and is never included in the app bundle.
- A SHA-256 hash of the Firebase user ID is used as the OpenAI safety identifier; no email or display name is sent.
- Receipt images and extracted text are not written to function logs.
- Images are limited by MIME type and payload size.
- Usage is rate-limited per authenticated user.
- Model-provided basket IDs are accepted only when they exist in the server-fetched bought-item set.
- The member reviews the result before purchase history is changed.

## Architecture

```text
Expo app (web / Android / iOS)
  -> Firebase Auth token
  -> callable Cloud Function in us-west1
       -> verify household membership
       -> fetch bought basket context
       -> enforce rate limit
       -> OpenAI Responses API + GPT-5.6 Sol
       -> validate and ground strict JSON
  -> editable Lens review
  -> existing Firestore purchase transaction
```

## Operations

Set the API key by pasting only the key when prompted:

```powershell
firebase functions:secrets:set OPENAI_API_KEY --project household-manager-apps
```

Deploy the backend:

```powershell
npm run deploy:functions
```

Deploy the web experience, function, and rules together:

```powershell
npm run deploy:hackathon
```

Run verification:

```powershell
npm run typecheck
npm test
npm run lint
npm run functions:build
npm run functions:test
```

The Artifact Registry cleanup policy keeps function images for seven days to limit storage costs.

## Demo sequence

1. Add `Fresh milk` and `Brown bread` to the shared list.
2. Mark `Fresh milk` as bought.
3. Open Purchases and attach a receipt containing milk, bread, and a final total.
4. Show the animated gold scan line and GPT-5.6 Lens state.
5. Point out merchant, total, confidence, and basket-match counts.
6. Show `Fresh milk` as `Basket match` and `Brown bread` as `New line`.
7. Edit a line to demonstrate human control.
8. Record the purchase and show the shared history update.
