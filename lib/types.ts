export type Project = {
  id: number;
  name: string;
  address: string | null;
  description: string | null;
  start: string;
  /** The last day, once the project is finished. */
  end: string | null;
  /** The photo that stands for it in the list. */
  cover: number | null;
};
export type ProjectRow = Project & { workers: number };
export type Worker = { id: number; name: string; rate: number | null; days: string[] };
export type Expense = {
  id: number;
  supplier: string;
  number: string | null;
  day: string;
  amount: number;
  note: string | null;
  photo: boolean;
};
export type Photo = {
  id: number;
  /** A "cover" was uploaded only to be the project's preview. */
  kind: "before" | "after" | "day" | "cover";
  day: string;
  /** Whether it is the project's preview. Any photo can be. */
  cover: boolean;
};
/** Each day's note, by "YYYY-MM-DD". */
export type Notes = Record<string, string>;
