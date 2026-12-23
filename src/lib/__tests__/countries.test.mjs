import test from "node:test";
import assert from "node:assert/strict";
import { countryDisplayName, countryOptionLabel } from "../countries.ts";

test("Panafricain s'affiche sans jamais montrer XA", () => {
  assert.equal(countryDisplayName({ code: "XA", name: "XA" }), "Panafricain 🌍");
  assert.equal(countryDisplayName(null, "XA"), "Panafricain 🌍");
  assert.equal(countryDisplayName({ id: "XA", name: "Panafricain", flagEmoji: "🌍" }), "Panafricain 🌍");
  assert.equal(countryOptionLabel({ code: "XA", name: "Panafricain" }), "Panafricain 🌍");
});

test("les autres pays gardent leur nom", () => {
  assert.equal(countryDisplayName({ code: "TG", name: "Togo" }), "Togo");
  assert.equal(countryDisplayName(null, "ML"), "ML");
  assert.equal(countryOptionLabel({ code: "ML", name: "Mali", flagEmoji: "🇲🇱" }), "🇲🇱 Mali");
});
