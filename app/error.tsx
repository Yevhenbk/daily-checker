"use client";

import { useText } from "@/components/locale";

export default function ErrorPage() {
  const t = useText();
  return (
    <main className="screen message">
      <h1>{t.loadFailed}</h1>
      <p>{t.loadFailedHint}</p>
      <button className="button" onClick={() => window.location.reload()}>{t.tryAgain}</button>
    </main>
  );
}
