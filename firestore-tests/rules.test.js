// Tests for firestore.rules against the local Firestore emulator.
// Run with: npm run test:rules
const { test, before, after, beforeEach } = require("node:test");
const fs = require("fs");
const path = require("path");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, Timestamp } = require("firebase/firestore");

let env;

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-fashion-haven",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") },
  });
});

after(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "categories/hats"), { title: "Hats", items: [] });
    await setDoc(doc(db, "users/alice"), {
      displayName: "Alice",
      email: "alice@example.com",
      createdAt: Timestamp.fromDate(new Date("2026-01-01")),
    });
  });
});

const anon = () => env.unauthenticatedContext().firestore();
const alice = () => env.authenticatedContext("alice").firestore();
const bob = () => env.authenticatedContext("bob").firestore();
const admin = () => env.authenticatedContext("admin1", { admin: true }).firestore();

// Catalog
test("anyone can read the catalog", async () => {
  await assertSucceeds(getDoc(doc(anon(), "categories/hats")));
});
test("signed-out visitors can't change the catalog", async () => {
  await assertFails(setDoc(doc(anon(), "categories/hats"), { title: "Hacked", items: [] }));
});
test("signed-in customers can't change the catalog", async () => {
  await assertFails(setDoc(doc(alice(), "categories/hats"), { title: "Hacked", items: [] }));
  await assertFails(deleteDoc(doc(alice(), "categories/hats")));
});
test("admins can change the catalog", async () => {
  await assertSucceeds(setDoc(doc(admin(), "categories/shoes"), { title: "Shoes", items: [] }));
  await assertSucceeds(deleteDoc(doc(admin(), "categories/shoes")));
});

// User profiles
test("a user can read their own profile", async () => {
  await assertSucceeds(getDoc(doc(alice(), "users/alice")));
});
test("a user can't read someone else's profile", async () => {
  await assertFails(getDoc(doc(bob(), "users/alice")));
  await assertFails(getDoc(doc(anon(), "users/alice")));
});
test("a new user can create their own profile, as the app does on sign-up", async () => {
  await assertSucceeds(
    setDoc(doc(bob(), "users/bob"), { displayName: "Bob", email: "bob@example.com", createdAt: new Date() })
  );
});
test("Google sign-in profiles with no display name are allowed", async () => {
  await assertSucceeds(
    setDoc(doc(bob(), "users/bob"), { displayName: null, email: "bob@example.com", createdAt: new Date() })
  );
});
test("a user can't create a profile for someone else", async () => {
  await assertFails(
    setDoc(doc(bob(), "users/carol"), { displayName: "Carol", email: "c@example.com", createdAt: new Date() })
  );
});
test("a user can't give themselves extra fields such as an admin flag", async () => {
  await assertFails(
    setDoc(doc(bob(), "users/bob"), { displayName: "Bob", email: "b@example.com", createdAt: new Date(), admin: true })
  );
});
test("a user can change their display name but not their createdAt date", async () => {
  await assertSucceeds(updateDoc(doc(alice(), "users/alice"), { displayName: "Alice B" }));
  await assertFails(updateDoc(doc(alice(), "users/alice"), { createdAt: new Date() }));
});
test("a user can't edit someone else's profile", async () => {
  await assertFails(updateDoc(doc(bob(), "users/alice"), { displayName: "Not Alice" }));
});
test("profiles can't be deleted from the app", async () => {
  await assertFails(deleteDoc(doc(alice(), "users/alice")));
});
test("collections not listed in the rules are closed", async () => {
  await assertFails(setDoc(doc(alice(), "orders/1"), { total: 1 }));
  await assertFails(getDoc(doc(admin(), "orders/1")));
});
