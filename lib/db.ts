import "server-only";
import { neon } from "@neondatabase/serverless";

type Query = (text: string, params?: unknown[]) => Promise<unknown[]>;

// One statement, so a cold start pays for a single round trip. The lock keeps
// two first-ever requests from creating the tables at the same moment.
const SCHEMA = `
do $$ begin
  perform pg_advisory_xact_lock(3622);
  create table if not exists projects (
    id integer generated always as identity primary key,
    name text not null,
    address text,
    created_at timestamptz not null default now()
  );
  create table if not exists workers (
    id integer generated always as identity primary key,
    project_id integer not null references projects on delete cascade,
    name text not null,
    daily_rate numeric(8, 2)
  );
  create index if not exists workers_project on workers (project_id);
  create table if not exists workdays (
    worker_id integer not null references workers on delete cascade,
    day date not null,
    primary key (worker_id, day)
  );
  create table if not exists login_failures (
    ip text not null,
    at timestamptz not null default now()
  );
end $$`;

async function connect(): Promise<Query> {
  let query: Query;
  const url = process.env.DATABASE_URL;
  if (url) {
    const client = neon(url);
    query = (text, params) => client.query(text, params);
  } else if (process.env.NODE_ENV !== "production") {
    const { mkdirSync } = await import("node:fs");
    const { PGlite } = await import("@electric-sql/pglite");
    mkdirSync(".data", { recursive: true });
    const local = await PGlite.create(".data/db");
    query = async (text, params) => (await local.query(text, params)).rows;
  } else {
    throw new Error("DATABASE_URL is not set. Connect a Postgres database to the project.");
  }
  await query(SCHEMA);
  return query;
}

// Kept on globalThis so hot reloads don't open the local database twice.
const store = globalThis as { crewDb?: Promise<Query> };

/** Runs a query. Interpolated values are sent as parameters, never as SQL. */
export async function sql<Row>(text: TemplateStringsArray, ...values: unknown[]): Promise<Row[]> {
  store.crewDb ??= connect().catch((error) => {
    store.crewDb = undefined;
    throw error;
  });
  const query = await store.crewDb;
  const statement = text.reduce((all, part, i) => `${all}$${i}${part}`);
  return (await query(statement, values)) as Row[];
}
