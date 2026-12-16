"use client";

import { addMonths, monthGrid } from "@/lib/day";
import { Icon } from "./icons";
import { useText } from "./locale";

/** A month with arrows to move between `first` and `last`. `cell` draws each day's button. */
export function Month({
  month,
  first,
  last,
  onMonth,
  cell,
}: {
  month: string;
  first: string;
  last: string;
  onMonth: (month: string) => void;
  cell: (day: string, place: { style?: React.CSSProperties }) => React.ReactNode;
}) {
  const t = useText();
  const { blanks, days } = monthGrid(month);

  return (
    <>
      <div className="month-bar">
        <button
          className="round"
          aria-label={t.previousMonth}
          disabled={month <= first.slice(0, 7)}
          onClick={() => onMonth(addMonths(month, -1))}>
          <Icon name="back" />
        </button>
        <strong aria-live="polite">{t.date(`${month}-01`, { month: "long", year: "numeric" })}</strong>
        <button
          className="round"
          aria-label={t.nextMonth}
          disabled={month >= last.slice(0, 7)}
          onClick={() => onMonth(addMonths(month, 1))}
        >
          <Icon name="forward" />
        </button>
      </div>
      <div className="calendar">
        {t.weekdays.map((name) => (
          <span key={name} className="weekday" aria-hidden="true">{name}</span>
        ))}
        {days.map((day, i) => cell(day, i === 0 ? { style: { gridColumnStart: blanks + 1 } } : {}))}
      </div>
    </>
  );
}
