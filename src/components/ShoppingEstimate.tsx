import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, Clock3, Loader2, Sparkles, UsersRound } from "lucide-react";
import { toast } from "sonner";

import type { ShoppingItem } from "@/lib/api";
import { formatEuro } from "@/lib/receipts";
import {
  SUPERMARKET_OPTIONS,
  getShoppingMoment,
  type CrowdLevel,
  type EstimateBaseInput,
  type EstimateInput,
} from "@/lib/shopping-estimate";
import { estimateShoppingTotal } from "@/lib/shopping-estimate.functions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { HourlyCrowdChart } from "@/components/HourlyCrowdChart";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Supermarket = EstimateInput["supermercato"];

const CROWD_LABELS: Record<CrowdLevel, string> = {
  bassa: "Affluenza bassa",
  media: "Affluenza media",
  alta: "Affluenza alta",
};

function CrowdBadge({ level }: { level: CrowdLevel }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">
      <UsersRound className="h-3.5 w-3.5" />
      {CROWD_LABELS[level]}
    </span>
  );
}

export function ShoppingEstimate({ items }: { items: ShoppingItem[] }) {
  const [supermercato, setSupermercato] = useState<Supermarket>("Esselunga");
  const estimate = useServerFn(estimateShoppingTotal);
  const mutation = useMutation({
    mutationFn: (input: EstimateInput) => estimate({ data: input }),
    onSuccess: (result) => {
      if (!result.ok) toast.error(result.error);
    },
    onError: () => toast.error("Confronto non riuscito. Controlla la connessione e riprova."),
  });

  const prodotti = items.map((item) => ({
    prodotto: item.prodotto,
    quantita: item.quantita,
    categoria: item.categoria,
  }));
  const currentInput: EstimateBaseInput = { supermercato, prodotti };
  const resultIsCurrent =
    mutation.variables?.supermercato === currentInput.supermercato &&
    JSON.stringify(mutation.variables.prodotti) === JSON.stringify(currentInput.prodotti);
  const result = resultIsCurrent ? mutation.data : undefined;
  const moment = resultIsCurrent ? mutation.variables : undefined;
  const selectedEstimate = result?.ok
    ? result.stores.find((store) => store.supermercato === supermercato)
    : undefined;
  const otherEstimates =
    result?.ok && selectedEstimate
      ? result.stores
          .filter((store) => store.supermercato !== supermercato)
          .sort((a, b) => a.totalCents - b.totalCents)
      : [];

  const onEstimate = () => {
    if (prodotti.length === 0) {
      toast.info("Aggiungi almeno un prodotto per calcolare il confronto");
      return;
    }
    mutation.mutate({ ...currentInput, ...getShoppingMoment() });
  };

  return (
    <section className="retail-card p-5">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
          <Calculator className="h-4 w-4 text-primary" />
        </span>
        <h2 className="text-sm font-bold text-foreground">Stima e confronto con AI</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Confronta la stessa spesa nei supermercati di Treviglio e dintorni.
      </p>

      <div className="space-y-2">
        <Label htmlFor="estimate-supermarket">Supermercato</Label>
        <Select
          value={supermercato}
          onValueChange={(value) => setSupermercato(value as Supermarket)}
          disabled={mutation.isPending}
        >
          <SelectTrigger id="estimate-supermarket" className="h-12 w-full rounded-xl text-base">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SUPERMARKET_OPTIONS.map((store) => (
              <SelectItem key={store} value={store} className="text-base">
                {store}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Button
        type="button"
        size="lg"
        variant="outline"
        className="mt-4 h-12 w-full border-primary/30 text-primary"
        onClick={onEstimate}
        disabled={mutation.isPending || items.length === 0}
      >
        {mutation.isPending ? (
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        ) : (
          <Sparkles className="mr-2 h-5 w-5" />
        )}
        {mutation.isPending
          ? "Calcolo del confronto..."
          : result?.ok
            ? "Aggiorna confronto"
            : "Calcola e confronta"}
      </Button>

      {items.length === 0 && (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Aggiungi prodotti alla lista per ottenere un confronto.
        </p>
      )}

      <div aria-live="polite">
        {result?.ok && selectedEstimate && (
          <>
            <div className="mt-4 rounded-2xl bg-accent p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Totale stimato · {supermercato}
              </p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-primary">
                {formatEuro(selectedEstimate.totalCents)}
              </p>
              <div className="mt-3 flex justify-center">
                <CrowdBadge level={selectedEstimate.crowd} />
              </div>
              {moment && (
                <HourlyCrowdChart
                  key={mutation.submittedAt}
                  store={selectedEstimate}
                  moment={moment}
                />
              )}
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Stima indicativa su {items.length} prodotti. Marche, formati e offerte possono
                cambiare il totale reale.
              </p>
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-bold text-foreground">Negli altri supermercati</h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Ordinati dal totale stimato più basso.
              </p>
              <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card">
                {otherEstimates.map((store) => {
                  const difference = store.totalCents - selectedEstimate.totalCents;
                  return (
                    <li
                      key={store.supermercato}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-foreground">{store.supermercato}</p>
                        <p
                          className={`mt-1 text-xs ${difference < 0 ? "font-bold text-primary" : "text-muted-foreground"}`}
                        >
                          {difference === 0
                            ? "Stesso totale stimato"
                            : `${formatEuro(Math.abs(difference))} ${difference < 0 ? "in meno" : "in più"}`}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <p className="text-lg font-extrabold text-foreground">
                          {formatEuro(store.totalCents)}
                        </p>
                        <CrowdBadge level={store.crowd} />
                      </div>
                      {moment && (
                        <div className="col-span-2 min-w-0">
                          <HourlyCrowdChart
                            key={mutation.submittedAt}
                            store={store}
                            moment={moment}
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {moment && (
                <div className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Affluenza prevista per {moment.giorno} alle {moment.ora}. È una stima basata su
                    giorno e ora, non un dato in tempo reale dai negozi.
                  </p>
                </div>
              )}
            </div>
          </>
        )}
        {result && !result.ok && (
          <p role="alert" className="mt-3 text-center text-sm text-destructive">
            {result.error}
          </p>
        )}
      </div>
    </section>
  );
}
