"use client";

import { useState, useTransition } from "react";
import type { Problem } from "@/lib/i18n";
import { useText } from "./locale";
import { attempt } from "./save-form";

export function DeleteButton({
  label,
  question,
  action,
  onDeleted,
}: {
  label: string;
  question: string;
  action: () => Promise<Problem | null>;
  onDeleted?: () => void;
}) {
  const t = useText();
  const [error, setError] = useState<Problem | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const problem = await attempt(action);
      setError(problem);
      if (!problem) onDeleted?.();
    });
  }

  return (
    <>
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <button type="button" className="delete" disabled={pending} onClick={remove}>
        {pending ? t.deleting : label}
      </button>
    </>
  );
}
