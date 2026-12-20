import { z } from "zod";

export const SUPERMARKET_OPTIONS = ["Esselunga", "Iperal", "Coop", "Conad", "Lidl"] as const;

export const CROWD_LEVELS = ["bassa", "media", "alta"] as const;

const momentSchema = z.object({
  giorno: z.enum(["lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica"]),
  ora: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
});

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
  giorno: momentSchema.shape.giorno,
  ora: momentSchema.shape.ora,
});

const estimateOutputSchema = z.object({
  negozi: z
    .array(
      z.object({
        supermercato: z.enum(SUPERMARKET_OPTIONS),
        totale_centesimi: z.number().int().nonnegative().max(1_000_000),
        affluenza: z.enum(CROWD_LEVELS),
        affluenza_oraria: z.array(z.enum(CROWD_LEVELS)).length(24),
      }),
    )
    .length(SUPERMARKET_OPTIONS.length),
});

export type EstimateInput = z.infer<typeof estimateInputSchema>;
export type EstimateBaseInput = Pick<EstimateInput, "supermercato" | "prodotti">;
export type ShoppingMoment = Pick<EstimateInput, "giorno" | "ora">;
export type CrowdLevel = (typeof CROWD_LEVELS)[number];
export type StoreEstimate = {
  supermercato: EstimateInput["supermercato"];
  totalCents: number;
  crowd: CrowdLevel;
  hourlyCrowd: CrowdLevel[];
};

export function getShoppingMoment(date: Date = new Date()): ShoppingMoment {
  const parts = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: "weekday" | "hour" | "minute") =>
    parts.find((entry) => entry.type === type)?.value ?? "";

  return momentSchema.parse({
    giorno: part("weekday"),
    ora: `${part("hour")}:${part("minute")}`,
  });
}

export function parseEstimateOutput(text: string, ora?: string): { stores: StoreEstimate[] } {
  const parsed = estimateOutputSchema.parse(JSON.parse(text));
  const expectedStores = new Set<string>(SUPERMARKET_OPTIONS);
  const returnedStores = new Set<string>(parsed.negozi.map((store) => store.supermercato));

  if (
    returnedStores.size !== expectedStores.size ||
    [...expectedStores].some((store) => !returnedStores.has(store))
  ) {
    throw new Error("La risposta deve contenere ogni supermercato una sola volta");
  }

  return {
    stores: parsed.negozi.map((store) => ({
      supermercato: store.supermercato,
      totalCents: store.totale_centesimi,
      crowd: ora
        ? (store.affluenza_oraria[Number(ora.split(":")[0])] ?? store.affluenza)
        : store.affluenza,
      hourlyCrowd: store.affluenza_oraria,
    })),
  };
}
