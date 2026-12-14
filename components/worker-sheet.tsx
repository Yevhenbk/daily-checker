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
        <input
          name="name"
          defaultValue={worker?.name}
          maxLength={80}
          required
          autoComplete="off"
          data-first={worker ? undefined : true}
        />
      </label>
      <label>
        <span>{t.dailySalary} <small>{t.optional}</small></span>
        <input name="rate" defaultValue={rate} inputMode="decimal" maxLength={8} autoComplete="off" />
      </label>
    </>
  );
}

export function WorkerSheet({
  worker,
  today,
  startMonth,
  error,
  onToggle,
  onClose,
}: {
  worker: Worker;
  today: string;
  startMonth: string;
  error: Problem | null;
  onToggle: (day: string) => void;
  onClose: () => void;
}) {
  const t = useText();
  const [month, setMonth] = useState(startMonth);
  const inMonth = worker.days.filter((day) => day.startsWith(month)).length;

  return (
    <Sheet title={worker.name} onClose={onClose}>
      <p className="hint">{t.tapDays}</p>
      <Month
        month={month}
        today={today}
        onMonth={setMonth}
        cell={(day, place) => (
          <button
            key={day}
            {...place}
            aria-label={t.date(day, { weekday: "long", day: "numeric", month: "long" })}
            aria-pressed={worker.days.includes(day)}
            aria-current={day === today ? "date" : undefined}
            disabled={day > today}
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
      <h3>{t.details}</h3>
      <SaveForm action={saveWorker} onSaved={onClose} label={t.saveDetails}>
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
