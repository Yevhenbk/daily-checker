"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { deleteProject, finishProject, reopenProject, saveProject, saveWorker, setWorked } from "@/app/actions";
import { addDays, today as localToday } from "@/lib/day";
import type { Problem } from "@/lib/i18n";
import type { Expense, Notes, Project, Worker } from "@/lib/types";
import { Badge, CrewMonth } from "./crew-month";
import { DayNote } from "./day-note";
import { DeleteButton } from "./delete-button";
import { Expenses } from "./expenses";
import { Icon } from "./icons";
import { useText } from "./locale";
import { ProjectFields } from "./project-fields";
import { attempt, SaveForm } from "./save-form";
import { Sheet } from "./sheet";
import { Totals } from "./totals";
import { WorkerFields, WorkerSheet } from "./worker-sheet";

// Coming back to a page left open overnight has to move it on to the new day.
function onReturn(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  window.addEventListener("focus", notify);
  return () => {
    document.removeEventListener("visibilitychange", notify);
    window.removeEventListener("focus", notify);
  };
}

type Change = { id: number; day: string; worked: boolean };

function applyChange(workers: Worker[], { id, day, worked }: Change) {
  return workers.map((worker) => {
    if (worker.id !== id) return worker;
    const others = worker.days.filter((d) => d !== day);
    return { ...worker, days: worked ? [...others, day] : others };
  });
}

