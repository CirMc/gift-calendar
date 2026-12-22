# Gift Calendar

A customizable Advent calendar for giving someone experiences. Open a door to reveal a favor and one piece of a photo. When every door is open, read the final letter.

**[Try the interactive demo](https://cirmc.github.io/gift-calendar/)** · Spanish interface · No account required

![A winter calendar with numbered gift doors](preview.jpg)

## Make it yours

1. Select **Personalizar** to name the calendar, sender and recipient.
2. Pick 1–31 doors, a photo and a letter. Edit each favor, choose who offers it and set its number of uses.
3. Leave the start date blank for free opening, or unlock one door per day at midnight UTC.
4. Save and select **Probar como…** to see the other side. Redeem gifts in **Favores** and mark them complete in **Historial**.

Changing the gift list restarts the doors and achievements. Previous redemptions remain in the history. Use **Recargar usos** to refill the gifts without closing the doors.

## Two modes

| | Browser demo | Self-hosted |
|---|---|---|
| Storage | Local storage in one browser | Your own Cloudflare D1 database |
| Participants | Switch roles on one device | Two private links and a recipient QR |
| Surprises | Hidden in the interface | Filtered on the server |
| Sharing | The demo URL opens an independent copy | One shared calendar per deployment |

The public demo never uploads your entries to a backend. Local storage can be read by scripts on the same origin. Use sample data on shared devices. **Borrar datos y restaurar demo** removes the saved calendar in that browser. Clearing site data also deletes it.

## Development

Use Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The static build in `dist/` can be hosted at any subpath. The project uses Vite, browser JavaScript, a TypeScript Web Audio module, local fonts and QRCode. The server and demo share the same state transitions in `calendar.js`. The app resizes photos in the browser. Choose a smaller image if the calendar exceeds the 1.6 MB state limit.

## Optional shared calendar

Deploy your own Cloudflare Worker with D1. Never commit your deployment configuration, tokens, invitation links or user content.

1. Copy `wrangler.example.json` to `wrangler.json`. Set a unique Worker name. Run the following and paste your new database ID into the copy.

```sh
npx wrangler login
npx wrangler d1 create gift-calendar
```

2. Create a local `.env.production.local` containing only `VITE_SHARED=1`. Build and deploy. Until both secrets are set, the API rejects access.

```sh
npx wrangler d1 execute gift-calendar --remote --file=schema.sql
npm run build
npx wrangler deploy
npx wrangler secret put OWNER
npx wrangler secret put GUEST
```

3. Use a password manager to generate two different random 64-character hexadecimal strings. Enter one at each secret prompt and keep them private. Open your Worker URL followed by `/#` and your OWNER string. Personalize the gifts, save, then use **QR para quien recibe** to download the guest invitation. Anyone with a link can act as that participant. Rotate the matching secret to revoke it. Access lasts for the browser tab session. Keep the link for later visits.

The recipient can see redeemed favors in history even after a reset. Use a fresh database for a different recipient. Changes sync every 20 seconds when the calendar is visible and no dialog is open. Concurrent edits are rejected to prevent double redemption. Remove the local environment flag before rebuilding the static demo.

## License

MIT for the project code. Bundled dependencies and fonts retain their own licenses.
