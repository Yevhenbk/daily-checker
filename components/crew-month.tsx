"use client";

import type { Notes, Worker } from "@/lib/types";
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
  notes,
  photoDays,
  month,
  day,
  first,
  last,
  today,
  onMonth,
  onDay,
}: {
  workers: Worker[];
  notes: Notes;
  /** The days that have photos. */
  photoDays: Set<string>;
  month: string;
  day: string;
  /** The project's first and last day: only these can be picked. */
  first: string;
  last: string;
  today: string;
  onMonth: (month: string) => void;
  onDay: (day: string) => void;
}) {
  const t = useText();

  return (
    <section className="crew-month">
      <Month
        month={month}
        first={first}
        last={last}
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
              aria-label={[label, ...crew.map((worker) => worker.name), notes[date] && t.note, photoDays.has(date) && t.photos].filter(Boolean).join(", ")}
              aria-pressed={date === day}
              aria-current={date === today ? "date" : undefined}
              disabled={date > last || date < first}
              onClick={() => onDay(date)}
            >
              {notes[date] && <span className="noted" aria-hidden="true" />}
              {photoDays.has(date) && <span className="pictured" aria-hidden="true" />}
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
