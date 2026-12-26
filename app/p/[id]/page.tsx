import { notFound } from "next/navigation";
import { ProjectView } from "@/components/project-view";
import { requireLogin } from "@/lib/auth";
import { today } from "@/lib/day";
import { sql } from "@/lib/db";
import { canReadInvoices } from "@/lib/invoice-reader";
import type { Expense, Photo, Project, Worker } from "@/lib/types";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireLogin();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  const [[project], workers, notes, expenses, photos] = await Promise.all([
    sql<Project>`
      select id, name, address, description, start_date::text as start, end_date::text as "end",
        (select ph.id from photos ph where ph.project_id = projects.id and ph.cover limit 1) as cover
      from projects where id = ${id}`,
    sql<Worker>`
      select w.id, w.name, w.daily_rate::float8 as rate,
        coalesce(json_agg(d.day::text) filter (where d.day is not null), '[]') as days
      from workers w left join workdays d on d.worker_id = w.id
      where w.project_id = ${id}
      group by w.id order by w.id`,
    sql<{ day: string; note: string }>`
      select day::text, note from project_days where project_id = ${id}`,
    sql<Expense>`
      select e.id, e.supplier, e.invoice_number as number, e.day::text, e.amount::float8 as amount,
        e.note, p.expense_id is not null as photo
      from expenses e left join expense_photos p on p.expense_id = e.id
      where e.project_id = ${id}
      order by e.day desc, e.id desc`,
    sql<Photo>`
      select id, kind, day::text, cover from photos where project_id = ${id} order by day, id`,
  ]);
  if (!project) notFound();

  // Only for the first paint: the phone's own date takes over once it loads.
  return (
    <ProjectView
      project={project}
      workers={workers}
      expenses={expenses}
      photos={photos}
      notes={Object.fromEntries(notes.map(({ day, note }) => [day, note]))}
      serverToday={today("Europe/Madrid")}
      claudeReads={canReadInvoices()}
    />
  );
}
