"use client";

import { useState } from "react";
import { deleteDayNote, saveDayNote } from "@/app/actions";
import { DeleteButton } from "./delete-button";
import { Icon } from "./icons";
import { useText } from "./locale";
import { SaveForm } from "./save-form";
import { Sheet } from "./sheet";

/** The note for one day of a project: shown under the day, written in a sheet. */
export function DayNote({ projectId, day, note }: { projectId: number; day: string; note?: string }) {
  const t = useText();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const title = t.date(day, { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      {note ? (
        <button className="note-card" onClick={() => setOpen(true)} aria-label={`${t.note}: ${note}. ${t.edit}`}>
          <span className="grow">
            <small>{t.note}</small>
            <span>{note}</span>
          </span>
          <span className="note-edit">{t.edit}</span>
        </button>
      ) : (
        <button className="add-note" onClick={() => setOpen(true)}>
          <Icon name="plus" /> {t.addDayNote}
        </button>
      )}
      {open && (
        <Sheet title={title} onClose={close}>
          <SaveForm action={saveDayNote} onSaved={close} label={t.save}>
            <input type="hidden" name="projectId" value={projectId} />
            <input type="hidden" name="day" value={day} />
            <label>
              {t.note}
              <textarea name="note" defaultValue={note} maxLength={1000} rows={4} data-first />
            </label>
          </SaveForm>
          {note && (
            <DeleteButton
              label={t.deleteNote}
              question={t.confirmDeleteNote}
              action={() => deleteDayNote(projectId, day)}
              onDeleted={close}
            />
          )}
        </Sheet>
      )}
    </>
  );
}