export function ProjectView({
  project,
  workers: saved,
  expenses,
  notes,
  serverToday,
  claudeReads,
}: {
  project: Project;
  workers: Worker[];
  expenses: Expense[];
  notes: Notes;
  serverToday: string;
  claudeReads: boolean;
}) {
  const t = useText();
  const today = useSyncExternalStore(onReturn, () => localToday(), () => serverToday);
  const [pickedDay, setPickedDay] = useState<string | null>(null); // null follows the last day
  const [workers, change] = useOptimistic(saved, applyChange);
  const [open, setOpen] = useState<"project" | "new-worker" | "finish" | number | null>(null);
  const [editingWorker, setEditingWorker] = useState(false); // opened with the pencil
  const [error, setError] = useState<Problem | null>(null);
  const [month, setMonth] = useState<string | null>(null); // the calendar's month, when it is open
  const [reopening, startReopen] = useTransition();

  // A finished project's days run from its start to its last day; otherwise to today.
  const finished = Boolean(project.end);
  const first = project.start;
  const last = project.end && project.end < today ? project.end : today;
  const day = pickedDay ?? last;

  function pickDay(next: string) {
    const kept = next < first ? first : next;
    setPickedDay(kept >= last ? null : kept);
    if (month) setMonth(kept.slice(0, 7));
  }
  function backToLast() {
    setPickedDay(null);
    if (month) setMonth(last.slice(0, 7));
  }
  const close = () => setOpen(null);

  function toggle(worker: Worker, onDay: string) {
    const worked = !worker.days.includes(onDay);
    startTransition(async () => {
      change({ id: worker.id, day: onDay, worked });
      setError(await attempt(() => setWorked(worker.id, onDay, worked)));
    });
  }

  function reopen() {
    startReopen(async () => setError(await attempt(() => reopenProject(project.id))));
  }

  const present = workers.filter((worker) => worker.days.includes(day)).length;
  const openWorker = workers.find((worker) => worker.id === open);
  // Finishing can't cut off days somebody already worked.
  const lastWorked = workers.flatMap((worker) => worker.days).reduce((a, b) => (a > b ? a : b), first);

  return (
    <main className="screen">
      <header className="project-head">
        <nav>
          <Link href="/" className="quiet"><Icon name="back" /> {t.projects}</Link>
          <button className="quiet" onClick={() => setOpen("project")}>{t.edit}</button>
        </nav>
        <h1>{project.name}</h1>
        {project.address && (
          <a
            className="address"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(project.address)}`}
            target="_blank"
            rel="noreferrer"
          >
            {project.address}
          </a>
        )}
        {project.description && <p className="description">{project.description}</p>}
        <p className="dates">{t.dates(project.start, project.end)}</p>
      </header>

      {project.end && (
        <div className="banner">
          <p>{t.finishedOn(t.short(project.end))}</p>
          <button className="pill" disabled={reopening} onClick={reopen}>{t.reopen}</button>
        </div>
      )}

      {workers.length > 0 && (
        <div
          className="views"
          role="group"
          aria-label={t.view}
          style={{ "--picked": month ? 1 : 0 } as React.CSSProperties}
        >
          <button aria-pressed={!month} onClick={() => setMonth(null)}>{t.dayView}</button>
          <button aria-pressed={Boolean(month)} onClick={() => setMonth(day.slice(0, 7))}>{t.monthView}</button>
        </div>
      )}

      {month && workers.length > 0 && (
        <CrewMonth
          workers={workers}
          notes={notes}
          month={month}
          day={day}
          first={first}
          last={last}
          today={today}
          onMonth={setMonth}
          onDay={pickDay}
        />
      )}

      <section className="day-bar" aria-label={t.dayView}>
        <button
          className="round"
          aria-label={t.previousDay}
          disabled={day <= first}
          onClick={() => pickDay(addDays(day, -1))}
        >
          <Icon name="back" />
        </button>
        <div className="day-label">
          <strong>{day === today ? t.today : t.date(day, { weekday: "long" })}</strong>
          <span>
            {t.date(day, {
              weekday: day === today ? "short" : undefined,
              day: "numeric",
              month: "long",
              year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
            })}
          </span>
          <input
            type="date"
            aria-label={t.chooseDay}
            value={day}
            min={first}
            max={last}
            onChange={(event) => event.target.value && pickDay(event.target.value)}
            onClick={(event) => event.currentTarget.showPicker?.()}
          />
        </div>
        <button
          className="round"
          aria-label={t.nextDay}
          disabled={day >= last}
          onClick={() => pickDay(addDays(day, 1))}
        >
          <Icon name="forward" />
        </button>
      </section>

      <DayNote key={day} projectId={project.id} day={day} note={notes[day]} />

      {workers.length === 0 ? (
        <p className="empty">{t.nobodyHere}</p>
      ) : (
        <>
          <p className="day-note">
            <span>{present || finished ? t.worked(present, workers.length) : t.tapWhoWorked}</span>
            {day !== last && (
              <button className="quiet" onClick={backToLast}>
                {last === today ? t.backToToday : t.backToLast}
              </button>
            )}
          </p>
          <ul className="workers">
            {workers.map((worker, index) => {
              const worked = worker.days.includes(day);
              return (
                <li key={worker.id} data-worked={worked}>
                  <button
                    className="worker"
                    role="checkbox"
                    aria-checked={worked}
                    disabled={finished}
                    onClick={() => toggle(worker, day)}
                  >
                    <span className="box">{worked && <Icon name="check" />}</span>
                    {month && <Badge name={worker.name} index={index} />}
                    <span className="grow">
                      <strong>{worker.name}</strong>
                      <span>{t.tally(worker.days.length, worker.rate)}</span>
                    </span>
                  </button>
                  <button
                    className="worker-edit"
                    aria-label={`${t.editWorker}: ${worker.name}`}
                    onClick={() => {
                      setEditingWorker(true);
                      setOpen(worker.id);
                    }}
                  >
                    <Icon name="pencil" />
                  </button>
                  <button
                    className="worker-days"
                    aria-label={t.daysOf(worker.name)}
                    onClick={() => {
                      setEditingWorker(false);
                      setOpen(worker.id);
                    }}
                  >
                    <Icon name="calendar" />
                    {t.days}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Expenses projectId={project.id} expenses={expenses} today={today} claudeReads={claudeReads} />

      {(workers.length > 0 || expenses.length > 0) && (
        <Totals
          workers={workers}
          expenses={expenses}
          month={month ?? day.slice(0, 7)}
          first={first}
          last={last}
        />
      )}

      {!finished && (
        <button className="finish-button" onClick={() => setOpen("finish")}>{t.finishProject}</button>
      )}

      {(error || !finished) && (
        <div className="dock">
          {error && <p className="error" role="alert">{t.errors[error]}</p>}
          {!finished && (
            <button className="button" onClick={() => setOpen("new-worker")}>
              <Icon name="plus" /> {t.addWorker}
            </button>
          )}
        </div>
      )}

      {open === "new-worker" && (
        <Sheet title={t.newWorker} onClose={close}>
          <SaveForm action={saveWorker} onSaved={close} label={t.addWorker}>
            <input type="hidden" name="projectId" value={project.id} />
            <WorkerFields />
          </SaveForm>
        </Sheet>
      )}
      {open === "project" && (
        <Sheet title={t.editProject} onClose={close}>
          <SaveForm action={saveProject} onSaved={close} label={t.save}>
            <ProjectFields project={project} today={today} />
          </SaveForm>
          <DeleteButton
            label={t.deleteProject}
            question={t.confirmDeleteProject(project.name)}
            action={() => deleteProject(project.id)}
          />
        </Sheet>
      )}
      {open === "finish" && (
        <Sheet title={t.finishTitle} onClose={close}>
          <p className="warning">{t.finishWarning}</p>
          <SaveForm action={finishProject} onSaved={close} label={t.confirmFinish}>
            <input type="hidden" name="id" value={project.id} />
            <label>
              {t.lastDay}
              <input type="date" name="end" defaultValue={today} min={lastWorked} max={today} required />
            </label>
          </SaveForm>
          <button type="button" className="cancel" onClick={close}>{t.cancel}</button>
        </Sheet>
      )}
      {openWorker && (
        <WorkerSheet
          key={`${openWorker.id}-${editingWorker}`}
          worker={openWorker}
          first={first}
          last={last}
          today={today}
          locked={finished}
          startEditing={editingWorker}
          startMonth={day.slice(0, 7)}
          error={error}
          onToggle={(onDay) => toggle(openWorker, onDay)}
          onClose={close}
        />
      )}
    </main>
  );
}
