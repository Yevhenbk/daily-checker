import { notFound } from "next/navigation";
import { ProjectView } from "@/components/project-view";
import { requireLogin } from "@/lib/auth";
import { today } from "@/lib/day";
import { sql } from "@/lib/db";
import type { Project, Worker } from "@/lib/types";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireLogin();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  const [[project], workers] = await Promise.all([
    sql<Project>`select id, name, address from projects where id = ${id}`,
    sql<Worker>`
      select w.id, w.name, w.daily_rate::float8 as rate,
        coalesce(json_agg(d.day::text) filter (where d.day is not null), '[]') as days
      from workers w left join workdays d on d.worker_id = w.id
      where w.project_id = ${id}
      group by w.id order by w.id`,
  ]);
  if (!project) notFound();

  // Only for the first paint: the phone's own date takes over once it loads.
  return <ProjectView project={project} workers={workers} serverToday={today("Europe/Madrid")} />;
}
