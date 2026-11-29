# Voice-to-Action: quick test guide

This branch extends the existing Sarvam voice flow with customer and retailer navigation, retailer inventory visibility, and a first best-deal ranking path.

## Run locally

1. Use Node.js 22.12 or newer.
2. Install dependencies: `npm install`.
3. Start the API: `npm run dev`.
4. In another terminal start the web app: `npm run dev:web`.
5. Open the Vite URL, choose Voice Assistant, and speak or type a command.

The current VoiceSheet uses browser SpeechRecognition and sends the transcript to `POST /api/voice/sarvam`. Add `SARVAM_API_KEY` to the API environment to enable Sarvam Bulbul TTS; text-based commands and browser speech fallback work without it.

## Commands to try

### Customer

- `Open home` — opens the customer shop feed.
- `Show nearby shops` — searches and displays nearby shops.
- `Open my cart` / `Mera cart kholo` — opens the customer cart.
- `Show my recent orders` / `Track last order` — opens order and service-booking history.
- `Find the best deal for rice near me` — searches matching products and prioritizes in-stock, verified offers by normalized pack price.
- `Find the best deal for me` — asks which product to compare because no product was named.
- `Find an electrician` — opens local service discovery.

### Retailer and partner workspaces

- `Open my inventory` / `Meri inventory kholo` — opens retailer inventory.
- `Show low stock items` — opens inventory filtered to quantities of 10 or fewer.
- `Open my shop dashboard` / `Show my dashboard` — opens the retailer workspace.
- `Show pending orders` — opens the retailer workspace to review incoming customer orders.
- `Open supplier workspace` — opens the supplier workspace.
- `Show courier jobs` — opens the courier workspace.

## Tests

Run `npm test` to execute the API test suite, including voice navigation coverage for customer, retailer, supplier, and courier flows.

## Scope and limitations

- Inventory reads the current demo CommerceStore data and default retailer selection in RetailerView. It is not tenant-secured yet. Before production, protect the inventory endpoint with requireAuth and requireRole, and derive the business ID from the authenticated user.
- Best-deal ranking compares normalized price per kg/litre for returned product matches. It is a catalog comparison, not a coupon or promotion engine.
- These voice intents navigate or read data only. They do not place orders, mutate stock, accept/reject orders, or perform financial actions. Add a preview and explicit confirmation step before enabling those mutations.
- The current CommerceStore is demo/in-memory state; persistence and user/business scoping must be completed before treating these flows as production-ready.
