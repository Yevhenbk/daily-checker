"use client";

import type { Worker } from "@/lib/types";
import { useText } from "./locale";
import { Month } from "./month";

const COLOURS = 8; // .badge[data-colour] in globals.css

/** Two letters and a colour that stand for a worker in the calendar. */
export function Badge({ name, index }: { name: string; index: number }) {
  const words = name.split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]].map((w) => [...w][0]) : [...name].slice(0, 2);
  return (
    <span className="badge" data-colour={index % COLOURS} aria-hidden="true">{letters.join("")}</span>
  );
}

/** The whole crew's month: each day carries the badges of whoever worked. */
export function CrewMonth({
  workers,
  month,
  day,
  today,
  onMonth,
  onDay,
}: {
  workers: Worker[];
  month: string;
  day: string;
  today: string;
  onMonth: (month: string) => void;
  onDay: (day: string) => void;
}) {
  const t = useText();

  return (
    <section className="crew-month">
      <Month
        month={month}
        today={today}
        onMonth={onMonth}
        cell={(date, place) => {
          const crew = workers
            .map((worker, index) => ({ ...worker, index }))
            .filter((worker) => worker.days.includes(date));
          // Four badges fit; with more people the last place counts the rest.
          const shown = crew.length > 4 ? crew.slice(0, 3) : crew;
          const label = t.date(date, { weekday: "long", day: "numeric", month: "long" });
          return (
            <button
              key={date}
              {...place}
              aria-label={[label, ...crew.map((worker) => worker.name)].join(", ")}
              aria-pressed={date === day}
              aria-current={date === today ? "date" : undefined}
              disabled={date > today}
              onClick={() => onDay(date)}
            >
              <span className="number">{Number(date.slice(8))}</span>
              <span className="badges">
                {shown.map((worker) => <Badge key={worker.id} name={worker.name} index={worker.index} />)}
                {crew.length > 4 && <span className="badge more">+{crew.length - 3}</span>}
              </span>
            </button>
          );
        }}
      />
    </section>
  );
}
