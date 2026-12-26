"use client";

import type { Project } from "@/lib/types";
import { useText } from "./locale";
import { CoverField } from "./photos";

export function ProjectFields({ project, today }: { project?: Project; today: string }) {
  const t = useText();
  return (
    <>
      {project && <input type="hidden" name="id" value={project.id} />}
      <label>
        {t.projectName}
        <input name="name" defaultValue={project?.name} maxLength={80} required autoComplete="off" data-first />
      </label>
      <label>
        <span>{t.address} <small>{t.optional}</small></span>
        <input name="address" defaultValue={project?.address ?? ""} maxLength={160} autoComplete="off" />
      </label>
      <label>
        <span>{t.description} <small>{t.optional}</small></span>
        <textarea name="description" defaultValue={project?.description ?? ""} maxLength={1000} rows={3} />
      </label>
      <CoverField cover={project?.cover} />
      <div className="pair">
        <label>
          {t.startDate}
          <input type="date" name="start" defaultValue={project?.start ?? today} max={today} required />
        </label>
        {project?.end && (
          <label>
            {t.lastDay}
            <input type="date" name="end" defaultValue={project.end} max={today} required />
          </label>
        )}
      </div>
    </>
  );
}
