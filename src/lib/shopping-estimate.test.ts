import { describe, test } from "node:test";
import { strict as assert } from "node:assert";

import { parseEstimateOutput } from "./shopping-estimate";

describe("Stima AI del totale spesa", () => {
  test("converte il totale complessivo restituito in centesimi", () => {
    assert.deepEqual(parseEstimateOutput('{"totale_centesimi":6480}'), { totalCents: 6480 });
  });

  test("rifiuta importi negativi o non interi", () => {
    assert.throws(() => parseEstimateOutput('{"totale_centesimi":-100}'));
    assert.throws(() => parseEstimateOutput('{"totale_centesimi":64.8}'));
  });

  test("rifiuta risposte senza un totale valido", () => {
    assert.throws(() => parseEstimateOutput('{"testo":"circa 65 euro"}'));
    assert.throws(() => parseEstimateOutput("non JSON"));
  });
});
