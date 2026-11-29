# Voice-to-Action: quick test guide

This branch adds retailer inventory navigation and a first best-deal ranking path to the existing Sarvam voice flow.

## Run locally

1. Use Node.js 22.12 or newer.
2. Install dependencies: `npm install`.
3. Start the API: `npm run dev`.
4. In another terminal start the web app: `npm run dev:web`.
5. Open the Vite URL, choose Voice Assistant, and speak or type a command.

The current VoiceSheet uses browser SpeechRecognition and sends the transcript to `POST /api/voice/sarvam`. Add `SARVAM_API_KEY` to the API environment to enable Sarvam Bulbul TTS; text-based commands and browser speech fallback work without it.

## Commands to try

- `Open my inventory` — switches to the retailer workspace and scrolls to Inventory & Stock.
- `Meri inventory kholo` — same navigation in Hinglish.
- `स्टॉक दिखाओ` — opens inventory from Hindi speech.
- `Show low stock items` — opens inventory filtered to quantities of 10 or fewer.
- `Find the best deal for rice near me` — searches matching products and prioritizes in-stock, verified offers by normalized pack price.
- `Find the best deal for me` — asks which product to compare because no product was named.

## Tests

Run `npm test` to execute the API test suite, including the new voice navigation tests.

## Scope and limitations

- Inventory reads the current demo CommerceStore data and default retailer selection in RetailerView. It is not tenant-secured yet. Before production, protect the inventory endpoint with requireAuth and requireRole, and derive the business ID from the authenticated user.
- Best-deal ranking compares normalized price per kg/litre for returned product matches. It is a catalog comparison, not a coupon or promotion engine.
- This change does not place orders, mutate stock, or perform irreversible actions by voice.
