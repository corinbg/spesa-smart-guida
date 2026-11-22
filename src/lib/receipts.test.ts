import { describe, test } from "node:test";
import { strict as assert } from "node:assert";
import { monthlyTotal, parseReceiptTotal } from "./receipts";

describe("Totale finale dello scontrino", () => {
  test("il totale è facoltativo", () => assert.equal(parseReceiptTotal(" "), null));
  test("64,80 viene salvato come 6480 centesimi", () => assert.equal(parseReceiptTotal("64,80"), 6480));
  test("accetta anche il punto e lo zero", () => {
    assert.equal(parseReceiptTotal("64.8"), 6480);
    assert.equal(parseReceiptTotal("0"), 0);
  });
  test("rifiuta negativi e frazioni di centesimo", () => {
    assert.throws(() => parseReceiptTotal("-1"));
    assert.throws(() => parseReceiptTotal("1,234"));
  });
  test("il riepilogo include soltanto importi del mese corrente", () => {
    assert.equal(monthlyTotal([
      { archived_at: "2026-11-15T12:00:00Z", total_cents: 6480 },
      { archived_at: "2026-11-16T12:00:00Z", total_cents: 2000 },
      { archived_at: "2026-11-17T12:00:00Z", total_cents: null },
      { archived_at: "2026-10-15T12:00:00Z", total_cents: 9000 },
      { archived_at: "2025-11-15T12:00:00Z", total_cents: 9000 },
    ], new Date("2026-11-15T12:00:00Z")), 8480);
  });
});