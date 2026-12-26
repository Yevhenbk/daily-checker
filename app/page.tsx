import { logOut } from "@/app/actions";
import { LanguagePicker } from "@/components/locale";
import { ProjectList } from "@/components/project-list";
import { requireLogin } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getText } from "@/lib/locale";
import type { ProjectRow } from "@/lib/types";

export default async function HomePage() {
  await requireLogin();
  const t = await getText();
  const projects = await sql<ProjectRow>`
    select p.id, p.name, p.address, p.description,
      p.start_date::text as start, p.end_date::text as "end", count(w.id)::int as workers,
      (select ph.id from photos ph where ph.project_id = p.id and ph.cover limit 1) as cover
    from projects p left join workers w on w.project_id = p.id
    group by p.id order by p.end_date desc nulls first, p.id desc`;

  return (
    <main className="screen">
      <header className="home-head">
        <h1>{t.projects}</h1>
        <LanguagePicker />
        <form action={logOut}>
          <button className="quiet">{t.logOut}</button>
        </form>
      </header>
      <ProjectList projects={projects} />
    </main>
  );
}
