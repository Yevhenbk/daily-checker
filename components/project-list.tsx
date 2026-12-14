"use client";

import Link from "next/link";
import { useState } from "react";
import { saveProject } from "@/app/actions";
import type { ProjectRow } from "@/lib/types";
import { Icon } from "./icons";
import { useText } from "./locale";
import { ProjectFields } from "./project-fields";
import { SaveForm } from "./save-form";
import { Sheet } from "./sheet";

export function ProjectList({ projects }: { projects: ProjectRow[] }) {
  const t = useText();
  const [adding, setAdding] = useState(false);

  return (
    <>
      {projects.length === 0 ? (
        <p className="empty">{t.noProjects}</p>
      ) : (
        <ul className="projects">
          {projects.map((project) => (
            <li key={project.id}>
              <Link href={`/p/${project.id}`}>
                <span className="grow">
                  <strong>{project.name}</strong>
                  {project.address && <span>{project.address}</span>}
                  <span>{project.workers ? t.workerCount(project.workers) : t.noWorkers}</span>
                </span>
                <Icon name="forward" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="dock">
        <button className="button" onClick={() => setAdding(true)}>
          <Icon name="plus" /> {t.addProject}
        </button>
      </div>
      {adding && (
        <Sheet title={t.newProject} onClose={() => setAdding(false)}>
          <SaveForm action={saveProject} onSaved={() => setAdding(false)} label={t.addProject}>
            <ProjectFields />
          </SaveForm>
        </Sheet>
      )}
    </>
  );
}
