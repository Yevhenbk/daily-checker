export type Project = {
  id: number;
  name: string;
  address: string | null;
  description: string | null;
  start: string;
  /** The last day, once the project is finished. */
  end: string | null;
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
/** Each day's note, by "YYYY-MM-DD". */
export type Notes = Record<string, string>;
