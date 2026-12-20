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
  ].map((store) => ({
    ...store,
    affluenza_oraria: Array.from({ length: 24 }, () => store.affluenza),
  })),
});

describe("Confronto AI del totale spesa", () => {
  test("converte i totali e le affluenze di tutti i supermercati", () => {
    const result = parseEstimateOutput(validOutput);
    assert.equal(result.stores.length, 5);
    assert.deepEqual(result.stores[0], {
      supermercato: "Esselunga",
      totalCents: 6480,
      crowd: "media",
      hourlyCrowd: Array.from({ length: 24 }, () => "media"),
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

  test("richiede un livello valido per tutte le 24 ore", () => {
    const incomplete = JSON.parse(validOutput);
    incomplete.negozi[0].affluenza_oraria.pop();
    assert.throws(() => parseEstimateOutput(JSON.stringify(incomplete)));
    const invalid = JSON.parse(validOutput);
    invalid.negozi[0].affluenza_oraria[5] = "molta";
    assert.throws(() => parseEstimateOutput(JSON.stringify(invalid)));
  });

  test("il badge usa la stessa previsione del grafico all'ora del calcolo", () => {
    const output = JSON.parse(validOutput);
    output.negozi[0].affluenza_oraria[14] = "alta";
    assert.equal(parseEstimateOutput(JSON.stringify(output), "14:27").stores[0]?.crowd, "alta");
    assert.equal(parseEstimateOutput(JSON.stringify(output), "00:00").stores[0]?.crowd, "media");
    assert.equal(
      parseEstimateOutput(JSON.stringify(output), "23:59").stores[0]?.hourlyCrowd.length,
      24,
    );
  });
});
