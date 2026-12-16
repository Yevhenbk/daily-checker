"use client";

import { useState } from "react";
import { deleteWorker, saveWorker } from "@/app/actions";
import type { Problem } from "@/lib/i18n";
import type { Worker } from "@/lib/types";
import { DeleteButton } from "./delete-button";
import { useText } from "./locale";
import { Month } from "./month";
import { SaveForm } from "./save-form";
import { Sheet } from "./sheet";

export function WorkerFields({ worker }: { worker?: Worker }) {
  const t = useText();
  // Euros and cents are typed with a comma in Spanish and Ukrainian.
  const rate = worker?.rate?.toString().replace(".", t.tag === "en-IE" ? "." : ",");
  return (
    <>
      {worker && <input type="hidden" name="id" value={worker.id} />}
      <label>
        {t.workerName}
        <input name="name" defaultValue={worker?.name} maxLength={80} required autoComplete="off" data-first />
      </label>
      <label>
        <span>{t.dailySalary} <small>{t.optional}</small></span>
        <input name="rate" defaultValue={rate} inputMode="decimal" maxLength={8} autoComplete="off" />
      </label>
    </>
  );
}

/** A worker's days on a calendar, and, behind Edit, their name and salary. */
export function WorkerSheet({
  worker,
  first,
  last,
  today,
  locked,
  startEditing = false,
  startMonth,
  error,
  onToggle,
  onClose,
}: {
  worker: Worker;
  /** The project's first and last day. */
  first: string;
  last: string;
  today: string;
  /** The project is finished, so its days can't change. */
  locked: boolean;
  /** Open straight on the name and salary, from the pencil on the card. */
  startEditing?: boolean;
  startMonth: string;
  error: Problem | null;
  onToggle: (day: string) => void;
  onClose: () => void;
}) {
  const t = useText();
  const [month, setMonth] = useState(startMonth);
  const [editing, setEditing] = useState(startEditing);
  // Opened from the pencil, done means done; opened from Days, it goes back to the calendar.
  const doneEditing = startEditing ? onClose : () => setEditing(false);
  const inMonth = worker.days.filter((day) => day.startsWith(month)).length;

  if (editing) {
    return (
      <Sheet title={t.editWorker} onClose={onClose}>
        <SaveForm action={saveWorker} onSaved={doneEditing} label={t.save}>
          <WorkerFields worker={worker} />
        </SaveForm>
        <DeleteButton
          label={t.removeWorker}
          question={t.confirmRemoveWorker(worker.name)}
          action={() => deleteWorker(worker.id)}
          onDeleted={onClose}
        />
      </Sheet>
    );
  }

  return (
    <Sheet
      title={worker.name}
      onClose={onClose}
      actions={<button className="pill" onClick={() => setEditing(true)}>{t.edit}</button>}
    >
      <p className="hint">{locked ? t.errors.finished : t.tapDays}</p>
      <Month
        month={month}
        first={first}
        last={last}
        onMonth={setMonth}
        cell={(day, place) => (
          <button
            key={day}
            {...place}
            aria-label={t.date(day, { weekday: "long", day: "numeric", month: "long" })}
            aria-pressed={worker.days.includes(day)}
            aria-current={day === today ? "date" : undefined}
            disabled={locked || day > last || day < first}
            onClick={() => onToggle(day)}
          >
            {Number(day.slice(8))}
          </button>
        )}
      />
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <dl className="sums">
        <div><dt>{t.date(`${month}-01`, { month: "long" })}</dt><dd>{t.tally(inMonth, worker.rate)}</dd></div>
        <div><dt>{t.allTime}</dt><dd>{t.tally(worker.days.length, worker.rate)}</dd></div>
      </dl>
    </Sheet>
  );
}
