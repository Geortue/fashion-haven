#!/usr/bin/env node
// Fails the build when the Firebase environment variables are missing, so a
// misconfigured deploy never goes live (Netlify keeps the previous one).
// Runs automatically before `npm run build` (the "prebuild" script).
const fs = require("fs");
const path = require("path");

const REQUIRED = [
  "REACT_APP_FIREBASE_API_KEY",
  "REACT_APP_FIREBASE_AUTH_DOMAIN",
  "REACT_APP_FIREBASE_PROJECT_ID",
  "REACT_APP_FIREBASE_STORAGE_BUCKET",
  "REACT_APP_FIREBASE_MESSAGING_SENDER_ID",
  "REACT_APP_FIREBASE_APP_ID",
];

// Create React App reads these files at build time, so count them too.
const envFiles = [".env.production.local", ".env.local", ".env.production", ".env"];
const fromFiles = {};
for (const file of envFiles) {
  const fullPath = path.join(__dirname, "..", file);
  if (!fs.existsSync(fullPath)) continue;
  for (const line of fs.readFileSync(fullPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && match[2] && !(match[1] in fromFiles)) fromFiles[match[1]] = match[2];
  }
}

const missing = REQUIRED.filter((name) => !process.env[name] && !fromFiles[name]);

if (missing.length > 0) {
  console.error(
    `\nMissing Firebase settings: ${missing.join(", ")}\n` +
      "Locally: copy .env.example to .env.local and fill it in.\n" +
      "On Netlify: add them under Site configuration > Environment variables.\n"
  );
  process.exit(1);
}
console.log("Firebase environment variables found.");
