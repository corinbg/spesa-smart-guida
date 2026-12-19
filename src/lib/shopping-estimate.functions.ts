import { createServerFn } from "@tanstack/react-start";

import { estimateInputSchema, parseEstimateOutput } from "./shopping-estimate";

function gatewayErrorMessage(code: string): string {
  if (code === "payment_required") {
    return "Il servizio AI non è disponibile per crediti insufficienti. Riprova dopo averli ripristinati.";
  }
  if (code === "rate_limited") {
    return "Il servizio AI è momentaneamente occupato. Attendi un poco e riprova.";
  }
  return "Non riesco a calcolare la stima in questo momento. Riprova tra poco.";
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
              "Stimi il costo complessivo di una lista della spesa nei supermercati italiani. Usa prezzi medi plausibili per il punto vendita indicato, interpretando con cautela le quantità. Non inventare sconti o prezzi in tempo reale. Restituisci un solo totale complessivo in centesimi di euro, senza prezzi dei singoli articoli.",
          },
          {
            role: "user",
            content: `Calcola una stima realistica del totale per questa spesa presso ${data.supermercato} a Treviglio o dintorni. Se una quantità manca, ipotizza una confezione o una quantità abituale. Prodotti: ${JSON.stringify(data.prodotti)}. Rispondi soltanto con il JSON richiesto.`,
          },
        ],
        reasoning: { effort: "low" },
        max_output_tokens: 600,
        text: {
          format: {
            type: "json_schema",
            name: "stima_totale_spesa",
            strict: true,
            schema: {
              type: "object",
              properties: {
                totale_centesimi: {
                  type: "integer",
                  minimum: 0,
                  maximum: 1000000,
                },
              },
              required: ["totale_centesimi"],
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
          error: "L’AI non ha potuto stimare questa lista. Controlla i prodotti e riprova.",
        };
      }

      return { ok: true as const, ...parseEstimateOutput(output) };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Stima AI non riuscita", {
          code: error.code,
          httpStatus: error.httpStatus,
          outcome: error.outcome,
          recovery: error.recovery,
          remote: error.remote,
          ids: error.ids,
        });
        return { ok: false as const, error: gatewayErrorMessage(error.code) };
      }

      console.error("Risposta di stima AI non valida", error instanceof Error ? error.message : "Errore sconosciuto");
      return {
        ok: false as const,
        error: "La risposta AI non è leggibile. Riprova senza modificare la lista.",
      };
    }
  });
