import { z } from "zod";

export const SUPERMARKET_OPTIONS = [
  "Esselunga",
  "Iperal",
  "Coop",
  "Conad",
  "Lidl",
] as const;

export const estimateInputSchema = z.object({
  supermercato: z.enum(SUPERMARKET_OPTIONS),
  prodotti: z
    .array(
      z.object({
        prodotto: z.string().trim().min(1).max(80),
        quantita: z.string().trim().max(40).nullable(),
        categoria: z.string().trim().max(60).nullable(),
      }),
    )
    .min(1)
    .max(100),
});

const estimateOutputSchema = z.object({
  totale_centesimi: z.number().int().nonnegative().max(1_000_000),
});

export type EstimateInput = z.infer<typeof estimateInputSchema>;

export function parseEstimateOutput(text: string): { totalCents: number } {
  const parsed = estimateOutputSchema.parse(JSON.parse(text));
  return { totalCents: parsed.totale_centesimi };
}
