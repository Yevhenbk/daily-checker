"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { Problem } from "@/lib/i18n";
import { useText } from "./locale";

/** Runs a server action; a failed request becomes a problem to show, not a crash. */
export async function attempt(action: () => Promise<Problem | null>): Promise<Problem | null> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error); // a redirect, say to the login page
    return "offline";
  }
}

/** Keeps what was typed when saving fails, and calls `onSaved` when it works. */
export function SaveForm({
  action,
  onSaved,
  label,
  children,
}: {
  action: (form: FormData) => Promise<Problem | null>;
  onSaved: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const t = useText();
  const [error, setError] = useState<Problem | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="fields"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        startTransition(async () => {
          const problem = await attempt(() => action(form));
          setError(problem);
          if (!problem) onSaved();
        });
      }}
    >
      {children}
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <button className="button" disabled={pending}>{pending ? t.saving : label}</button>
    </form>
  );
}
