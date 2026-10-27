// Moves the Vercel Blob images (already downloaded into image-backup/ by downloadBlobImages.js)
// to Cloudinary, then rewrites every Blob URL stored in MongoDB to its new Cloudinary URL.
// Never deletes or changes anything on Vercel Blob, so the old links keep working as a backup.
//
// Usage (from the project root):
//   node server/migrateBlobToCloudinary.js           -> upload images + show what DB changes WOULD be made
//   node server/migrateBlobToCloudinary.js --apply   -> same, then actually update MongoDB
//
// Safe to re-run: already-uploaded files are skipped (image-backup/cloudinary-map.json), and
// before --apply writes anything, the original documents are saved to image-backup/db-backup-*.json.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';

try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const APPLY = process.argv.includes('--apply');
const BACKUP_DIR = path.resolve(__dirname, '../image-backup');
const MAP_FILE = path.join(BACKUP_DIR, 'cloudinary-map.json');
const BLOB_URL_RE = /https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/[^"'\s)<>\\]+/gi;

const requireEnv = (name) => {
  if (!process.env[name]) {
    console.error(`Missing ${name} in .env`);
    process.exit(1);
  }
  return process.env[name];
};

cloudinary.config({
  cloud_name: requireEnv('CLOUDINARY_CLOUD_NAME'),
  api_key: requireEnv('CLOUDINARY_API_KEY'),
  api_secret: requireEnv('CLOUDINARY_API_SECRET'),
  secure: true
});

// Step 1: upload every downloaded file, keeping its Blob path (minus extension) as the public_id
const uploadImages = async () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(BACKUP_DIR, 'manifest.json'), 'utf8'));
  const map = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {};
  const todo = manifest.filter((r) => r.relPath && !map[r.url]);
  console.log(`Uploading ${todo.length} files to Cloudinary (${Object.keys(map).length} already done)...`);

  let failed = 0;
  for (const { url, relPath } of todo) {
    const file = path.join(BACKUP_DIR, relPath);
    if (!fs.existsSync(file)) {
      console.log(`  [missing locally] ${relPath}`);
      failed++;
      continue;
    }
    try {
      const result = await cloudinary.uploader.upload(file, {
        public_id: relPath.replace(/\.[^./]+$/, ''),
        resource_type: 'auto',
        overwrite: false
      });
      map[url] = result.secure_url;
      fs.writeFileSync(MAP_FILE, JSON.stringify(map, null, 2));
      console.log(`  [uploaded] ${relPath}`);
    } catch (err) {
      failed++;
      console.log(`  [error] ${relPath} — ${err.message}`);
    }
  }
  console.log(`Upload done: ${Object.keys(map).length} mapped, ${failed} failed.\n`);
  return map;
};

// Recursively replaces Blob URLs inside strings (also catches URLs embedded in blog/page HTML).
// Only plain objects and arrays are walked, so ObjectIds, Dates etc. are left untouched.
const replaceUrls = (value, map, unmapped) => {
  if (typeof value === 'string') {
    return value.replace(BLOB_URL_RE, (u) => {
      if (map[u]) return map[u];
      unmapped.add(u);
      return u;
    });
  }
  if (Array.isArray(value)) return value.map((v) => replaceUrls(v, map, unmapped));
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceUrls(v, map, unmapped)]));
  }
  return value;
};

// Step 2: find every document in every collection that still points at Blob, and rewrite it
const updateDatabase = async (map) => {
  await mongoose.connect(requireEnv('MONGODB_URI'), { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db;
  const { EJSON } = mongoose.mongo.BSON;
  const collections = await db.listCollections().toArray();
  const unmapped = new Set();
  const originals = {};
  const changes = [];

  for (const { name } of collections) {
    const docs = await db.collection(name).find({}).toArray();
    let count = 0;
    for (const doc of docs) {
      const updated = replaceUrls(doc, map, unmapped);
      if (EJSON.stringify(updated) !== EJSON.stringify(doc)) {
        (originals[name] ||= []).push(doc);
        changes.push({ name, doc: updated });
        count++;
      }
    }
    if (count) console.log(`  ${name}: ${count} documents to update`);
  }
  console.log(`Total: ${changes.length} documents would change.`);
  if (unmapped.size) {
    console.log(`\nWARNING: ${unmapped.size} Blob URLs in the DB have no Cloudinary copy and will stay as-is:`);
    [...unmapped].forEach((u) => console.log(`  ${u}`));
  }

  if (!APPLY) {
    console.log('\nDry run only — nothing written. Re-run with --apply to update MongoDB.');
  } else if (changes.length) {
    const backupFile = path.join(BACKUP_DIR, `db-backup-${Date.now()}.json`);
    fs.writeFileSync(backupFile, EJSON.stringify(originals, null, 2, { relaxed: false }));
    console.log(`\nOriginal documents saved to ${backupFile}`);
    for (const { name, doc } of changes) {
      await db.collection(name).replaceOne({ _id: doc._id }, doc);
    }
    console.log(`Updated ${changes.length} documents.`);
  }
  await mongoose.disconnect();
};

const main = async () => {
  const map = await uploadImages();
  await updateDatabase(map);
};

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
