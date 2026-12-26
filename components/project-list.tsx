"use client";

import Link from "next/link";
import { useState } from "react";
import { saveProject } from "@/app/actions";
import { today } from "@/lib/day";
import type { ProjectRow } from "@/lib/types";
import { Icon } from "./icons";
import { useText } from "./locale";
import { ProjectFields } from "./project-fields";
import { SaveForm } from "./save-form";
import { Sheet } from "./sheet";

function Projects({ projects }: { projects: ProjectRow[] }) {
  const t = useText();
  return (
    <ul className="projects">
      {projects.map((project) => (
        <li key={project.id} data-finished={Boolean(project.end)}>
          <Link href={`/p/${project.id}`}>
            {project.cover && (
              <span className="thumb"><img src={`/photos/${project.cover}?small`} alt="" loading="lazy" /></span>
            )}
            <span className="grow">
              <strong>{project.name}</strong>
              {project.address && <span>{project.address}</span>}
              {project.description && <span className="summary">{project.description}</span>}
              <span>
                {t.dates(project.start, project.end)} · {project.workers ? t.workerCount(project.workers) : t.noWorkers}
              </span>
            </span>
            <Icon name="forward" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ProjectList({ projects }: { projects: ProjectRow[] }) {
  const t = useText();
  const [adding, setAdding] = useState(false);
  const active = projects.filter((project) => !project.end);
  const finished = projects.filter((project) => project.end);

  return (
    <>
      {projects.length === 0 && <p className="empty">{t.noProjects}</p>}
      {finished.length > 0 && active.length > 0 && <h2 className="list-head">{t.inProgress}</h2>}
      <Projects projects={active} />
      {finished.length > 0 && (
        <>
          <h2 className="list-head">{t.finishedProjects}</h2>
          <Projects projects={finished} />
        </>
      )}
      <div className="dock">
        <button className="button" onClick={() => setAdding(true)}>
          <Icon name="plus" /> {t.addProject}
        </button>
      </div>
      {adding && (
        <Sheet title={t.newProject} onClose={() => setAdding(false)}>
          <SaveForm action={saveProject} onSaved={() => setAdding(false)} label={t.addProject}>
            <ProjectFields today={today()} />
          </SaveForm>
        </Sheet>
      )}
    </>
  );
}
