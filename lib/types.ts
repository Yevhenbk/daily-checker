export type Project = { id: number; name: string; address: string | null };
export type ProjectRow = Project & { workers: number };
export type Worker = { id: number; name: string; rate: number | null; days: string[] };
