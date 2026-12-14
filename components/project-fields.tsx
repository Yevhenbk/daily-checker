import type { Project } from "@/lib/types";
import { useText } from "./locale";

export function ProjectFields({ project }: { project?: Project }) {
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
    </>
  );
}
