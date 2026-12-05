# Essential Barbershop: Hermosa Beach, CA

Static site (`/public`) plus two Vercel serverless routes (`/api`). No framework, no build step, no runtime dependencies.
Fonts (Big Shoulders, Instrument Sans) are self-hosted WOFF2, SIL OFL licenses included in `/public/fonts`.

## Deploy (GitHub + Vercel)
1. Push this folder to a GitHub repo, import it in Vercel. Framework preset: **Other**. Output directory is already `public` in `vercel.json`.
2. Add environment variables (Project, Settings, Environment Variables):
   - `SQUARE_BOOKING_URL` (optional): Jeremy's real booking link for an external fallback
   - `ROBINREACH_API_KEY`: a **brand key for Essential Barbershop only** (never a master key)
3. Redeploy. Every Book button navigates to the embedded booking section.

Local preview: `npm run dev` (http://localhost:3000). Tests: `npm test`.

## Square embedded booking (V4)
The exact official Square widget supplied by Jeremy is embedded in `public/index.html` in `#booking`. All existing booking CTAs, including service rows, mobile navigation and the sticky booking bar, scroll to that section. No Square API key is required. The phone link remains available in case the widget is blocked.

Optional external fallback: in Square Dashboard > Appointments > Online Booking > Channels > Add your booking flow to an existing site > Get URL, copy the public booking URL to `SQUARE_BOOKING_URL` in Vercel. The fallback is shown below the embedded widget when configured; it does not replace the embedded flow.

Keep `ROBINREACH_API_KEY` in Vercel unchanged. To update the existing repository, replace `public/index.html`, `public/styles.css`, `public/site.js`, `public/privacy.html` and optionally `README.md` with these files. Commit to the existing production branch. Vercel should deploy automatically. Verify the booking section on desktop and mobile with the real Square widget; confirm the six services and availability, without creating a real appointment unless the client approves. The code is not a custom payment or booking system.

## RobinReach feed (Fresh from the Chair)
`GET /api/posts` is read-only and server-side. The key never reaches the browser. It returns only published posts, strips HTML, rejects non-https URLs, removes cross-posted duplicates, sorts newest first, caches ~4 min at the edge, and on any failure the page shows an Instagram fallback. No dummy posts, ever.

**Verified** (robinreach.com/api): base URL `https://robinreach.com/api/v1`, `Authorization: Bearer <key>`, brand vs master keys, 429 + `Retry-After`, signed webhooks.
**Not verified**: the public docs did not expose the `GET /posts` response schema, media field names or pagination. `api/posts.js` accepts several plausible shapes and fails closed. **Before launch:** deploy with the real key, open `/api/posts`, and compare to https://robinreach.com/api-docs. If it returns `[]` or a 502, send me one sample response and I'll adjust `normalize()` (about 5 minutes).
Webhooks (`post.published`, HMAC `X-RobinReach-Signature`) are not needed for a cached read-only feed, so none were added.

## Gallery
Add approved photos to `public/gallery/` and list them in `public/gallery.json`:
`[{"src":"/gallery/fade-01.webp","alt":"Skin fade, side profile","w":1200,"h":1500}]`
Empty file = Instagram state. Compress to WebP (about 1600px long edge) first. Includes keyboard and swipe lightbox.

## Needs client confirmation
- **Hours and prices** shown come from Google's business listing (Mon 9:30-4:30, Tue-Fri 9:30-7, Sat 9-2, Sun closed; $50 / $70 / $40 / $30). Square is the real source. Confirm they're current.
- Jeremy's portrait (the About section uses the sunset emblem until then): swap the `.portrait-art` markup in `index.html`.
- Whether to show **every** published post or only an approved label/tag (the public docs show no label field).
- Canonical and Open Graph image now use the connected domain essentialbarbershophb.com.
- Privacy page is a short draft. Jeremy should approve it.
- The Google rating (4.9, 103 reviews) in About is a point-in-time figure from Google. Remove or update if it drifts.
