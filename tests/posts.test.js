import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../api/posts.js';

test('only published, safe URLs, no private fields', () => {
  const rows = normalize({ data: { posts: [
    { id: 1, status: 'draft', content: 'private' },
    { id: 2, status: 'published', content: 'public', media_urls: ['https://example.com/a.jpg'], permalink: 'javascript:alert(1)', secret: 'hidden' },
    { id: 3, status: 'scheduled', content: 'future' },
    { id: 4, status: 'rejected', content: 'nope' },
  ] } });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].caption, 'public');
  assert.equal(rows[0].url, null);
  assert.equal(rows[0].image, 'https://example.com/a.jpg');
  assert.equal(rows[0].secret, undefined);
});
test('dedupes cross-posts, strips HTML, sorts newest first, uses remote_url', () => {
  const rows = normalize([
    { id: 'a', status: 'published', content: 'Fresh fade <b>today</b>', publish_time: '2026-01-01T00:00:00Z', social_profiles: [{ remote_url: 'https://instagram.com/p/1' }] },
    { id: 'b', status: 'published', content: 'Fresh fade today', publish_time: '2026-01-01T00:00:00Z' },
    { id: 'c', status: 'published', content: 'Newer one', publish_time: '2026-02-01T00:00:00Z' },
  ]);
  assert.deepEqual(rows.map(r => r.id), ['c', 'a']);
  assert.equal(rows[1].caption, 'Fresh fade today');
  assert.equal(rows[1].url, 'https://instagram.com/p/1');
});
test('videos are never used as images; http URLs rejected', () => {
  const rows = normalize([{ id: 1, status: 'published', content: 'x', media: ['https://x.com/v.mp4', 'http://x.com/a.jpg'] }]);
  assert.equal(rows[0].image, null);
});
test('unexpected response fails closed', () => assert.throws(() => normalize({ error: 'bad' })));

test('published video-only and unknown format posts remain visible, drafts excluded', () => {
 const rows = normalize([{id:1,status:'published',media:[{type:'video',url:'https://example.com/clip.mp4'}]},{id:2,status:'published'},{id:3,status:'draft',video_url:'https://example.com/private.mp4'}]);
 assert.equal(rows.length,2); assert.equal(rows[0].video,'https://example.com/clip.mp4'); assert.equal(rows[0].image,null);
});
