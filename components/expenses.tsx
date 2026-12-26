"use client";

import { useState } from "react";
import { deleteExpense, saveExpense, scanInvoice } from "@/app/actions";
import type { Problem } from "@/lib/i18n";
import type { Expense } from "@/lib/types";
import { DeleteButton } from "./delete-button";
import { Icon } from "./icons";
import { fileToJpeg } from "./jpeg";
import { readOnDevice } from "./read-on-device";
import { useText } from "./locale";
import { attempt, SaveForm } from "./save-form";
import { Scanner } from "./scanner";
import { Sheet } from "./sheet";

type Found = { supplier?: string; number?: string; day?: string; amount?: number; note?: string };

/** What the new-expense sheet is showing. */
type Step =
  | { kind: "scan" }
  | { kind: "reading"; photo: string }
  | { kind: "form"; photo?: string; found?: Found; problem?: Problem };

function ExpenseForm({
  projectId,
  today,
  expense,
  photo,
  found,
  onSaved,
}: {
  projectId: number;
  today: string;
  expense?: Expense;
  photo?: string;
  found?: Found;
  onSaved: () => void;
}) {
  const t = useText();
  const amount = expense?.amount ?? found?.amount;
  // Euros and cents are typed with a comma in Spanish and Ukrainian.
  const typedAmount = amount?.toFixed(2).replace(".", t.tag === "en-IE" ? "." : ",");
  const picture = photo ?? (expense?.photo ? `/expenses/${expense.id}/photo` : undefined);

  return (
    <SaveForm action={saveExpense} onSaved={onSaved} label={t.save}>
      {picture && (
        <a className="invoice-photo" href={picture} target="_blank" rel="noreferrer">
          <img src={picture} alt={t.invoicePhoto} />
        </a>
      )}
      {expense ? (
        <input type="hidden" name="id" value={expense.id} />
      ) : (
        <input type="hidden" name="projectId" value={projectId} />
      )}
      {photo && <input type="hidden" name="photo" value={photo} />}
      <label>
        {t.supplier}
        <input name="supplier" defaultValue={expense?.supplier ?? found?.supplier} maxLength={80} required autoComplete="off" />
      </label>
      <div className="pair">
        <label>
          {t.expenseDate}
          <input type="date" name="day" defaultValue={expense?.day ?? found?.day ?? today} required />
        </label>
        <label>
          {t.amount}
          <input name="amount" defaultValue={typedAmount} inputMode="decimal" maxLength={14} required autoComplete="off" />
        </label>
      </div>
      <label>
        <span>{t.invoiceNumber} <small>{t.optional}</small></span>
        <input name="number" defaultValue={expense?.number ?? found?.number ?? ""} maxLength={60} autoComplete="off" />
      </label>
      <label>
        <span>{t.description} <small>{t.optional}</small></span>
        <textarea name="note" defaultValue={expense?.note ?? found?.note ?? ""} maxLength={1000} rows={2} />
      </label>
    </SaveForm>
  );
}

/** A project's expenses: invoices scanned with the camera or typed in. */
export function Expenses({
  projectId,
  expenses,
  today,
  claudeReads,
}: {
  projectId: number;
  expenses: Expense[];
  today: string;
  /** With an Anthropic API key Claude reads invoices; without one the phone does. */
  claudeReads: boolean;
}) {
  const t = useText();
  const [step, setStep] = useState<Step | null>(null);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [badFile, setBadFile] = useState(false);
  const close = () => setStep(null);

  async function read(photo: string) {
    setStep({ kind: "reading", photo });
    let problem: Problem | undefined;
    let found: Found | undefined;
    if (claudeReads) {
      await attempt(async () => {
        found = (await scanInvoice(photo)).found;
        return null;
      });
    }
    // No key, or Claude couldn't read it: read the text on the phone instead.
    if (!found) {
      try {
        found = (await readOnDevice(photo, today)) ?? undefined;
      } catch (error) {
        console.error("Reading the invoice on the phone failed", error);
      }
      if (!found) problem = "unreadable";
    }
    // Whatever happened, the photo is kept and the details can be typed in.
    setStep((current) => (current?.kind === "reading" ? { kind: "form", photo, found, problem } : current));
  }

  /** A photo from the gallery goes straight to reading, without the camera. */
  async function upload(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ""; // so the same photo can be picked again
    if (!file) return;
    try {
      setBadFile(false);
      await read(await fileToJpeg(file));
    } catch {
      setBadFile(true);
    }
  }

  return (
    <section className="expenses">
      <h2>{t.expenses}</h2>
      {expenses.length === 0 ? (
        <p className="hint">{t.noExpenses}</p>
      ) : (
        <ul className="expense-list">
          {expenses.map((expense) => (
            <li key={expense.id}>
              <button onClick={() => setEditing(expense)}>
                {expense.photo ? (
                  <img src={`/expenses/${expense.id}/photo`} alt="" loading="lazy" />
                ) : (
                  <span className="no-photo"><Icon name="receipt" /></span>
                )}
                <span className="grow">
                  <strong>{expense.supplier}</strong>
                  <span>{[t.short(expense.day), expense.note].filter(Boolean).join(" · ")}</span>
                </span>
                <strong className="money">{t.euros(expense.amount)}</strong>
              </button>
            </li>
          ))}
        </ul>
      )}
      {badFile && <p className="error" role="alert">{t.errors.badPhoto}</p>}
      <div className="expense-buttons">
        <button className="scan-button" onClick={() => setStep({ kind: "scan" })}>
          <Icon name="camera" /> {t.scanInvoice}
        </button>
        <label className="other-button file-button">
          <Icon name="image" /> {t.uploadPhoto}
          <input type="file" accept="image/*" onChange={(event) => upload(event.currentTarget)} />
        </label>
        <button className="other-button" onClick={() => setStep({ kind: "form" })}>
          <Icon name="pencil" /> {t.addByHand}
        </button>
      </div>

      {step && (
        <Sheet title={step.kind === "scan" ? t.scanInvoice : t.newExpense} onClose={close}>
          {step.kind === "scan" && <Scanner onPhoto={read} />}
          {step.kind === "reading" && (
            <div className="reading">
              <img src={step.photo} alt={t.invoicePhoto} />
              <p role="status"><span className="spinner" aria-hidden="true" /> {t.reading}</p>
            </div>
          )}
          {step.kind === "form" && (
            <>
              {step.problem ? (
                <p className="warning">{t.errors[step.problem]}</p>
              ) : (
                step.found && <p className="warning">{t.checkDetails}</p>
              )}
              <ExpenseForm projectId={projectId} today={today} photo={step.photo} found={step.found} onSaved={close} />
            </>
          )}
        </Sheet>
      )}
      {editing && (
        <Sheet title={t.editExpense} onClose={() => setEditing(null)}>
          <ExpenseForm projectId={projectId} today={today} expense={editing} onSaved={() => setEditing(null)} />
          <DeleteButton
            label={t.deleteExpense}
            question={t.confirmDeleteExpense(editing.supplier)}
            action={() => deleteExpense(editing.id)}
            onDeleted={() => setEditing(null)}
          />
        </Sheet>
      )}
    </section>
  );
}
