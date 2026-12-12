// Checks the catalog validation in scripts/seed-catalog.js (no emulator needed).
const { test } = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { validateCatalog } = require("../scripts/seed-catalog");

const item = (id, extra = {}) => ({ id, name: `Item ${id}`, price: 10, imageUrl: "https://example.com/a.jpg", ...extra });

test("the example catalog is valid", () => {
  const example = require(path.join(__dirname, "..", "data", "catalog.example.json"));
  assert.deepStrictEqual(validateCatalog(example), []);
});
test("rejects ids repeated across categories", () => {
  const errors = validateCatalog([
    { title: "Hats", items: [item(1)] },
    { title: "Shoes", items: [item(1)] },
  ]);
  assert.match(errors.join(), /used more than once/);
});
test("rejects bad prices, image addresses, titles and unknown fields", () => {
  const errors = validateCatalog([
    { title: "Hats & Caps", items: [item(1, { price: "10" }), item(2, { imageUrl: "http://x" }), item(3, { colour: "red" })] },
  ]);
  assert.strictEqual(errors.length, 4);
});
test("rejects duplicate category titles and empty files", () => {
  assert.match(validateCatalog([{ title: "Hats", items: [item(1)] }, { title: "hats", items: [item(2)] }]).join(), /duplicate title/);
  assert.ok(validateCatalog([]).length > 0);
});
