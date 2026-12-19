// GET /api/posts: read-only, server-side RobinReach feed.
// VERIFIED from robinreach.com/api: base URL https://robinreach.com/api/v1, `Authorization: Bearer <key>`,
// brand keys are scoped to one brand, 429 + Retry-After on throttling, webhook post objects use
// id/status/content/social_profiles[].remote_url.
// NOT VERIFIED (public docs page did not expose the GET /posts schema): the list envelope, media field names,
// pagination params. normalize() therefore accepts several plausible shapes and fails closed.
// Confirm against https://robinreach.com/api-docs with a real key before launch (see README).
const BASE = 'https://robinreach.com/api/v1';
const MAX_POSTS = 6;

const safeURL = v => {
  try { const u = new URL(v); return u.protocol === 'https:' && !u.username && !u.password ? u.href : null; }
  catch { return null; }
};
const clean = s => String(s ?? '').replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
const isVideo = u => /\.(mp4|mov|webm|m4v|pdf)(\?|$)/i.test(u);

export function normalize(payload, diagnostic = false) {
  const list = Array.isArray(payload)
    ? payload
    : [payload?.posts, payload?.data, payload?.data?.posts, payload?.data?.items, payload?.items].find(Array.isArray);
  if (!list) throw new Error('Unrecognized response shape');

  if (diagnostic) {
    const statuses = {};
    for (const p of list) {
      const raw = String(p?.status ?? 'missing').toLowerCase();
      const status = /^[a-z_-]{1,32}$/.test(raw) ? raw : 'other';
      statuses[status] = (statuses[status] || 0) + 1;
    }
    console.info('RobinReach diagnostic', JSON.stringify({ received: list.length, statuses, published: list.filter(p => p?.status === 'published').length }));
  }
  const seen = new Set();
  return list
    .filter(p => p && p.status === 'published')            // drafts, scheduled, failed, rejected never pass
    .map(p => {
      const media = [
        ...(Array.isArray(p.media_urls) ? p.media_urls : []),
        ...(Array.isArray(p.attachments) ? p.attachments : []),
        ...(Array.isArray(p.media) ? p.media : []),
      ];
      const nested = p.content && typeof p.content === "object" ? p.content : {};
      for (const obj of [p, nested]) {
        for (const k of ["media", "media_urls", "attachments", "videos", "images", "media_files"]) {
          if (Array.isArray(obj[k])) media.push(...obj[k]);
        }
        for (const k of ["video_url", "image_url", "thumbnail_url"]) if (obj[k]) media.push({[k]: obj[k]});
      }
      const video = media.map(m => {
        if (typeof m === "string") return /\.(mp4|mov|webm|m4v)([?#]|$)/i.test(m) ? safeURL(m) : null;
        const u = m?.video_url || m?.url || m?.src || m?.file_url;
        return m?.video_url || /video/i.test(String(m?.type || m?.mime_type || m?.media_type || "")) || /\.(mp4|mov|webm|m4v)([?#]|$)/i.test(u || "") ? safeURL(u) : null;
      }).find(Boolean) || null;
      const image = media
        .map(m => (typeof m === 'string' ? m : m?.thumbnail_url || m?.image_url || ( /video/i.test(String(m?.type || m?.mime_type || m?.media_type || "")) ? null : m?.url)))
        .map(safeURL)
        .find(u => u && !isVideo(u)) || null;
      const caption = clean(typeof p.content === 'string' ? p.content : (nested.text || nested.caption || p.caption || p.text)).slice(0, 600);
      const profiles = Array.isArray(p.social_profiles) ? p.social_profiles : [];
      const url = safeURL(p.permalink || p.public_url || p.post_url) || profiles.map(s => safeURL(s?.remote_url)).find(Boolean) || null;
      return { id: String(p.id ?? ''), caption, image, video, date: p.published_at || p.publish_time || null, url };
    })
    .filter(p => {                                           // same caption cross-posted to several networks = one card
      const k = p.caption.toLowerCase().replace(/\s+/g, ' ').slice(0, 160) || p.id || p.video || p.image || p.url;
      if (seen.has(k)) return false; seen.add(k); return true;
    })
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
    .slice(0, MAX_POSTS);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).end(); }
  const key = process.env.ROBINREACH_API_KEY;
  console.info('RobinReach diagnostic: API key configured:', Boolean(key));
  if (!key) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ posts: [] }); }
  try {
    const url = new URL(`${BASE}/posts`);
    url.searchParams.set('status', 'published');
    url.searchParams.set('page', '1');
    const r = await fetch(url, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(7000), redirect: 'error' });
    if (r.status === 429) throw new Error('Upstream rate limited');
    if (!r.ok) throw new Error(`Upstream HTTP ${r.status}`);
    console.info('RobinReach diagnostic: upstream HTTP', r.status);
    const payload = await r.json();
    const rows = Array.isArray(payload) ? payload : [payload?.posts, payload?.data, payload?.data?.posts, payload?.data?.items, payload?.items].find(Array.isArray);
    const sample = rows?.find(p => p?.status === "published");
    if (sample) console.info("RobinReach published field names", JSON.stringify({ post: Object.keys(sample), content: sample.content && typeof sample.content === "object" ? Object.keys(sample.content) : [], media: [sample.media, sample.attachments, sample.media_urls, sample.content?.media].filter(Array.isArray).map(a => a.slice(0, 1).map(m => m && typeof m === "object" ? Object.keys(m) : typeof m)) }));
    const posts = normalize(payload, true);
    console.info('RobinReach diagnostic: displayed posts', posts.length);
    res.setHeader('Cache-Control', 'no-store');   // temporarily disable caching during diagnosis
    return res.status(200).json({ posts });
  } catch (e) {
    console.error('RobinReach feed unavailable:', e.message);   // message only, never key or body
    res.setHeader('Cache-Control', 'no-store');
    return res.status(502).json({ error: 'Feed temporarily unavailable' });
  }
}
