#!/usr/bin/env node
// Gives (or removes) the admin role for a user, which firestore.rules checks
// before allowing changes to the catalog from the app. The user must sign out
// and back in for the change to take effect.
//
// Usage:
//   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
//     npm run set-admin -- someone@example.com [--remove]
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const args = process.argv.slice(2);
const remove = args.includes("--remove");
const email = args.find((arg) => !arg.startsWith("--"));

if (!email) {
  console.error("Usage: npm run set-admin -- <email> [--remove]");
  process.exit(1);
}

(async () => {
  initializeApp({ credential: applicationDefault() });
  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  const claims = { ...(user.customClaims || {}) };
  if (remove) delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(user.uid, claims);
  console.log(`${email} is ${remove ? "no longer" : "now"} an admin. They need to sign in again.`);
})().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
