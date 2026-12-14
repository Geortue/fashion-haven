#!/usr/bin/env node
// Loads the product catalog from a JSON file into Firestore's `categories`
// collection, one document per category (document id = lowercase title).
//
// It uses the Firebase Admin SDK, which bypasses security rules, so it needs
// a service-account key: Firebase console > Project settings > Service accounts
// > Generate new private key. Keep that file out of git.
//
// Usage:
//   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
//     npm run seed:catalog -- data/catalog.json [--dry-run] [--prune]
//
//   --dry-run  check the file and show what would change, write nothing
//   --prune    also delete categories that are in Firestore but not in the file
//
// To try it against the local emulator instead of a real project, set
// FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 and GCLOUD_PROJECT=demo-fashion-haven.
const fs = require("fs");
const path = require("path");

// Returns a list of problems; an empty list means the catalog is valid.
function validateCatalog(catalog) {
  const errors = [];
  if (!Array.isArray(catalog) || catalog.length === 0) {
    return ["The file must contain a non-empty JSON array of categories."];
  }
  const seenTitles = new Set();
  const seenIds = new Set();
  catalog.forEach((category, c) => {
    const where = `category ${c + 1}`;
    if (typeof category.title !== "string" || !category.title.trim()) {
      errors.push(`${where}: "title" must be a non-empty string.`);
      return;
    }
    const key = category.title.toLowerCase();
    if (!/^[a-z0-9-]+$/.test(key)) {
      errors.push(`${where} ("${category.title}"): title may only use letters, numbers and hyphens, because it becomes the page address /shop/${key}.`);
    }
    if (seenTitles.has(key)) errors.push(`${where}: duplicate title "${category.title}".`);
    seenTitles.add(key);
    if (!Array.isArray(category.items) || category.items.length === 0) {
      errors.push(`${where} ("${category.title}"): "items" must be a non-empty array.`);
      return;
    }
    category.items.forEach((item, i) => {
      const itemWhere = `${category.title} item ${i + 1}`;
      // The cart identifies products by id, so ids must be unique across all categories.
      if (!Number.isInteger(item.id) && !(typeof item.id === "string" && item.id.trim())) {
        errors.push(`${itemWhere}: "id" must be a whole number or a non-empty string.`);
      } else if (seenIds.has(item.id)) {
        errors.push(`${itemWhere}: id ${JSON.stringify(item.id)} is used more than once (ids must be unique across the whole catalog).`);
      } else {
        seenIds.add(item.id);
      }
      if (typeof item.name !== "string" || !item.name.trim()) {
        errors.push(`${itemWhere}: "name" must be a non-empty string.`);
      }
      if (typeof item.price !== "number" || !Number.isFinite(item.price) || item.price <= 0) {
        errors.push(`${itemWhere}: "price" must be a number greater than 0.`);
      }
      if (typeof item.imageUrl !== "string" || !/^https:\/\//.test(item.imageUrl)) {
        errors.push(`${itemWhere}: "imageUrl" must be an https:// address.`);
      }
      const extra = Object.keys(item).filter((k) => !["id", "name", "price", "imageUrl"].includes(k));
      if (extra.length) errors.push(`${itemWhere}: unknown field(s) ${extra.join(", ")}.`);
    });
  });
  return errors;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const prune = args.includes("--prune");
  const file = args.find((arg) => !arg.startsWith("--"));
  if (!file) {
    console.error("Usage: npm run seed:catalog -- <catalog.json> [--dry-run] [--prune]");
    process.exit(1);
  }

  const catalog = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  const errors = validateCatalog(catalog);
  if (errors.length) {
    console.error(`${file} has ${errors.length} problem(s):\n  - ${errors.join("\n  - ")}`);
    process.exit(1);
  }
  const itemCount = catalog.reduce((n, c) => n + c.items.length, 0);
  console.log(`${file}: ${catalog.length} categories, ${itemCount} products, valid.`);

  const { initializeApp, applicationDefault } = require("firebase-admin/app");
  const { getFirestore } = require("firebase-admin/firestore");
  const usingEmulator = Boolean(process.env.FIRESTORE_EMULATOR_HOST);
  initializeApp(usingEmulator ? { projectId: process.env.GCLOUD_PROJECT } : { credential: applicationDefault() });
  const db = getFirestore();
  const collection = db.collection("categories");

  const existing = await collection.get();
  const wanted = new Set(catalog.map((c) => c.title.toLowerCase()));
  const toDelete = prune ? existing.docs.filter((d) => !wanted.has(d.id)).map((d) => d.id) : [];
  const leftAlone = prune ? [] : existing.docs.filter((d) => !wanted.has(d.id)).map((d) => d.id);

  console.log(`Target: ${usingEmulator ? `emulator at ${process.env.FIRESTORE_EMULATOR_HOST}` : `project ${db.projectId || "(from credentials)"}`}`);
  console.log(`Will write: ${[...wanted].join(", ")}`);
  if (toDelete.length) console.log(`Will delete: ${toDelete.join(", ")}`);
  if (leftAlone.length) console.log(`Not in the file, left as is (use --prune to delete): ${leftAlone.join(", ")}`);
  if (dryRun) {
    console.log("Dry run: nothing written.");
    return;
  }

  const batch = db.batch();
  for (const category of catalog) {
    const items = category.items.map(({ id, name, price, imageUrl }) => ({ id, name, price, imageUrl }));
    batch.set(collection.doc(category.title.toLowerCase()), { title: category.title, items });
  }
  toDelete.forEach((id) => batch.delete(collection.doc(id)));
  await batch.commit();
  console.log("Catalog saved.");
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
  });
}

module.exports = { validateCatalog };
