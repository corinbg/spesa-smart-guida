import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import type { ShoppingItem } from "@/lib/api";
import { formatEuro } from "@/lib/receipts";
import {
  SUPERMARKET_OPTIONS,
  type EstimateInput,
} from "@/lib/shopping-estimate";
import { estimateShoppingTotal } from "@/lib/shopping-estimate.functions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Supermarket = EstimateInput["supermercato"];

export function ShoppingEstimate({ items }: { items: ShoppingItem[] }) {
  const [supermercato, setSupermercato] = useState<Supermarket>("Esselunga");
  const estimate = useServerFn(estimateShoppingTotal);
  const mutation = useMutation({
    mutationFn: (input: EstimateInput) => estimate({ data: input }),
    onSuccess: (result) => {
      if (!result.ok) toast.error(result.error);
    },
    onError: () => toast.error("Stima non riuscita. Controlla la connessione e riprova."),
  });

  const prodotti = items.map((item) => ({
    prodotto: item.prodotto,
    quantita: item.quantita,
    categoria: item.categoria,
  }));
  const currentInput: EstimateInput = { supermercato, prodotti };
  const resultIsCurrent =
    mutation.variables?.supermercato === currentInput.supermercato &&
    JSON.stringify(mutation.variables.prodotti) === JSON.stringify(currentInput.prodotti);
  const result = resultIsCurrent ? mutation.data : undefined;

  const onEstimate = () => {
    if (prodotti.length === 0) {
      toast.info("Aggiungi almeno un prodotto per calcolare la stima");
      return;
    }
    mutation.mutate(currentInput);
  };

  return (
    <section className="retail-card p-5">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
          <Calculator className="h-4 w-4 text-primary" />
        </span>
        <h2 className="text-sm font-bold text-foreground">Stima totale con AI</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Scopri quanto potresti spendere nei supermercati di Treviglio e dintorni.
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
          ? "Calcolo della stima..."
          : result?.ok
            ? "Aggiorna stima"
            : "Calcola totale stimato"}
      </Button>

      {items.length === 0 && (
        <p className="mt-3 text-center text-sm text-muted-foreground">
          Aggiungi prodotti alla lista per ottenere una stima.
        </p>
      )}

      <div aria-live="polite" aria-atomic="true">
        {result?.ok && (
          <div className="mt-4 rounded-2xl bg-accent p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Totale stimato · {supermercato}
            </p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-primary">
              {formatEuro(result.totalCents)}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Stima indicativa su {items.length} prodotti. Marche, formati e offerte possono cambiare il totale reale.
            </p>
          </div>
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
