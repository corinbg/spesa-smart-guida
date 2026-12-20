import { createServerFn } from "@tanstack/react-start";

import { estimateInputSchema, parseEstimateOutput } from "./shopping-estimate";

function gatewayErrorMessage(code: string): string {
  if (code === "payment_required") {
    return "Il servizio AI non è disponibile per crediti insufficienti. Riprova dopo averli ripristinati.";
  }
  if (code === "rate_limited") {
    return "Il servizio AI è momentaneamente occupato. Attendi un poco e riprova.";
  }
  return "Non riesco a calcolare il confronto in questo momento. Riprova tra poco.";
}

export const estimateShoppingTotal = createServerFn({ method: "POST" })
  .inputValidator((data) => estimateInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { GatewayError, streamResponse } = await import("@lovable.dev/ai-gateway");

    try {
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        input: [
          {
            role: "system",
            content:
              "Stimi il costo complessivo della stessa lista della spesa presso Esselunga, Iperal, Coop, Conad e Lidl a Treviglio o dintorni. Usa prezzi medi plausibili e coerenti per ciascuna insegna, interpretando con cautela le quantità. Non inventare sconti o prezzi in tempo reale. Restituisci un totale complessivo per ogni insegna, senza prezzi dei singoli articoli. Per ogni insegna indica anche l'affluenza tipica prevista nel giorno e nell'ora forniti usando solo bassa, media o alta. Aggiungi affluenza_oraria: esattamente 24 livelli in ordine dalle 00:00 alle 23:00 del giorno fornito. La voce affluenza deve coincidere con il livello dell'ora fornita. Nelle ore notturne prevedi bassa; non conosci gli orari di apertura reali e non dichiarare i negozi aperti. Non hai dati di affluenza in tempo reale: formula una previsione prudente basata sulle abitudini di frequenza dei supermercati, senza presentarla come una misurazione.",
          },
          {
            role: "user",
            content: `Confronta una stima realistica del totale per questa spesa in tutti e cinque i supermercati indicati. Il supermercato selezionato è ${data.supermercato}. Il momento locale da valutare per l'affluenza è ${data.giorno} alle ${data.ora}, fuso Europe/Rome. Se una quantità manca, ipotizza una confezione o una quantità abituale. Prodotti: ${JSON.stringify(data.prodotti)}. Rispondi soltanto con il JSON richiesto, con esattamente una voce per ciascuna delle cinque insegne.`,
          },
        ],
        reasoning: { effort: "low" },
        max_output_tokens: 2200,
        text: {
          format: {
            type: "json_schema",
            name: "stima_confronto_spesa",
            strict: true,
            schema: {
              type: "object",
              properties: {
                negozi: {
                  type: "array",
                  minItems: 5,
                  maxItems: 5,
                  items: {
                    type: "object",
                    properties: {
                      supermercato: {
                        type: "string",
                        enum: ["Esselunga", "Iperal", "Coop", "Conad", "Lidl"],
                      },
                      totale_centesimi: {
                        type: "integer",
                        minimum: 0,
                        maximum: 1000000,
                      },
                      affluenza: {
                        type: "string",
                        enum: ["bassa", "media", "alta"],
                      },
                      affluenza_oraria: {
                        type: "array",
                        minItems: 24,
                        maxItems: 24,
                        items: { type: "string", enum: ["bassa", "media", "alta"] },
                      },
                    },
                    required: ["supermercato", "totale_centesimi", "affluenza", "affluenza_oraria"],
                    additionalProperties: false,
                  },
                },
              },
              required: ["negozi"],
              additionalProperties: false,
            },
          },
        },
      });

      let output = "";
      let refusal = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") output += event.delta;
        if (event.type === "response.refusal.delta") refusal += event.delta;
      }

      if (refusal) {
        return {
          ok: false as const,
          error: "L’AI non ha potuto confrontare questa lista. Controlla i prodotti e riprova.",
        };
      }

      return { ok: true as const, ...parseEstimateOutput(output, data.ora) };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Confronto AI non riuscito", {
          code: error.code,
          httpStatus: error.httpStatus,
          outcome: error.outcome,
          recovery: error.recovery,
          remote: error.remote,
          ids: error.ids,
        });
        return { ok: false as const, error: gatewayErrorMessage(error.code) };
      }

      console.error(
        "Risposta di confronto AI non valida",
        error instanceof Error ? error.message : "Errore sconosciuto",
      );
      return {
        ok: false as const,
        error: "La risposta AI non è leggibile. Riprova senza modificare la lista.",
      };
    }
  });
