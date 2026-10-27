// Downloads a local copy of every image/video stored in Vercel Blob, keeping the same
// folder structure (e.g. products/abc-main.jpg), so they can be re-hosted elsewhere.
// Read-only: it only fetches public URLs and never deletes or changes anything on Vercel.
//
// Usage (from the project root):
//   node server/downloadBlobImages.js [siteUrl]
// If BLOB_READ_WRITE_TOKEN is set, it also lists the Blob store directly, which catches
// files that no page links to any more.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const SITE_URL = (process.argv[2] || 'https://lolly-shop-5iml.vercel.app').replace(/\/$/, '');
const OUT_DIR = path.resolve(__dirname, '../image-backup');
const ENDPOINTS = [
  'products', 'brands', 'categories', 'media', 'settings', 'testimonials',
  'blogposts', 'custom-pages', 'offers', 'products-export'
];
const BLOB_URL_RE = /https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[^"'\s)<>\\]+/gi;

const collectFromSite = async (urls) => {
  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(`${SITE_URL}/api/${endpoint}`);
      if (!res.ok) {
        console.log(`  /api/${endpoint}: skipped (HTTP ${res.status})`);
        continue;
      }
      const found = (await res.text()).match(BLOB_URL_RE) || [];
      found.forEach((u) => urls.add(u));
      console.log(`  /api/${endpoint}: ${found.length} links`);
    } catch (err) {
      console.log(`  /api/${endpoint}: failed (${err.message})`);
    }
  }
};

const collectFromBlobStore = async (urls) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  const { list } = await import('@vercel/blob');
  let cursor;
  let count = 0;
  do {
    const page = await list({ cursor, limit: 1000 });
    page.blobs.forEach((b) => urls.add(b.url));
    count += page.blobs.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  console.log(`  Blob store listing: ${count} files`);
};

const download = async (url) => {
  const relPath = decodeURIComponent(new URL(url).pathname).replace(/^\/+/, '');
  const dest = path.join(OUT_DIR, relPath);
  if (fs.existsSync(dest)) return { url, relPath, status: 'exists' };
  const res = await fetch(url);
  if (!res.ok) return { url, relPath, status: `HTTP ${res.status}` };
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return { url, relPath, status: 'downloaded' };
};

const main = async () => {
  console.log(`Collecting Blob links from ${SITE_URL} ...`);
  const urls = new Set();
  await collectFromSite(urls);
  await collectFromBlobStore(urls);
  console.log(`\n${urls.size} unique files to download into ${OUT_DIR}\n`);

  const queue = [...urls];
  const results = [];
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      try {
        const r = await download(url);
        results.push(r);
        console.log(`  [${r.status}] ${r.relPath}`);
      } catch (err) {
        results.push({ url, status: `error: ${err.message}` });
        console.log(`  [error] ${url} — ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(results, null, 2));
  const ok = results.filter((r) => r.status === 'downloaded' || r.status === 'exists').length;
  console.log(`\nDone: ${ok}/${results.length} files saved. Manifest: image-backup/manifest.json`);
};

main();
