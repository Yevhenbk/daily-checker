"use client";

import { useActionState } from "react";
import { logIn } from "@/app/actions";
import { useText } from "./locale";

export function LoginForm() {
  const t = useText();
  const [error, action, pending] = useActionState(logIn, null);
  return (
    <form action={action} className="fields">
      <label>
        {t.password}
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && <p className="error" role="alert">{t.errors[error]}</p>}
      <button className="button" disabled={pending}>{pending ? t.loggingIn : t.logIn}</button>
    </form>
  );
}
