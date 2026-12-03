# Essential Barbershop
A dependency-free, responsive static website with two Vercel serverless endpoints. No build step, no framework runtime. Uses Google Fonts (Big Shoulders, Instrument Sans) with system fallbacks. Logo extracted from the supplied original artwork. No unapproved stock or customer photography. Site copy and service categories are draft marketing copy; have Jeremy confirm the exact service menu and experience claim before launch.

## Preview
Node 20+: `npm run dev` then open http://localhost:3000. `npm test` runs the API normalization tests. For local environment values: `node --env-file=.env dev.js` after creating `.env` from `.env.example`. Never commit `.env`.

## Deploy
Upload this project's contents (not the enclosing ZIP) to a GitHub repo. Import in Vercel, framework Other, leave build command blank and output directory `public` (already in vercel.json). Add server environment variables below and redeploy. Commercial hosting plan terms/fees are separate. Connect the client-owned domain using Vercel's DNS instructions in GoDaddy; client pays domain registrar directly.

## Square Appointments
The supplied link was a general Square product page, not Jeremy's booking page. In Jeremy's Square Dashboard: Appointments > Online Booking > Booking channels. Enable online booking and copy his actual published booking URL. Set `SQUARE_BOOKING_URL` in Vercel (supports squareup.com and square.site domains). All appointment buttons switch from click-to-call to his real Square booking flow. Do not create a custom payment or calendar flow. Confirm service menu, prices and availability in Square; test on mobile. Docs: https://squareup.com/help/us/en/article/5355-set-up-online-booking-with-square-appointments

## RobinReach
Assumption: new content published through RobinReach should appear in the website's Updates section. The read-only feed calls `GET https://robinreach.com/api/v1/posts?status=published&page=1` with a server-only Bearer brand API key. It independently excludes every non-published status, returns only a public-field allowlist, and renders text safely. It uses 180-second CDN caching and a 3-minute visible-page refresh. No database or scheduled task required. Only posts that are published through RobinReach and returned by this endpoint can appear; no direct social account scraping. Without credentials the Instagram link remains functional. The API response shape/media fields are defensive adapters and MUST be checked against an actual account response (not verified live here); adjust `normalize()` if necessary. Do not use a master API key; choose the Essential brand only. Confirm the brand contains only posts approved for public website display. Videos can be added after confirming media field shape and permissions.

1. Jeremy signs in at robinreach.com > Integrations > API Keys. Requires an eligible plan (Bloom, Thrive or Scale).
2. Generate a brand-scoped API key for Essential. Set `ROBINREACH_API_KEY` in Vercel server-side environment variables; never put it in frontend code or GitHub.
3. Redeploy, visit `/api/posts` and verify only approved public posts, then check the Updates section. Publish a normal approved test post in RobinReach and confirm it appears after cache expiry. If media URLs expire or the real response uses a different schema, adapt the server endpoint. API reference: https://robinreach.com/api-docs and https://robinreach.com/api.
4. If client instead expects website-to-social posting, confirm that requirement separately before enabling write actions. This project intentionally never publishes or modifies social posts.

## Launch checklist
- Confirm real Square URL, actual services/pricing, business details, and approval of copy; no fake reviews or fake business photos.
- Ask for approved photos for a future gallery and confirm photo usage permissions.
- Confirm RobinReach plan, brand key and real feed behavior.
- Change the password shared in screenshots and use delegated access or a dedicated API key going forward. No passwords or account credentials included in this project.
- Test booking, directions, mobile navigation, HTTPS and DNS after deployment.

Business sources: https://www.atly.com/location/EssentialBarbershop1 and https://www.mysalonsuite.com/members/niqma3-jeremy-greene/; 15+ years and Instagram handle supplied in client screenshots. The public address and phone matched the salon directory. Service categories are provisional; no invented pricing or hours.
