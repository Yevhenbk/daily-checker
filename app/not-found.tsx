import Link from "next/link";
import { getText } from "@/lib/locale";

export default async function NotFound() {
  const t = await getText();
  return (
    <main className="screen message">
      <h1>{t.notFound}</h1>
      <p>{t.notFoundHint}</p>
      <Link className="button" href="/">{t.backToProjects}</Link>
    </main>
  );
}
