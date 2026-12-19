import { describe, test } from "node:test";
import { strict as assert } from "node:assert";

import { getShoppingMoment, parseEstimateOutput } from "./shopping-estimate";

const validOutput = JSON.stringify({
  negozi: [
    { supermercato: "Esselunga", totale_centesimi: 6480, affluenza: "media" },
    { supermercato: "Iperal", totale_centesimi: 6600, affluenza: "alta" },
    { supermercato: "Coop", totale_centesimi: 6500, affluenza: "media" },
    { supermercato: "Conad", totale_centesimi: 6400, affluenza: "bassa" },
    { supermercato: "Lidl", totale_centesimi: 5900, affluenza: "media" },
  ],
});

describe("Confronto AI del totale spesa", () => {
  test("converte i totali e le affluenze di tutti i supermercati", () => {
    const result = parseEstimateOutput(validOutput);
    assert.equal(result.stores.length, 5);
    assert.deepEqual(result.stores[0], {
      supermercato: "Esselunga",
      totalCents: 6480,
      crowd: "media",
    });
  });

  test("rifiuta importi negativi o non interi", () => {
    const negative = JSON.parse(validOutput);
    negative.negozi[0].totale_centesimi = -100;
    assert.throws(() => parseEstimateOutput(JSON.stringify(negative)));

    const fractional = JSON.parse(validOutput);
    fractional.negozi[0].totale_centesimi = 64.8;
    assert.throws(() => parseEstimateOutput(JSON.stringify(fractional)));
  });

  test("rifiuta risposte incomplete o con supermercati duplicati", () => {
    const missing = JSON.parse(validOutput);
    missing.negozi.pop();
    assert.throws(() => parseEstimateOutput(JSON.stringify(missing)));

    const duplicate = JSON.parse(validOutput);
    duplicate.negozi[1].supermercato = "Esselunga";
    assert.throws(() => parseEstimateOutput(JSON.stringify(duplicate)));
    assert.throws(() => parseEstimateOutput("non JSON"));
  });

  test("usa giorno e ora di Treviglio per la previsione di affluenza", () => {
    assert.deepEqual(getShoppingMoment(new Date("2026-12-19T16:27:00Z")), {
      giorno: "sabato",
      ora: "17:27",
    });
  });
});
