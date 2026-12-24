import test from "node:test";
import assert from "node:assert/strict";
import { visibleControls, selectedControl } from "../src/controlTabs.js";

const tabs = (...permissions) => visibleControls((code) => permissions.includes(code));
const keys = (items) => items.map(([key]) => key);
const children = (items, key) => keys(items.find(([id]) => id === key)[2]);

test("product signatory never opens underwriting, prices or actuarial data by default", () => {
  const groups = tabs("READ_PRODUCT", "SIGN_OFF_LEGAL");
  assert.deepEqual(keys(groups), ["products", "claims", "decisions"]);
  assert.deepEqual(children(groups, "claims"), ["limits"]);
  assert.deepEqual(children(groups, "products"), ["signoffs", "formulas", "price", "settings"]);
  assert.equal(selectedControl(groups, "underwriting")[0], "products");
});

test("stale selections after a role change fall back to the first permitted leaf", () => {
  const groups = tabs("READ_RATE_TABLE", "READ_POLICY");
  assert.deepEqual(children(groups, "products"), ["traces", "vectors"]);
  assert.equal(selectedControl(groups[0][2], "signoffs")[0], "traces");
  assert.deepEqual(children(groups, "documents"), ["sign"]);
  assert.ok(keys(groups).includes("investments"));
});

test("OCR permissions are alternatives and never imply e-signature access", () => {
  for (const code of ["ASSESS_CLAIM", "RELEASE_DOCUMENT", "UPDATE_CUSTOMER", "UNDERWRITE_APPLICATION"]) {
    assert.deepEqual(children(tabs(code), "documents"), ["extract"]);
  }
});

test("independent controls remain independent across departments", () => {
  assert.deepEqual(keys(tabs("READ_FINANCE")), ["payments", "decisions"]);
  assert.deepEqual(keys(tabs("READ_DISTRIBUTION")), ["distribution", "decisions"]);
  assert.deepEqual(children(tabs("READ_SCHEME"), "claims"), ["income", "rehab"]);
  assert.deepEqual(children(tabs("READ_SERVICE_CASE"), "claims"), ["fraud"]);
  assert.deepEqual(children(tabs("READ_REPORT"), "data"), ["ifrs"]);
  assert.deepEqual(children(tabs("READ_INTEGRATION"), "decisions"), ["decisions", "partials", "promote"]);
  assert.deepEqual(children(tabs("MIGRATE_DATA"), "decisions"), ["decisions", "partials", "opening"]);
  assert.deepEqual(keys(tabs("READ_AUDIT")), ["ai", "decisions"]);
  assert.equal(visibleControls(() => true).length, 12);
});
