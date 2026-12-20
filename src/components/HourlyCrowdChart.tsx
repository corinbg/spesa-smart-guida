import { useId, useState } from "react";
import type { CrowdLevel, ShoppingMoment, StoreEstimate } from "@/lib/shopping-estimate";

const HEIGHTS: Record<CrowdLevel, number> = { bassa: 78, media: 48, alta: 18 };

export function HourlyCrowdChart({
  store,
  moment,
}: {
  store: StoreEstimate;
  moment: ShoppingMoment;
}) {
  const id = useId();
  const currentHour = Number(moment.ora.split(":")[0]);
  const [hour, setHour] = useState(currentHour);
  const x = (index: number) => 8 + (index / 23) * 264;
  const level = store.hourlyCrowd[hour] ?? "bassa";
  const points = store.hourlyCrowd.map((value, index) => `${x(index)},${HEIGHTS[value]}`).join(" ");
  const time = `${String(hour).padStart(2, "0")}:00`;

  return (
    <div className="mt-3 min-w-0 rounded-xl border border-border bg-background/40 p-3 text-left">
      <p className="text-xs font-bold text-foreground">
        Affluenza nella giornata · {moment.giorno}
      </p>
      <div className="mt-2 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-1">
        <div
          aria-hidden="true"
          className="flex h-24 flex-col justify-between py-3 text-[10px] text-muted-foreground"
        >
          <span>Alta</span>
          <span>Media</span>
          <span>Bassa</span>
        </div>
        <svg
          viewBox="0 0 280 100"
          className="h-24 w-full overflow-visible"
          role="img"
          aria-label={`Andamento orario previsto dell’affluenza di ${store.supermercato}. Alle ${time}: ${level}.`}
        >
          {[18, 48, 78].map((y) => (
            <line
              key={y}
              x1="8"
              x2="272"
              y1={y}
              y2={y}
              stroke="var(--border)"
              strokeDasharray="3 4"
            />
          ))}
          <polygon points={`8,96 ${points} 272,96`} fill="var(--primary)" fillOpacity="0.1" />
          <polyline
            points={points}
            fill="none"
            stroke="var(--primary)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <line
            x1={x(currentHour)}
            x2={x(currentHour)}
            y1="6"
            y2="96"
            stroke="var(--muted-foreground)"
            strokeDasharray="3 3"
          />
          <circle
            cx={x(hour)}
            cy={HEIGHTS[level]}
            r="4"
            fill="var(--primary)"
            stroke="var(--background)"
            strokeWidth="2"
          />
        </svg>
      </div>
      <div
        aria-hidden="true"
        className="ml-11 flex justify-between text-[10px] text-muted-foreground"
      >
        <span>00</span>
        <span>06</span>
        <span>12</span>
        <span>18</span>
        <span>23</span>
      </div>
      <label htmlFor={id} className="mt-2 block text-xs text-foreground">
        <span className="font-bold">
          {time} · Affluenza {level}
        </span>
        {hour === currentHour && <span className="text-muted-foreground"> · Ora del calcolo</span>}
      </label>
      <input
        id={id}
        aria-label={`Ora da esplorare per ${store.supermercato}`}
        aria-valuetext={`${time}, affluenza ${level}`}
        type="range"
        min="0"
        max="23"
        step="1"
        value={hour}
        onChange={(event) => setHour(Number(event.target.value))}
        className="h-8 w-full cursor-pointer accent-primary"
      />
      <p className="text-[10px] leading-relaxed text-muted-foreground">
        Scorri per esplorare le ore. Previsione AI, non dati live né orari di apertura. Linea
        tratteggiata: ora del calcolo.
      </p>
    </div>
  );
}
